import { Link } from "react-router-dom";

export default function TopNav({ onBack }) {
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-gray-100 h-16 flex items-center justify-between px-4 sm:px-6">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to Dashboard"
        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 hover:text-gray-900 border border-gray-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
      >
        <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        <span>Dashboard</span>
      </button>

      <Link
        to="/dashboard"
        aria-label="PriceTrack Dashboard Home"
        className="flex items-center gap-2 rounded-xl px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-sm shadow-indigo-200">
          <svg className="w-3.5 h-3.5 text-white" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        </div>
        <span className="font-display text-base font-medium bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
          PriceTrack
        </span>
      </Link>

      <div className="w-[104px] hidden sm:block" aria-hidden="true" />
    </header>
  );
}
