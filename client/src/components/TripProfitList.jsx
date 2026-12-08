import { useState } from 'react';
import { Pencil, Trash2, Check, X, TrendingDown, TrendingUp } from 'lucide-react';
import { formatSignedNetRs } from '../utils/formatCurrency';

/**
 * Red/Green trip profitability list ("Trips that cost you money").
 * Flags losing trips with both color and explicit icon/text cues, and supports inline editing.
 */
export default function TripProfitList({ trips, losingCount, onUpdateTrip, onDeleteTrip }) {
  const [filter, setFilter] = useState('worst');
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ grossPay: '', distanceKm: '', deduction: '' });

  const sorted = [...trips].sort((a, b) => a.netProfit - b.netProfit);
  const visibleTrips = filter === 'worst' ? sorted.slice(0, 6) : trips;

  function startEdit(trip) {
    setEditingId(trip.id);
    setDraft({
      grossPay: String(trip.grossPay),
      distanceKm: String(trip.distanceKm),
      deduction: String(Math.round(trip.deduction)),
    });
  }

  function saveEdit(tripId) {
    onUpdateTrip(tripId, {
      grossPay: Math.max(0, Number(draft.grossPay) || 0),
      distanceKm: Math.max(0.1, Number(draft.distanceKm) || 0.1),
      deduction: Math.max(0, Number(draft.deduction) || 0),
    });
    setEditingId(null);
  }

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#14191D]">Trips that cost you money</h3>
          <p className="text-xs text-[#5C636A]">
            {losingCount > 0
              ? `${losingCount} trip${losingCount === 1 ? '' : 's'} cost you more than it paid`
              : 'Every loaded trip made a positive net profit'}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter trip list"
          className="inline-flex rounded-xl border border-[#E7E0D6] bg-[#FAF7F2] p-0.5 text-xs font-bold"
        >
          <button
            type="button"
            aria-pressed={filter === 'worst'}
            onClick={() => setFilter('worst')}
            className={`rounded-lg px-2.5 py-1 transition ${
              filter === 'worst' ? 'bg-[#14191D] text-white' : 'text-[#5C636A]'
            }`}
          >
            Worst first
          </button>
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`rounded-lg px-2.5 py-1 transition ${
              filter === 'all' ? 'bg-[#14191D] text-white' : 'text-[#5C636A]'
            }`}
          >
            All ({trips.length})
          </button>
        </div>
      </div>

      <ul className="mt-4 max-h-80 space-y-2.5 overflow-y-auto pr-1">
        {visibleTrips.map((trip) => {
          const isEditing = editingId === trip.id;

          return (
            <li
              key={trip.id}
              className="rounded-xl border border-[#EFE9E0] bg-[#FAF7F2]/60 px-3.5 py-2.5"
            >
              {isEditing ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#14191D]">
                    <span>
                      {trip.day} {trip.timeLabel || trip.timeBlock}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => saveEdit(trip.id)}
                        className="rounded-lg bg-[#0F6B5D] p-1 text-white"
                        aria-label="Save trip"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg bg-slate-200 p-1 text-slate-700"
                        aria-label="Cancel edit"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="text-[11px] font-semibold text-[#5C636A]">
                      Paid (₹)
                      <input
                        type="number"
                        value={draft.grossPay}
                        onChange={(e) => setDraft((d) => ({ ...d, grossPay: e.target.value }))}
                        className="mt-0.5 w-full rounded-lg border border-[#DDD5C9] bg-white px-2 py-1 text-xs font-bold text-[#14191D]"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-[#5C636A]">
                      Dist (km)
                      <input
                        type="number"
                        step="0.1"
                        value={draft.distanceKm}
                        onChange={(e) => setDraft((d) => ({ ...d, distanceKm: e.target.value }))}
                        className="mt-0.5 w-full rounded-lg border border-[#DDD5C9] bg-white px-2 py-1 text-xs font-bold text-[#14191D]"
                      />
                    </label>
                    <label className="text-[11px] font-semibold text-[#5C636A]">
                      Cut (₹)
                      <input
                        type="number"
                        value={draft.deduction}
                        onChange={(e) => setDraft((d) => ({ ...d, deduction: e.target.value }))}
                        className="mt-0.5 w-full rounded-lg border border-[#DDD5C9] bg-white px-2 py-1 text-xs font-bold text-[#14191D]"
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#14191D]">
                      {trip.day} {trip.timeLabel ? `${trip.timeLabel}, ` : ''}
                      {trip.distanceKm} km
                    </p>
                    <p className="truncate text-xs text-[#5C636A]">
                      Paid ₹{Math.round(trip.grossPay)}, cut ₹{Math.round(trip.deduction)}, fuel+wear
                      ₹{Math.round(trip.fuelCost + trip.wearCost)}
                      {trip.isLoss ? ' • Cost > pay' : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`tabular-nums inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                        trip.isLoss
                          ? 'bg-[#FDECE6] text-[#B93C10]'
                          : 'bg-[#E6F4F1] text-[#0F6B5D]'
                      }`}
                    >
                      {trip.isLoss ? (
                        <TrendingDown className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <TrendingUp className="h-3 w-3" aria-hidden="true" />
                      )}
                      {formatSignedNetRs(trip.netProfit)}
                      <span className="sr-only">
                        {trip.isLoss ? ' (loss)' : ' (profit)'}
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => startEdit(trip)}
                      className="rounded-lg p-1 text-[#8C939B] hover:bg-white hover:text-[#14191D]"
                      aria-label={`Edit ${trip.day} trip`}
                      title="Edit trip"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTrip(trip.id)}
                      className="rounded-lg p-1 text-[#8C939B] hover:bg-white hover:text-[#B93C10]"
                      aria-label={`Remove ${trip.day} trip`}
                      title="Remove trip"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
