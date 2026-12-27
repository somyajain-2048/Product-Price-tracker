import { useState } from "react";
import SiteBadge from "./SiteBadge";

function VariantGroup({ title, items }) {
  if (!items?.length) return null;
  const availableCount = items.filter((i) => i.available !== false).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-xs font-semibold text-gray-800">{title}</p>
        <span className="text-[11px] text-gray-400">{availableCount} available</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, idx) => (
          <span
            key={`${item.label}-${idx}`}
            title={item.available === false ? "Out of stock" : item.label}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border max-w-[140px] truncate ${
              item.selected
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : item.available === false
                ? "border-gray-200 bg-gray-50 text-gray-400 line-through opacity-70"
                : "border-gray-200 bg-white text-gray-700"
            }`}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function ProductInfoCard({ product, trend, highestPrice, offFromHighestPct, siteLabel }) {
  const [copied, setCopied] = useState(false);
  const inStock = product.inStock !== false;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(product.url || window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${product.title} — ₹${product.currentPrice?.toLocaleString("en-IN")} on ${siteLabel}\n${product.url || window.location.href}`
  )}`;

  return (
    <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 flex flex-col">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <SiteBadge site={product.site} />
        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
            inStock
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-red-50 text-red-600 border-red-200"
          }`}
        >
          {inStock ? "In Stock" : "Out of Stock"}
        </span>
        {trend && (
          <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider border ${trend.color}`}>
            {trend.label}
          </span>
        )}
      </div>

      <h1 className="text-lg sm:text-xl font-medium text-gray-900 leading-snug line-clamp-3 mb-4">
        {product.title}
      </h1>

      <div className="mb-4">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="text-3xl font-bold text-gray-900 tracking-tight">
            ₹{product.currentPrice?.toLocaleString("en-IN")}
          </span>
          {highestPrice > product.currentPrice && (
            <span className="text-base text-gray-400 line-through">
              ₹{highestPrice.toLocaleString("en-IN")}
            </span>
          )}
        </div>
        {offFromHighestPct > 0 && (
          <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 mt-1">
            <span>↓ {offFromHighestPct}% OFF</span>
            <span className="text-gray-400 font-normal">from tracked high</span>
          </p>
        )}
      </div>

      <div className="inline-flex items-center self-start border border-gray-200 rounded-xl px-3 py-1.5 gap-2.5 mb-5 bg-gray-50/50">
        <span className="text-xs text-gray-500">Share on</span>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on WhatsApp"
          className="text-emerald-600 hover:text-emerald-700 p-1 rounded-lg hover:bg-emerald-50 transition-colors"
        >
          <svg className="w-4 h-4" aria-hidden="true" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.82 14.08c-.25.7-1.44 1.34-2 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.65-.07.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.73.82 2.02.97.3.15.5.22.57.35.08.13.08.73-.17 1.43z" />
          </svg>
        </a>
        <span className="h-4 w-px bg-gray-200" aria-hidden="true" />
        <button
          type="button"
          onClick={handleCopyLink}
          aria-label="Copy product link"
          className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-800 p-1 rounded-lg hover:bg-gray-100 text-xs transition-colors"
        >
          <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          {copied && <span className="text-indigo-600 font-medium">Copied</span>}
        </button>
      </div>

      {product.url && (
        <a
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] rounded-xl text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white shadow-sm shadow-orange-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 transition-all"
        >
          Buy on {siteLabel}
          <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      )}

      {(product.sizes?.length > 0 || product.patterns?.length > 0) && (
        <div className="mt-5 space-y-3.5">
          <VariantGroup title="Size" items={product.sizes} />
          <VariantGroup title="Pattern Name" items={product.patterns} />
        </div>
      )}

      <div className="mt-auto pt-5">
        <a
          href="#competitor-prices"
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-indigo-50/60 hover:border-indigo-200 transition-all group"
        >
          <div>
            <p className="text-xs font-semibold text-gray-800 group-hover:text-indigo-700">Compare Available Prices</p>
            <p className="text-[11px] text-gray-400">Check Flipkart, Amazon & Myntra deals</p>
          </div>
          <svg className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 transition-colors" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </a>
      </div>
    </div>
  );
}
