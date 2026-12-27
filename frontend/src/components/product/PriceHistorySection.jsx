import { useState, useMemo, lazy, Suspense } from "react";

const PriceChart = lazy(() => import("../PriceChart"));

const RANGES = [
  { id: "1m", label: "1 Month", days: 30 },
  { id: "3m", label: "3 Month", days: 90 },
  { id: "max", label: "Max", days: null },
];

export default function PriceHistorySection({ priceHistory, currentPrice, lowestPrice }) {
  const [range, setRange] = useState("max");

  const filteredHistory = useMemo(() => {
    if (!priceHistory?.length) return [];
    const selected = RANGES.find((r) => r.id === range);
    if (!selected?.days) return priceHistory;
    const cutoff = Date.now() - selected.days * 24 * 60 * 60 * 1000;
    const subset = priceHistory.filter((item) => new Date(item.date).getTime() >= cutoff);
    return subset.length ? subset : priceHistory;
  }, [priceHistory, range]);

  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-[10px] font-medium text-gray-400 uppercase tracking-widest mb-1">Historical data</p>
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-xl font-medium text-gray-900">Price History</h2>
            {filteredHistory.length > 0 && (
              <span className="text-xs text-gray-400 font-light">{filteredHistory.length} data points</span>
            )}
          </div>
        </div>

        <div role="group" aria-label="Price history timeframe" className="inline-flex items-center bg-gray-100/80 rounded-xl p-1 gap-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              aria-pressed={range === r.id}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                range === r.id
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {filteredHistory.length > 0 ? (
        <Suspense fallback={<div className="h-[260px] bg-gray-50 rounded-xl animate-pulse" />}>
          <PriceChart history={filteredHistory} currentPrice={currentPrice} lowestPrice={lowestPrice} />
        </Suspense>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mb-3">
            <svg className="w-6 h-6 text-gray-300" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
            </svg>
          </div>
          <p className="text-sm text-gray-400 font-light">Price history will appear here once tracking begins.</p>
        </div>
      )}
    </div>
  );
}
