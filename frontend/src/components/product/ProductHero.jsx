import ProductInfoCard from "./ProductInfoCard";
import DealScannerCard from "./DealScannerCard";

export default function ProductHero({
  product,
  isFavorite,
  refreshing,
  deleteConfirm,
  trend,
  prediction,
  priceDrop,
  dropPct,
  onRefresh,
  onFavorite,
  onDelete,
  onDeleteConfirm,
  onSetPriceAlert,
  onToggleStockAlert,
}) {
  const prices = (product.priceHistory || []).map((p) => p.price).filter((n) => typeof n === "number" && n > 0);
  if (product.currentPrice) prices.push(product.currentPrice);
  const highestPrice = prices.length ? Math.max(...prices) : product.currentPrice;
  const averagePrice = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : product.currentPrice;
  const lowestPrice = product.lowestPrice || (prices.length ? Math.min(...prices) : product.currentPrice);

  const offFromHighestPct =
    highestPrice > product.currentPrice
      ? Math.round(((highestPrice - product.currentPrice) / highestPrice) * 100)
      : 0;

  let buyScore = 85;
  if (highestPrice > lowestPrice) {
    const ratio = (highestPrice - product.currentPrice) / (highestPrice - lowestPrice);
    buyScore = Math.round(25 + ratio * 70);
  } else if (product.currentPrice <= lowestPrice) {
    buyScore = 92;
  }

  const recommendation =
    buyScore >= 75
      ? { title: "Go Ahead & Buy now", sub: "Optimal price point", color: "text-emerald-600" }
      : buyScore >= 50
      ? { title: "Decent Time to Buy", sub: "Close to average price", color: "text-amber-600" }
      : { title: "Wait for a Price Drop", sub: "Currently above average", color: "text-red-600" };

  const siteLabel = product.site ? product.site.charAt(0).toUpperCase() + product.site.slice(1) : "Store";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* LEFT COLUMN: Image + Quick Controls */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 flex flex-col">
        <div className="relative flex-1 bg-gray-50/70 rounded-xl border border-gray-100 flex items-center justify-center p-6 min-h-[260px]">
          <button
            type="button"
            onClick={onFavorite}
            aria-label={isFavorite ? "Remove from wishlist" : "Save to wishlist"}
            aria-pressed={!!isFavorite}
            className={`absolute top-3 left-3 p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 transition-all ${
              isFavorite ? "bg-red-50 border-red-200 text-red-500" : "bg-white border-gray-200 text-gray-400 hover:text-red-500"
            }`}
          >
            <svg className="w-4 h-4" aria-hidden="true" fill={isFavorite ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>

          {prediction && (
            <span className={`absolute bottom-3 left-3 text-[10px] font-medium uppercase tracking-wider px-2.5 py-1 rounded-full border ${prediction.color}`}>
              {prediction.label}
            </span>
          )}

          <img
            src={product.image}
            alt={product.title}
            className="max-h-60 max-w-full object-contain mix-blend-multiply transition-transform duration-500 hover:scale-105"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh product price"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium border bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all disabled:opacity-50"
          >
            <svg className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {refreshing ? "Refreshing…" : "Refresh Price"}
          </button>

          {!deleteConfirm ? (
            <button
              type="button"
              onClick={() => onDeleteConfirm(true)}
              aria-label="Remove product from tracking"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium border bg-red-50 border-red-200 text-red-600 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 transition-all"
            >
              <svg className="w-3.5 h-3.5" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Remove
            </button>
          ) : (
            <div role="group" aria-label="Confirm product removal" className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1.5 min-h-[40px]">
              <span className="text-xs text-red-700 font-medium">Remove?</span>
              <button type="button" onClick={onDelete} className="px-2 py-0.5 rounded text-xs font-semibold text-red-700 hover:bg-red-100">Yes</button>
              <button type="button" onClick={() => onDeleteConfirm(false)} className="px-2 py-0.5 rounded text-xs font-medium text-gray-600 hover:bg-white">No</button>
            </div>
          )}
        </div>
      </div>

      <ProductInfoCard
        product={product}
        trend={trend}
        highestPrice={highestPrice}
        offFromHighestPct={offFromHighestPct}
        siteLabel={siteLabel}
      />

      <DealScannerCard
        product={product}
        highestPrice={highestPrice}
        averagePrice={averagePrice}
        lowestPrice={lowestPrice}
        buyScore={buyScore}
        recommendation={recommendation}
        priceDrop={priceDrop}
        dropPct={dropPct}
        siteLabel={siteLabel}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onSetPriceAlert={onSetPriceAlert}
        onToggleStockAlert={onToggleStockAlert}
      />
    </div>
  );
}
