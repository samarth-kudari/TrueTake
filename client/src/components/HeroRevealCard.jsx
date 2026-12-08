import { ArrowRight } from 'lucide-react';

function formatRs(value) {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

/**
 * Dark charcoal hero reveal card matching the TrueTake mobile & desktop mockups:
 * "You think you earn ₹X/hr -> You really take home ₹Y/hr" + gold loss pill.
 */
export default function HeroRevealCard({ hourly }) {
  const apparent = Math.round(hourly.apparent);
  const realTakeHome = Math.round(hourly.realTakeHome);

  return (
    <div className="rounded-2xl bg-[#14191D] px-6 py-6 text-white shadow-sm sm:px-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          {/* Gross / Apparent */}
          <div>
            <p className="text-xs font-medium text-slate-300">You think you earn</p>
            <p className="tabular-nums mt-1 text-3xl font-extrabold tracking-tight text-slate-200 line-through decoration-[#F5A623]/80 decoration-2 sm:text-4xl">
              {formatRs(apparent)}
              <span className="text-xl font-bold text-slate-300">/hr</span>
            </p>
          </div>

          <ArrowRight
            className="hidden h-6 w-6 shrink-0 text-[#F5A623] sm:block"
            aria-hidden="true"
          />

          {/* Real Take-Home */}
          <div>
            <p className="text-xs font-medium text-slate-300">You really take home</p>
            <p className="tabular-nums mt-1 text-4xl font-extrabold tracking-tight text-[#F5A623] sm:text-5xl">
              {formatRs(realTakeHome)}
              <span className="text-xl font-bold text-[#F5A623]/90">/hr</span>
            </p>
          </div>
        </div>

        {/* Gold Loss Pill */}
        <div className="shrink-0">
          <span className="inline-block rounded-full bg-[#F5A623] px-4 py-1.5 text-xs font-extrabold text-[#14191D]">
            {hourly.lostPercent}% lost to costs and idle time
          </span>
        </div>
      </div>
    </div>
  );
}
