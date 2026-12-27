import { useEffect, useState, useCallback } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { analyzePriceTrend, predictBestTimeToBuy } from "../utils/priceIntelligence";
import api from "../api/axios";
import { useSocket } from "../context/SocketContext";
import Toast from "../components/Toast";
import TopNav from "../components/product/TopNav";
import ProductHero from "../components/product/ProductHero";
import PriceHistorySection from "../components/product/PriceHistorySection";
import CompetitorDeal from "../components/CompetitorDeal";

export default function ProductDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id } = useParams();

  const [product, setProduct] = useState(location.state?.product || null);
  const [isFavorite, setIsFavorite] = useState(location.state?.product?.isFavorite || false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [toast, setToast] = useState(null);
  const [fetchingFresh, setFetchingFresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const showToast = useCallback((message, type = "success") => setToast({ message, type }), []);

  const socket = useSocket();

  useEffect(() => {
    if (product?.title) {
      document.title = `${product.title} — Price History & Tracker | PriceTrack`;
    }
  }, [product]);


  useEffect(() => {
    if (!id) { navigate("/dashboard"); return; }
    let isMounted = true;

    const fetchFresh = async () => {
      try {
        const res = await api.get(`/products/${id}`);
        if (isMounted && res.data) {
          setProduct(res.data);
          setIsFavorite(res.data.isFavorite);
        }
      } catch {
        if (isMounted) {
          setProduct((prev) => {
            if (!prev) navigate("/dashboard");
            return prev;
          });
        }
      } finally {
        if (isMounted) setFetchingFresh(false);
      }
    };
    fetchFresh();

    // Poll every 30s only as a fallback when Socket.IO is disconnected
    const intervalId = setInterval(() => {
      if (!socket?.connected) {
        fetchFresh();
      }
    }, 30000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [id, navigate, socket]);

  // Listen for real-time price drops & updates from the backend cron job
  useEffect(() => {
    if (!socket) return;

    const handlePriceDrop = (data) => {
      if (data.productId === id) {
        setProduct((prev) => (prev ? {
          ...prev,
          currentPrice: data.newPrice,
          lowestPrice: Math.min(prev.lowestPrice, data.newPrice),
          lastScrapedAt: new Date(),
        } : prev));
        showToast(`Price dropped to ₹${data.newPrice}!`, "success");
      }
    };

    const handlePriceUpdate = (data) => {
      if (data.productId === id) {
        setProduct((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            currentPrice: data.currentPrice,
            lowestPrice: data.lowestPrice !== undefined ? data.lowestPrice : prev.lowestPrice,
            inStock: data.inStock !== undefined ? data.inStock : prev.inStock,
            priceHistory: data.priceHistory || prev.priceHistory,
            lastScrapedAt: data.lastScrapedAt || new Date(),
          };
        });
        showToast("Latest price synchronized!", "success");
      }
    };

    const handleTargetReached = (data) => {
      if (data.productId === id) {
        showToast(`Target price reached! Now ₹${data.newPrice}`, "success");
      }
    };

    const handleStockChanged = (data) => {
      if (data.productId === id) {
        setProduct((prev) => (prev ? { ...prev, inStock: data.inStock } : prev));
        showToast(data.inStock ? "Back in stock!" : "Product is now out of stock", data.inStock ? "success" : "error");
      }
    };

    socket.on("price_drop", handlePriceDrop);
    socket.on("price_updated", handlePriceUpdate);
    socket.on("target_price_reached", handleTargetReached);
    socket.on("stock_changed", handleStockChanged);

    return () => {
      socket.off("price_drop", handlePriceDrop);
      socket.off("price_updated", handlePriceUpdate);
      socket.off("target_price_reached", handleTargetReached);
      socket.off("stock_changed", handleStockChanged);
    };
  }, [socket, id, showToast]);


  const handleRefreshPrice = async () => {
    setRefreshing(true);
    try {
      const res = await api.post(`/products/${id}/refresh`);
      setProduct(res.data);
      setIsFavorite(res.data.isFavorite);
      showToast("Price refreshed successfully!");
    } catch (err) {
      const errorMsg = err.response?.data?.error || "Failed to refresh price. Try again.";
      showToast(errorMsg, "error");
    } finally {
      setRefreshing(false);
    }
  };

  const toggleFavorite = async () => {
    try {
      await api.patch(`/products/${product._id}/favorite`);
      setIsFavorite((v) => !v);
    } catch {
      showToast("Failed to update favourite", "error");
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/products/${product._id}`);
      navigate("/dashboard");
    } catch {
      showToast("Delete failed", "error");
      setDeleteConfirm(false);
    }
  };

  const handleSetPriceAlert = async (targetPrice) => {
    try {
      const res = await api.patch(`/products/${product._id}/alert`, { targetPrice });
      setProduct(res.data.product);
      showToast(
        targetPrice
          ? `Price alert set for ₹${Number(targetPrice).toLocaleString("en-IN")}!`
          : "Price alert cleared."
      );
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to set price alert", "error");
    }
  };

  const handleToggleStockAlert = async () => {
    try {
      const res = await api.patch(`/products/${product._id}/stock-alert`);
      setProduct(res.data.product);
      const enabled = res.data.product.stockAlertEnabled !== false;
      showToast(enabled ? "Stock availability alerts enabled" : "Stock availability alerts paused");
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to update stock alert", "error");
    }
  };

  if (!product && fetchingFresh) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) return null;

  const trend = analyzePriceTrend(product.priceHistory, product.currentPrice, product.lowestPrice);
  const prediction = predictBestTimeToBuy(product.priceHistory, product.currentPrice, product.lowestPrice);
  const priceDrop = product.currentPrice - product.lowestPrice;
  const dropPct = product.lowestPrice
    ? Math.round(((product.currentPrice - product.lowestPrice) / product.currentPrice) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNav onBack={() => navigate("/dashboard")} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="text-indigo-600 hover:text-indigo-700 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
          >
            Dashboard
          </button>
          <span aria-hidden="true">/</span>
          <span className="truncate max-w-xs sm:max-w-md text-gray-600">{product.title}</span>
        </nav>

        <ProductHero
          product={product}
          isFavorite={isFavorite}
          refreshing={refreshing}
          deleteConfirm={deleteConfirm}
          trend={trend}
          prediction={prediction}
          priceDrop={priceDrop}
          dropPct={dropPct}
          onRefresh={handleRefreshPrice}
          onFavorite={toggleFavorite}
          onDelete={handleDelete}
          onDeleteConfirm={setDeleteConfirm}
          onSetPriceAlert={handleSetPriceAlert}
          onToggleStockAlert={handleToggleStockAlert}
        />

        <PriceHistorySection
          priceHistory={product.priceHistory}
          currentPrice={product.currentPrice}
          lowestPrice={product.lowestPrice}
        />

        <div id="competitor-prices" className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-8 scroll-mt-20">
          <div className="mb-6">
            <p className="text-[10px] font-medium text-gray-400 uppercase tracking-widest mb-1">Compare across stores</p>
            <h2 className="font-display text-xl font-light text-gray-900">Competitor Prices</h2>
          </div>
          <CompetitorDeal product={product} />
        </div>
      </main>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
