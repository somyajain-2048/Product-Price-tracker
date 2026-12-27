export default function ExtensionInstallModal({ open, onClose, onDismissForever, onOpenGuide }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ext-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-gray-100 shadow-xl max-w-md w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-5 text-white relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close extension install popup"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors"
          >
            <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center mb-3">
            <svg className="w-5 h-5 text-white" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
            </svg>
          </div>
          <h2 id="ext-modal-title" className="text-lg font-semibold">
            Install the PriceTrack Extension
          </h2>
          <p className="text-xs text-indigo-100 mt-1">
            Track products in 1 click while browsing Amazon, Flipkart, and Myntra.
          </p>
        </div>

        <div className="p-6 space-y-4">
          <ol className="space-y-2.5 text-xs text-gray-600">
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-semibold flex items-center justify-center flex-shrink-0">1</span>
              <span>Download and unzip <strong className="text-gray-800">PriceTrack-Extension.zip</strong>.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-semibold flex items-center justify-center flex-shrink-0">2</span>
              <span>Open <code className="bg-gray-100 px-1.5 py-0.5 rounded text-pink-600">chrome://extensions</code> and turn on <strong className="text-gray-800">Developer mode</strong>.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-semibold flex items-center justify-center flex-shrink-0">3</span>
              <span>Click <strong className="text-gray-800">Load unpacked</strong> and select the extracted folder.</span>
            </li>
          </ol>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <a
              href="/PriceTrack-Extension.zip"
              download
              onClick={onDismissForever}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
            >
              <svg className="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Extension
            </a>
            <button
              type="button"
              onClick={onOpenGuide}
              className="px-4 py-2.5 min-h-[42px] rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-colors"
            >
              Full Guide
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
            <button
              type="button"
              onClick={onDismissForever}
              className="text-gray-500 hover:text-gray-800 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1 py-0.5"
            >
              I already installed it
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1 py-0.5"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
