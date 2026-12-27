export default function BuyGauge({ score }) {
  const clamped = Math.max(0, Math.min(100, score));
  const angle = -90 + (clamped / 100) * 180;

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 115" className="w-40 h-24 overflow-visible" aria-hidden="true">
        <path d="M 20 100 A 80 80 0 0 1 35.3 53" fill="none" stroke="#ef4444" strokeWidth="16" strokeLinecap="butt" />
        <path d="M 35.3 53 A 80 80 0 0 1 75.3 23.9" fill="none" stroke="#f97316" strokeWidth="16" strokeLinecap="butt" />
        <path d="M 75.3 23.9 A 80 80 0 0 1 124.7 23.9" fill="none" stroke="#eab308" strokeWidth="16" strokeLinecap="butt" />
        <path d="M 124.7 23.9 A 80 80 0 0 1 164.7 53" fill="none" stroke="#84cc16" strokeWidth="16" strokeLinecap="butt" />
        <path d="M 164.7 53 A 80 80 0 0 1 180 100" fill="none" stroke="#22c55e" strokeWidth="16" strokeLinecap="butt" />

        <g transform={`translate(100, 100) rotate(${angle})`}>
          <line x1="0" y1="0" x2="0" y2="-66" stroke="#312e81" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="0" cy="0" r="6" fill="#312e81" />
          <circle cx="0" cy="0" r="2.5" fill="#ffffff" />
        </g>

        <text x="16" y="114" fontSize="11" fill="#6b7280" textAnchor="middle">0</text>
        <text x="184" y="114" fontSize="11" fill="#6b7280" textAnchor="middle">100</text>
      </svg>
      <div className="flex items-center gap-4 text-[11px] text-gray-500 mt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-sm bg-red-500" /> Bad Time
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-sm bg-green-500" /> Good Time
        </span>
      </div>
    </div>
  );
}
