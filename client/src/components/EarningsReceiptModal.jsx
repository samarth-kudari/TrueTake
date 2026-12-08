import { useEffect, useRef } from 'react';
import { Printer, X } from 'lucide-react';
import { VEHICLE_PRESETS } from '../config/vehiclePresets';

function formatRs(value) {
  const rounded = Math.round(value);
  const abs = Math.abs(rounded).toLocaleString('en-IN');
  return rounded < 0 ? `−₹${abs}` : `₹${abs}`;
}

/**
 * Print-ready one-page Earnings Receipt modal.
 * Workers can print or Save as PDF for comparing platforms, disputing deductions,
 * or supporting micro-loan / financial applications.
 */
export default function EarningsReceiptModal({
  isOpen,
  onClose,
  report,
  assumptions,
  dataSourceLabel,
  simulation,
  minPayPerKm,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const preset =
    VEHICLE_PRESETS[assumptions.vehicleType] || VEHICLE_PRESETS.bike_petrol;
  const generatedDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const sortedBest = [...(report.bestHours || [])].sort(
    (a, b) => b.netPerActiveHour - a.netPerActiveHour
  );
  const topShift = sortedBest[0];

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="print-receipt-dialog m-auto w-[min(94vw,720px)] rounded-2xl border border-[#E7E0D6] bg-white p-0 text-[#14191D] shadow-xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-xs"
    >
      {/* Modal Action Header (hidden when printing) */}
      <div className="no-print flex items-center justify-between border-b border-[#E7E0D6] bg-[#FAF7F2] px-5 py-3.5">
        <span className="text-sm font-bold text-[#14191D]">
          One-Page Earnings Receipt
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B93C10] px-4 py-2 text-xs font-bold text-white hover:bg-[#9E320C]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="rounded-xl border border-[#DDD5C9] bg-white p-2 text-[#5C636A] hover:text-[#14191D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Printable Receipt Body */}
      <div className="print-receipt-body space-y-5 p-6 sm:p-8">
        {/* Top Receipt Banner */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E7E0D6] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#14191D] text-xs font-extrabold text-white">
                T
              </div>
              <h2 className="text-lg font-extrabold tracking-tight text-[#14191D]">
                TrueTake Earnings Receipt
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#5C636A]">
              Independent worker income &amp; vehicle cost summary
            </p>
          </div>
          <div className="text-right text-xs text-[#5C636A]">
            <p className="font-bold text-[#14191D]">Generated: {generatedDate}</p>
            <p className="mt-0.5">{dataSourceLabel}</p>
          </div>
        </div>

        {/* Headline Take-Home Box */}
        <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#14191D] p-4 text-white sm:grid-cols-3">
          <div>
            <p className="text-[11px] text-slate-300">App payout rate</p>
            <p className="tabular-nums mt-0.5 text-xl font-bold text-slate-200 line-through">
              {formatRs(report.hourly.apparent)}/hr
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-300">Real take-home rate</p>
            <p className="tabular-nums mt-0.5 text-2xl font-extrabold text-[#F5A623]">
              {formatRs(report.hourly.realTakeHome)}/hr
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-300">Total net take-home</p>
            <p className="tabular-nums mt-0.5 text-2xl font-extrabold text-[#5EEAD4]">
              {formatRs(report.totals.net)}
            </p>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5C636A]">
              Income &amp; Cost Ledger ({report.tripCount} trips)
            </h3>
            <dl className="mt-2.5 divide-y divide-[#EFE9E0] rounded-xl border border-[#E7E0D6] text-sm">
              <div className="flex justify-between px-3.5 py-2">
                <dt className="text-[#3C4248]">Gross payout</dt>
                <dd className="tabular-nums font-bold">{formatRs(report.totals.gross)}</dd>
              </div>
              <div className="flex justify-between px-3.5 py-2 text-[#B93C10]">
                <dt>Platform deductions</dt>
                <dd className="tabular-nums font-bold">
                  −{formatRs(report.totals.deductions)}
                </dd>
              </div>
              <div className="flex justify-between px-3.5 py-2 text-[#B93C10]">
                <dt>Fuel cost</dt>
                <dd className="tabular-nums font-bold">−{formatRs(report.totals.fuel)}</dd>
              </div>
              <div className="flex justify-between px-3.5 py-2 text-[#B93C10]">
                <dt>Vehicle wear &amp; repair</dt>
                <dd className="tabular-nums font-bold">−{formatRs(report.totals.wear)}</dd>
              </div>
              <div className="flex justify-between bg-[#E6F4F1] px-3.5 py-2.5 font-extrabold text-[#0F6B5D]">
                <dt>Real net take-home</dt>
                <dd className="tabular-nums">{formatRs(report.totals.net)}</dd>
              </div>
            </dl>
          </div>

          {/* Assumptions + Time & Insights */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5C636A]">
                Vehicle &amp; Time Assumptions
              </h3>
              <dl className="mt-2.5 divide-y divide-[#EFE9E0] rounded-xl border border-[#E7E0D6] text-xs">
                <div className="flex justify-between px-3.5 py-2">
                  <dt className="text-[#5C636A]">Vehicle</dt>
                  <dd className="font-bold">{preset.label}</dd>
                </div>
                <div className="flex justify-between px-3.5 py-2">
                  <dt className="text-[#5C636A]">Fuel / Mileage</dt>
                  <dd className="tabular-nums font-bold">
                    ₹{assumptions.fuelPrice} / {assumptions.mileage} km
                  </dd>
                </div>
                <div className="flex justify-between px-3.5 py-2">
                  <dt className="text-[#5C636A]">Wear &amp; tear</dt>
                  <dd className="tabular-nums font-bold">₹{assumptions.wearPerKm}/km</dd>
                </div>
                <div className="flex justify-between px-3.5 py-2">
                  <dt className="text-[#5C636A]">Logged-in vs. active</dt>
                  <dd className="tabular-nums font-bold">
                    {report.totals.hoursLoggedIn.toFixed(1)}h logged (
                    {report.totals.unpaidIdleHours.toFixed(1)}h unpaid idle)
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl bg-[#FAF7F2] p-3 text-xs text-[#3C4248]">
              <p>
                <strong>Losing trips:</strong> {report.losingCount} of {report.tripCount} trips
                cost more than they paid.
              </p>
              {topShift && (
                <p className="mt-1">
                  <strong>Best shift block:</strong> {topShift.timeBlock} (
                  {formatRs(topShift.netPerActiveHour)}/active hr).
                </p>
              )}
              <p className="mt-1">
                <strong>Filter impact (≥ ₹{minPayPerKm}/km):</strong> Skipping{' '}
                {simulation.skippedCount} weak trips raises real hourly pay from{' '}
                {formatRs(simulation.beforeHourly)} to {formatRs(simulation.afterHourly)}/hr.
              </p>
            </div>
          </div>
        </div>

        {/* Honesty Guardrail Footer */}
        <p className="border-t border-[#E7E0D6] pt-3 text-[11px] leading-normal text-[#5C636A]">
          <strong>Transparency note:</strong> Calculated deterministically by TrueTake from
          worker-provided trip records and editable cost assumptions. Intended as an independent
          personal earnings summary and not an official platform tax or payroll document.
        </p>
      </div>
    </dialog>
  );
}
