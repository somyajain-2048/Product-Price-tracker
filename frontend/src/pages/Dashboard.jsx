import { useEffect, useState, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import Toast from "../components/Toast";
import Sidebar from "../components/dashboard/Sidebar";
import OverviewSection from "../components/dashboard/OverviewSection";
import WishlistSection from "../components/dashboard/WishlistSection";
import SearchSection from "../components/dashboard/SearchSection";
import ExtensionSection from "../components/dashboard/ExtensionSection";
import ExtensionInstallModal from "../components/dashboard/ExtensionInstallModal";
import ProfileDropdown from "../components/ProfileDropdown";
import { useSocket } from "../context/SocketContext";

export default function Dashboard() {


  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showExtensionPopup, setShowExtensionPopup] = useState(() => {
    if (typeof window === "undefined") return false;
    return !localStorage.getItem("ext_popup_dismissed") && !sessionStorage.getItem("ext_popup_later");
  });
  const socket = useSocket();

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    document.title = "Dashboard | PriceTrack";
    if (!localStorage.getItem("token")) navigate("/login");
  }, [navigate]);


  const fetchProducts = useCallback(async () => {
    try {
      const res = await api.get("/products");
      setProducts(res.data);
    } catch {
      showToast("Failed to load products.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    const onFocus = () => fetchProducts();
    window.addEventListener("focus", onFocus);

    // Poll every 30s only as a fallback when Socket.IO is disconnected
    const intervalId = setInterval(() => {
      if (!socket?.connected) {
        fetchProducts();
      }
    }, 30000);

    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(intervalId);
    };
  }, [fetchProducts, socket]);

  useEffect(() => {
    if (socket) {
      const handlePriceDrop = (data) => {
        const { productTitle, oldPrice, newPrice } = data;
        const shortTitle = productTitle.length > 40 ? productTitle.substring(0, 40) + "..." : productTitle;
        showToast(`Price dropped! ${shortTitle} (₹${oldPrice} → ₹${newPrice})`, "success");
        fetchProducts();
      };

      const handlePriceUpdate = () => {
        fetchProducts();
      };

      socket.on("price_drop", handlePriceDrop);
      socket.on("price_updated", handlePriceUpdate);

      return () => {
        socket.off("price_drop", handlePriceDrop);
        socket.off("price_updated", handlePriceUpdate);
      };
    }
  }, [socket, fetchProducts]);


  const deleteProduct = useCallback(async (id) => {
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      showToast("Product removed from tracking.");
    } catch {
      showToast("Could not delete product.", "error");
    }
  }, []);

  const toggleFavorite = useCallback(async (e, id) => {
    e.stopPropagation();
    try {
      await api.patch(`/products/${id}/favorite`);
      setProducts((prev) => prev.map((p) => (p._id === id ? { ...p, isFavorite: !p.isFavorite } : p)));
    } catch {
      showToast("Could not update wishlist.", "error");
    }
  }, []);

  const handleNavigate = useCallback(
    (product) => navigate(`/product/${product._id}`, { state: { product } }),
    [navigate]
  );
  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    navigate("/login");
  }, [navigate]);

  const counts = {
    wishlist: products.filter((p) => p.isFavorite).length,
    drops: products.filter((p) => p.currentPrice <= p.lowestPrice).length,
  };

  const sidebarWidth = sidebarCollapsed ? "md:ml-16" : "md:ml-60";

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar
        active={activeSection}
        onNav={(section) => { setActiveSection(section); setMobileMenuOpen(false); }}
        onLogout={handleLogout}
        counts={counts}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((v) => !v)}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
      />

      <main className={`flex-1 min-w-0 w-full ${sidebarWidth} transition-all duration-300 min-h-screen`}>
        <div className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-gray-100 h-16 flex items-center px-4 sm:px-6 gap-4">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-2.5 -ml-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
          >
            <svg className="w-5 h-5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-gray-900 capitalize">{activeSection}</p>
            <p className="text-xs text-gray-400">
              {activeSection === "overview" && `${products.length} products tracked`}
              {activeSection === "wishlist" && `${counts.wishlist} saved items`}
              {activeSection === "search" && "Find your products"}
              {activeSection === "extension" && "How to use our browser extension"}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowExtensionPopup(true)}
              aria-label="Install browser extension"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
            >
              <svg className="w-3.5 h-3.5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span className="hidden sm:inline">Install Extension</span>
              <span className="sm:hidden">Extension</span>
            </button>
            <Link to="/" className="text-xs text-gray-400 hover:text-indigo-600 transition-colors hidden sm:inline">← Back to site</Link>
            <ProfileDropdown />
          </div>
        </div>


        <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full">
          {activeSection === "overview" && (
            <OverviewSection products={products} loading={loading} onFavorite={toggleFavorite} onDelete={deleteProduct} onNavigate={handleNavigate} onAddSuccess={fetchProducts} />
          )}
          {activeSection === "wishlist" && (
            <WishlistSection products={products} loading={loading} onFavorite={toggleFavorite} onDelete={deleteProduct} onNavigate={handleNavigate} />
          )}
          {activeSection === "search" && (
            <SearchSection onFavorite={toggleFavorite} onDelete={deleteProduct} onNavigate={handleNavigate} />
          )}
          {activeSection === "extension" && (
            <ExtensionSection />
          )}
        </div>
      </main>

      <ExtensionInstallModal
        open={showExtensionPopup}
        onClose={() => {
          sessionStorage.setItem("ext_popup_later", "1");
          setShowExtensionPopup(false);
        }}
        onDismissForever={() => {
          localStorage.setItem("ext_popup_dismissed", "1");
          setShowExtensionPopup(false);
        }}
        onOpenGuide={() => {
          sessionStorage.setItem("ext_popup_later", "1");
          setShowExtensionPopup(false);
          setActiveSection("extension");
        }}
      />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
