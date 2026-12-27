import { useState, useMemo } from "react";
import AddProductForm from "../AddProductForm";
import StatCard from "./StatCard";
import ProductCard from "./ProductCard";
import CardSkeleton from "./CardSkeleton";
import EmptyState from "./EmptyState";


const ITEMS_PER_PAGE = 9;

export default function OverviewSection({ products, loading, onFavorite, onDelete, onNavigate, onAddSuccess }) {
  const [page, setPage] = useState(1);

  const { favoriteCount, dropsCount, amazonCount, flipkartCount } = useMemo(() => {
    let fav = 0;
    let drops = 0;
    let amazon = 0;
    let flipkart = 0;
    for (const p of products) {
      if (p.isFavorite) fav++;
      if (p.currentPrice <= p.lowestPrice) drops++;
      const s = p.site?.toLowerCase();
      if (s === "amazon") amazon++;
      else if (s === "flipkart") flipkart++;
    }
    return { favoriteCount: fav, dropsCount: drops, amazonCount: amazon, flipkartCount: flipkart };
  }, [products]);

  const sortedProducts = useMemo(
    () => [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [products]
  );

  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = sortedProducts.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Overview</h1>
        <p className="text-sm text-gray-400 mt-1">Your price tracking summary at a glance.</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            index={0}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            }
            label="Tracking"
            value={products.length}
            sub="products total"
            accent="indigo"
          />
          <StatCard
            index={1}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            }
            label="Wishlist"
            value={favoriteCount}
            sub="saved items"
            accent="violet"
          />
          <StatCard
            index={2}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
              </svg>
            }
            label="At Lowest"
            value={dropsCount}
            sub="price drops"
            accent="emerald"
          />
          <StatCard
            index={3}
            icon={
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            }
            label="Platforms"
            value={`${amazonCount}A / ${flipkartCount}F`}
            sub="Amazon / Flipkart"
            accent="amber"
          />
        </div>


      )}

      <div>
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">Track a New Product</h2>
        <AddProductForm fetchProducts={onAddSuccess} />
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Tracked Products</h2>
          {sortedProducts.length > 0 && (
            <span className="text-xs text-gray-400">
              Showing {startIdx + 1}–{Math.min(startIdx + ITEMS_PER_PAGE, sortedProducts.length)} of {sortedProducts.length}
            </span>
          )}
        </div>
        {loading ? (
          <CardSkeleton count={9} />
        ) : sortedProducts.length === 0 ? (
          <EmptyState
            icon={
              <svg className="w-6 h-6 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            }
            title="Nothing tracked yet"
            desc="Paste an Amazon or Flipkart URL above to start tracking prices."
          />

        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {paginatedProducts.map((p) => (
                <ProductCard key={p._id} product={p} onNavigate={onNavigate} onFavorite={onFavorite} onDelete={onDelete} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav aria-label="Tracked products pagination" className="flex flex-wrap items-center justify-center gap-2 pt-4 pb-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  aria-label="Previous page"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-sm font-medium border border-gray-200 bg-white text-gray-700 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-45 disabled:pointer-events-none transition-all"
                >
                  <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Previous
                </button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      type="button"
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      aria-label={`Page ${pageNum}`}
                      aria-current={safePage === pageNum ? "page" : undefined}
                      className={`min-w-[38px] min-h-[38px] px-2.5 rounded-xl text-sm font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all ${
                        safePage === pageNum
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : "bg-white text-gray-600 border-gray-200 hover:border-indigo-200 hover:text-indigo-600"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  aria-label="Next page"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-sm font-medium border border-gray-200 bg-white text-gray-700 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-45 disabled:pointer-events-none transition-all"
                >
                  Next
                  <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
