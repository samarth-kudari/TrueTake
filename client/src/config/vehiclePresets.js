/**
 * Editable default vehicle assumptions.
 * Honesty guardrail: every figure here is an editable starting estimate,
 * never a hidden or hard-coded claim about real platform rates.
 */
export const VEHICLE_PRESETS = {
  bike_petrol: {
    id: 'bike_petrol',
    label: 'Petrol Bike / Scooter',
    fuelLabel: 'Petrol price (₹/litre)',
    fuelPrice: 105,
    mileage: 45,
    mileageLabel: 'Mileage (km/litre)',
    wearPerKm: 1.5,
  },
  bike_ev: {
    id: 'bike_ev',
    label: 'Electric Scooter',
    fuelLabel: 'Charging cost (₹/full charge)',
    fuelPrice: 25,
    mileage: 75,
    mileageLabel: 'Range per charge (km)',
    wearPerKm: 1.1,
  },
  auto_cng: {
    id: 'auto_cng',
    label: 'Auto / 3-Wheeler (CNG)',
    fuelLabel: 'CNG price (₹/kg)',
    fuelPrice: 80,
    mileage: 28,
    mileageLabel: 'Mileage (km/kg)',
    wearPerKm: 2.5,
  },
  cab_car: {
    id: 'cab_car',
    label: 'Cab / Car',
    fuelLabel: 'Fuel price (₹/litre or kg)',
    fuelPrice: 95,
    mileage: 18,
    mileageLabel: 'Mileage (km/unit)',
    wearPerKm: 4.0,
  },
};

export const DEFAULT_ASSUMPTIONS = {
  vehicleType: 'bike_petrol',
  fuelPrice: 105,
  mileage: 45,
  wearPerKm: 1.5,
  deductionRatePercent: 5, // Platform commission / TDS / insurance / payout fee estimate
  minWagePerHour: 120, // User-editable local minimum wage reference (₹/hr)
  hoursLoggedIn: 48, // Total app-on hours for the period
};
