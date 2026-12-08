/**
 * Top navigation header matching the TrueTake reference layout:
 * Logo mark + title, plain-language subtitle, and honest sample-data indicator.
 */
export default function Header({ dataSourceLabel, hasTrips, apiOnline }) {
  return (
    <header className="no-print border-b border-[#E7E0D6] bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        {/* Left: Brand */}
        <div className="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14191D] text-base font-extrabold text-white shadow-xs"
          >
            T
          </div>
          <span className="text-lg font-extrabold tracking-tight text-[#14191D] sm:text-xl">
            TrueTake
          </span>
        </div>

        {/* Center: Plain-language value prop */}
        <p className="hidden text-sm font-medium text-[#5C636A] md:block">
          Know what you really earn per hour
        </p>

        {/* Right: Honest source badge + subtle backend status dot */}
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-2 rounded-full bg-[#FBF0D9] px-3.5 py-1 text-xs font-semibold text-[#8A5600]"
            title={apiOnline ? 'API connected' : 'Running offline calculation mode'}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                apiOnline ? 'bg-[#0F6B5D]' : 'bg-[#B93C10]'
              }`}
              aria-hidden="true"
            />
            {hasTrips && dataSourceLabel
              ? dataSourceLabel
              : 'Sample week, not real platform data'}
          </span>
        </div>
      </div>
    </header>
  );
}
