function formatRs(value) {
  const abs = Math.round(Math.abs(value));
  const formatted = abs.toLocaleString('en-IN');
  return value < 0 ? `−₹${formatted}` : `₹${formatted}`;
}

/**
 * Waterfall chart ("Where your ₹X went"):
 * - Desktop (sm+): Vertical stepped waterfall bars matching PDF 2
 * - Mobile (<sm): Compact horizontal bars matching PDF 1
 */
export default function WaterfallChart({ waterfall, totals }) {
  const maxVal = Math.max(totals.gross, 1);

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-[#14191D]">
          Where your {formatRs(totals.gross)} went
        </h2>
        <span className="text-xs font-medium text-[#5C636A]">
          + {totals.unpaidIdleHours.toFixed(1)} hrs unpaid waiting time
        </span>
      </div>

      {/* MOBILE HORIZONTAL BARS (< sm) */}
      <div className="mt-4 space-y-3 sm:hidden">
        {waterfall.map((step) => {
          const absAmount = Math.abs(step.amount);
          const widthPct = Math.max(8, Math.round((absAmount / maxVal) * 100));
          const barColor =
            step.kind === 'start'
              ? 'bg-[#14191D]'
              : step.kind === 'end'
                ? 'bg-[#0F6B5D]'
                : 'bg-[#B93C10]';
          const textColor =
            step.kind === 'start'
              ? 'text-[#14191D]'
              : step.kind === 'end'
                ? 'text-[#0F6B5D]'
                : 'text-[#B93C10]';

          return (
            <div key={step.id} className="grid grid-cols-12 items-center gap-2">
              <span
                className={`col-span-3 text-xs ${
                  step.kind === 'end' ? 'font-bold text-[#14191D]' : 'font-medium text-[#3C4248]'
                }`}
              >
                {step.shortLabel}
              </span>
              <div className="col-span-9 flex items-center gap-2">
                <div
                  className={`h-6 rounded-md transition-all duration-300 ${barColor}`}
                  style={{ width: `${widthPct}%` }}
                />
                <span className={`tabular-nums shrink-0 text-xs font-bold ${textColor}`}>
                  {formatRs(step.amount)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP VERTICAL STEPPED WATERFALL (sm+) */}
      <div className="mt-6 hidden sm:block">
        <div className="grid grid-cols-5 items-end gap-4 border-b border-[#EFE9E0] pb-2 pt-6">
          {waterfall.map((step) => {
            const topPct = Math.min(100, Math.max(0, (step.top / maxVal) * 100));
            const bottomPct = Math.min(100, Math.max(0, (step.bottom / maxVal) * 100));
            const heightPct = Math.max(3, topPct - bottomPct);

            const barColor =
              step.kind === 'start'
                ? 'bg-[#14191D]'
                : step.kind === 'end'
                  ? 'bg-[#0F6B5D]'
                  : 'bg-[#B93C10]';

            const labelColor =
              step.kind === 'start'
                ? 'text-[#14191D]'
                : step.kind === 'end'
                  ? 'text-[#0F6B5D]'
                  : 'text-[#B93C10]';

            return (
              <div key={step.id} className="flex flex-col items-center">
                {/* 190px waterfall stage */}
                <div className="relative h-48 w-full max-w-[84px]">
                  <div
                    className="absolute inset-x-0 flex flex-col items-center transition-all duration-300"
                    style={{
                      bottom: `${bottomPct}%`,
                      height: `${heightPct}%`,
                    }}
                  >
                    <span
                      className={`tabular-nums -mt-6 mb-1 whitespace-nowrap text-xs font-extrabold ${labelColor}`}
                    >
                      {formatRs(step.amount)}
                    </span>
                    <div className={`h-full w-full rounded-md ${barColor}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Category labels below baseline */}
        <div className="mt-2.5 grid grid-cols-5 gap-4 text-center">
          {waterfall.map((step) => (
            <span
              key={step.id}
              className={`text-xs ${
                step.kind === 'end' ? 'font-bold text-[#14191D]' : 'font-medium text-[#5C636A]'
              }`}
            >
              {step.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
