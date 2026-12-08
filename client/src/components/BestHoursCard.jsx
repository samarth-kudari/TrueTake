import { formatRs } from '../utils/formatCurrency';

/**
 * Best Hours chart: displays real take-home ₹ per active hour by shift time block,
 * highlighting peak blocks vs. low-paying blocks.
 */
export default function BestHoursCard({ bestHours }) {
  if (!bestHours || bestHours.length === 0) return null;

  const maxHourly = Math.max(
    ...bestHours.map((b) => Math.max(0, b.netPerActiveHour)),
    1
  );
  const sortedByPay = [...bestHours].sort(
    (a, b) => b.netPerActiveHour - a.netPerActiveHour
  );
  const topBlock = sortedByPay[0];
  const worstBlock = sortedByPay[sortedByPay.length - 1];

  return (
    <section
      aria-label="Best hours to work breakdown by shift block"
      className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-[#14191D]">Best hours to work</h3>
        {topBlock && worstBlock && topBlock.timeBlock !== worstBlock.timeBlock && (
          <p className="text-xs font-medium text-[#5C636A]">
            <strong className="text-[#0F6B5D]">{topBlock.timeBlock}</strong> pays{' '}
            <strong className="tabular-nums text-[#0F6B5D]">
              {formatRs(topBlock.netPerActiveHour)}/hr
            </strong>{' '}
            vs. {worstBlock.timeBlock} ({formatRs(worstBlock.netPerActiveHour)}/hr)
          </p>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {bestHours.map((block) => {
          const isPositive = block.netPerActiveHour > 0;
          const isTop = topBlock && block.timeBlock === topBlock.timeBlock;
          const widthPct = isPositive
            ? Math.max(8, Math.round((block.netPerActiveHour / maxHourly) * 100))
            : 8;

          return (
            <div key={block.timeBlock} className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-4 sm:col-span-3">
                <p className="truncate text-xs font-bold text-[#14191D]">
                  {block.timeBlock}
                </p>
                <p className="text-[11px] text-[#5C636A]">{block.tripCount} trips</p>
              </div>

              <div className="col-span-8 flex items-center gap-2.5 sm:col-span-9">
                <div className="h-6 flex-1 overflow-hidden rounded-lg bg-[#FAF7F2]">
                  <div
                    className={`h-full rounded-lg transition-all duration-300 ${
                      !isPositive
                        ? 'bg-[#B93C10]'
                        : isTop
                          ? 'bg-[#0F6B5D]'
                          : 'bg-[#14191D]/80'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <span
                  className={`tabular-nums w-20 shrink-0 text-right text-xs font-extrabold ${
                    !isPositive
                      ? 'text-[#B93C10]'
                      : isTop
                        ? 'text-[#0F6B5D]'
                        : 'text-[#14191D]'
                  }`}
                >
                  {formatRs(block.netPerActiveHour)}/hr
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
