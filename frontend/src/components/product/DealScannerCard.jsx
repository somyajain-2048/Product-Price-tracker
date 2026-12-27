import { useState, useEffect } from "react";
import BuyGauge from "./BuyGauge";

export default function DealScannerCard({
  product,
  highestPrice,
  averagePrice,
  lowestPrice,
  buyScore,
  recommendation,
  priceDrop,
  dropPct,
  siteLabel,
  refreshing,
  onRefresh,
  onSetPriceAlert,
  onToggleStockAlert,
}) {
  const [activeTab, setActiveTab] = useState("scanner");
  const [alertInput, setAlertInput] = useState(
    product.targetPrice ? String(product.targetPrice) : String(lowestPrice || product.currentPrice || "")
  );
  const [savingAlert, setSavingAlert] = useState(false);

  useEffect(() => {
    if (product.targetPrice) {
      setAlertInput(String(product.targetPrice));
    }
  }, [product.targetPrice]);

  const stockAlertsOn = product.stockAlertEnabled !== false;

  return (
    <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200/80 shadow-sm overflow-hidden flex flex-col">
      <div role="tablist" aria-label="Price insights" className="grid grid-cols-2 border-b border-gray-100">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "scanner"}
          onClick={() => setActiveTab("scanner")}
          className={`py-3.5 text-xs font-semibold transition-all border-b-2 ${
            activeTab === "scanner"
              ? "text-indigo-700 border-indigo-600 bg-indigo-50/30"
              : "text-gray-500 border-transparent hover:text-gray-800"
          }`}
        >
          Deal Scanner
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "drop"}
          onClick={() => setActiveTab("drop")}
          className={`py-3.5 text-xs font-semibold transition-all border-b-2 ${
            activeTab === "drop"
              ? "text-indigo-700 border-indigo-600 bg-indigo-50/30"
              : "text-gray-500 border-transparent hover:text-gray-800"
          }`}
        >
          Price & Stock Alerts
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {activeTab === "scanner" ? (
          <>
            <div className="mb-3">
              <h2 className="text-sm font-semibold text-gray-900">Should you buy now?</h2>
              <p className="text-[11px] text-gray-400">Based on tracked price history</p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 my-2">
              <BuyGauge score={buyScore} />
              <div className="text-center sm:text-left">
                <p className="text-[11px] text-gray-500">Our Recommendation</p>
                <p className={`text-sm font-semibold ${recommendation.color}`}>{recommendation.title}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{recommendation.sub}</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold text-gray-800 mb-2.5">Price Stats</p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-gray-500 mb-0.5">Highest Price</p>
                  <p className="text-sm font-semibold text-gray-900">₹{highestPrice?.toLocaleString("en-IN")}</p>
                </div>
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-gray-500 mb-0.5">Average Price</p>
                  <p className="text-sm font-semibold text-gray-900">₹{averagePrice?.toLocaleString("en-IN")}</p>
                </div>
                <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-emerald-700 mb-0.5">Lowest Price ↓</p>
                  <p className="text-sm font-semibold text-emerald-700">₹{lowestPrice?.toLocaleString("en-IN")}</p>
                </div>
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-center">
                  <p className="text-[11px] text-amber-800 mb-0.5">Current Price</p>
                  <p className="text-sm font-semibold text-amber-900">₹{product.currentPrice?.toLocaleString("en-IN")}</p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col justify-center py-2 space-y-3">
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-indigo-800 mb-1">Automatic Email Alerts</p>
              <p className="text-xs text-indigo-600/80 leading-relaxed">
                Get emailed immediately when the price drops, reaches your target, or changes stock status.
              </p>
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-gray-800">Back-in-Stock / Out-of-Stock Alerts</p>
                <p className="text-[11px] text-gray-500">
                  Currently: {product.inStock === false ? "Out of Stock" : "In Stock"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={stockAlertsOn}
                aria-label="Toggle stock availability alerts"
                onClick={onToggleStockAlert}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  stockAlertsOn ? "bg-indigo-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    stockAlertsOn ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-gray-500">Gap from Lowest Ever</p>
                <p className="text-sm font-semibold text-gray-900">
                  {priceDrop > 0 ? `₹${priceDrop.toLocaleString("en-IN")} (${dropPct}% higher)` : "At lowest tracked price!"}
                </p>
              </div>
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="px-3 py-2 rounded-lg text-xs font-medium bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors disabled:opacity-50"
              >
                {refreshing ? "Checking…" : "Check Now"}
              </button>
            </div>
          </div>
        )}

        {product.url && (
          <a
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white shadow-sm shadow-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 transition-all"
          >
            Buy on {siteLabel}
          </a>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!onSetPriceAlert || !alertInput) return;
            setSavingAlert(true);
            await onSetPriceAlert(Number(alertInput));
            setSavingAlert(false);
          }}
          className="mt-4 pt-4 border-t border-gray-100"
        >
          <p className="text-xs font-semibold text-gray-800 text-center mb-2">
            Set price drop alert to buy later
          </p>
          <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-white focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-400">
            <span className="pl-3 pr-1.5 text-gray-400" aria-hidden="true">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </span>
            <input
              type="number"
              min="1"
              value={alertInput}
              onChange={(e) => setAlertInput(e.target.value)}
              aria-label="Target price for alert"
              placeholder="Enter target price"
              className="flex-1 min-w-0 py-2.5 px-1 text-sm text-gray-800 outline-none bg-transparent"
            />
            <button
              type="submit"
              disabled={savingAlert}
              className="px-3 py-2 m-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {savingAlert ? "Saving…" : "Set Price Alert"}
            </button>
          </div>
          {product.targetPrice && (
            <p className="text-[11px] text-emerald-600 text-center mt-1.5 font-medium">
              Active alert at ₹{product.targetPrice.toLocaleString("en-IN")}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
