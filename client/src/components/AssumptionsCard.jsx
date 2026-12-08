import { VEHICLE_PRESETS } from '../config/vehiclePresets';

/**
 * Editable assumptions card (Left Panel, top).
 * Honesty guardrail: every cost assumption is transparent and user-editable.
 */
export default function AssumptionsCard({
  assumptions,
  onVehicleChange,
  onFieldChange,
  costsPerKm,
}) {
  const activePreset =
    VEHICLE_PRESETS[assumptions.vehicleType] || VEHICLE_PRESETS.bike_petrol;

  return (
    <div className="rounded-2xl border border-[#E7E0D6] bg-white p-5 shadow-xs">
      <h2 className="text-base font-bold text-[#14191D]">Your assumptions</h2>
      <p className="mt-0.5 text-xs text-[#5C636A]">Every number is editable.</p>

      <div className="mt-4 space-y-3.5">
        <div>
          <label
            htmlFor="vehicleType"
            className="block text-xs font-semibold text-[#3C4248]"
          >
            Vehicle type
          </label>
          <select
            id="vehicleType"
            value={assumptions.vehicleType}
            onChange={(e) => onVehicleChange(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#DDD5C9] bg-white px-3 py-2 text-sm font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
          >
            {Object.values(VEHICLE_PRESETS).map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="fuelPrice"
            className="block text-xs font-semibold text-[#3C4248]"
          >
            {activePreset.fuelLabel}
          </label>
          <input
            id="fuelPrice"
            type="number"
            min="0"
            step="1"
            value={assumptions.fuelPrice}
            onChange={(e) => onFieldChange('fuelPrice', e.target.value)}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#DDD5C9] bg-white px-3 py-2 text-sm font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="mileage"
            className="block text-xs font-semibold text-[#3C4248]"
          >
            {activePreset.mileageLabel}
          </label>
          <input
            id="mileage"
            type="number"
            min="1"
            step="1"
            value={assumptions.mileage}
            onChange={(e) => onFieldChange('mileage', e.target.value)}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#DDD5C9] bg-white px-3 py-2 text-sm font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="wearPerKm"
            className="block text-xs font-semibold text-[#3C4248]"
          >
            Wear and tear (₹/km)
          </label>
          <input
            id="wearPerKm"
            type="number"
            min="0"
            step="0.1"
            value={assumptions.wearPerKm}
            onChange={(e) => onFieldChange('wearPerKm', e.target.value)}
            className="tabular-nums mt-1 w-full rounded-xl border border-[#DDD5C9] bg-white px-3 py-2 text-sm font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="hoursLoggedIn"
              className="block text-xs font-semibold text-[#3C4248]"
            >
              Hours logged in
            </label>
            <input
              id="hoursLoggedIn"
              type="number"
              min="1"
              step="0.5"
              value={assumptions.hoursLoggedIn}
              onChange={(e) => onFieldChange('hoursLoggedIn', e.target.value)}
              className="tabular-nums mt-1 w-full rounded-xl border border-[#DDD5C9] bg-white px-3 py-2 text-sm font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="minWagePerHour"
              className="block text-xs font-semibold text-[#3C4248]"
            >
              Min wage ref (₹/hr)
            </label>
            <input
              id="minWagePerHour"
              type="number"
              min="0"
              step="5"
              value={assumptions.minWagePerHour}
              onChange={(e) => onFieldChange('minWagePerHour', e.target.value)}
              className="tabular-nums mt-1 w-full rounded-xl border border-[#DDD5C9] bg-white px-3 py-2 text-sm font-semibold text-[#14191D] focus:border-[#0F6B5D] focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#5C636A]">
          Running cost:{' '}
          <span className="tabular-nums font-bold text-[#14191D]">
            ₹{costsPerKm.total.toFixed(2)}/km
          </span>{' '}
          (₹{costsPerKm.fuel.toFixed(2)} fuel + ₹{costsPerKm.wear.toFixed(2)} wear)
        </div>
      </div>
    </div>
  );
}
