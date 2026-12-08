import { ArrowRight } from 'lucide-react';
import { formatRs } from '../utils/formatCurrency';

/**
 * Interactive What-If slider ("What if I skip weak trips?"):
 * Lets the worker slide a minimum ₹/km threshold and watch real hourly pay jump live.
 */
export default function WhatIfSlider({
  minPayPerKm,
  onChangeMinPayPerKm,
  simulation,
}) {
  const maxSlider = 35;
  const fillPct = Math.min(100, Math.max(0, (minPayPerKm / maxSlider) * 100));

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs">
      <h3 className="text-base font-bold text-[#14191D]">What if I skip weak trips?</h3>
      <p className="mt-1 text-xs font-medium text-[#5C636A]">
        Skip trips paying under{' '}
        <span className="tabular-nums font-extrabold text-[#14191D]">
          ₹{minPayPerKm} per km
        </span>
      </p>

      <div className="mt-5">
        <input
          type="range"
          min="0"
          max={maxSlider}
          step="1"
          value={minPayPerKm}
          onChange={(e) => onChangeMinPayPerKm(Number(e.target.value))}
          aria-label="Skip trips paying under rupees per kilometer"
          aria-valuetext={`Skip trips under ₹${minPayPerKm} per km: ${simulation.skippedCount} of ${simulation.totalCount} skipped, hourly pay ${formatRs(simulation.afterHourly)}`}
          className="tt-slider w-full cursor-pointer"
          style={{
            background: `linear-gradient(to right, #0F6B5D 0%, #0F6B5D ${fillPct}%, #E7E0D6 ${fillPct}%, #E7E0D6 100%)`,
          }}
        />
        <div className="mt-1.5 flex justify-between text-[11px] font-medium text-[#8C939B]">
          <span>₹0/km (Take all)</span>
          <span>₹{maxSlider}/km</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#FAF7F2] p-3.5">
          <p className="text-xs font-medium text-[#5C636A]">Trips skipped</p>
          <p className="tabular-nums mt-1 text-xl font-extrabold text-[#14191D]">
            {simulation.skippedCount} of {simulation.totalCount}
          </p>
        </div>

        <div className="rounded-xl bg-[#E6F4F1] p-3.5">
          <p className="text-xs font-medium text-[#0F6B5D]">Real hourly pay</p>
          <p className="tabular-nums mt-1 flex items-center gap-1.5 text-xl font-extrabold text-[#0F6B5D]">
            <span>{formatRs(simulation.beforeHourly)}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formatRs(simulation.afterHourly)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
