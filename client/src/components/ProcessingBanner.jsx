import { CheckCircle2, Loader2 } from 'lucide-react';

const STAGES = [
  'Reading trips',
  'Calculating costs',
  'Finding patterns',
];

/**
 * Staged ~2-second processing indicator shown when analyzing trips.
 * @param {{ stageIndex: number }} props
 */
export default function ProcessingBanner({ stageIndex }) {
  const progressPct = Math.min(100, Math.round(((stageIndex + 1) / STAGES.length) * 100));

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#E7E0D6] bg-white p-6 shadow-xs"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Loader2 className="h-5 w-5 animate-spin text-[#B93C10]" />
          <p className="text-base font-bold text-[#14191D]">
            {STAGES[stageIndex] || STAGES[STAGES.length - 1]}…
          </p>
        </div>
        <span className="tabular-nums text-xs font-bold text-[#5C636A]">
          {progressPct}%
        </span>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EFE9E0]">
        <div
          className="h-full rounded-full bg-[#0F6B5D] transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {STAGES.map((label, idx) => {
          const isDone = idx < stageIndex;
          const isCurrent = idx === stageIndex;
          return (
            <div
              key={label}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold ${
                isDone
                  ? 'bg-[#E6F4F1] text-[#0F6B5D]'
                  : isCurrent
                    ? 'bg-[#FBF0D9] text-[#8A5600]'
                    : 'bg-[#FAF7F2] text-[#8C939B]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
