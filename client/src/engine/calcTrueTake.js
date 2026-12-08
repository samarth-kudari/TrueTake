/**
 * Pure deterministic calculation engine for TrueTake.
 * Zero AI calls here: every rupee figure is reproducible math.
 */

const TIME_BLOCK_ORDER = [
  'Morning (8–12)',
  'Lunch (12–4)',
  'Afternoon (4–7)',
  'Dinner (7–11)',
  'Late Night',
];

/**
 * Computes fuel cost per km from fuel price and vehicle mileage.
 * @param {number} fuelPrice - Price per litre/kg/charge in ₹
 * @param {number} mileage - Distance per unit in km
 * @returns {number} Cost per km in ₹
 */
export function calcFuelCostPerKm(fuelPrice, mileage) {
  if (!mileage || mileage <= 0) return 0;
  return fuelPrice / mileage;
}

/**
 * Groups enriched trips by time block to show real net take-home per active hour.
 * @param {Array} enrichedTrips
 * @returns {Array}
 */
export function computeBestHours(enrichedTrips) {
  const buckets = new Map();

  for (const trip of enrichedTrips) {
    const block = trip.timeBlock || 'Other';
    if (!buckets.has(block)) {
      buckets.set(block, {
        timeBlock: block,
        tripCount: 0,
        totalNet: 0,
        totalGross: 0,
        totalActiveMins: 0,
        losingTrips: 0,
      });
    }
    const entry = buckets.get(block);
    entry.tripCount += 1;
    entry.totalNet += trip.netProfit;
    entry.totalGross += trip.grossPay;
    entry.totalActiveMins += trip.activeMins;
    if (trip.isLoss) entry.losingTrips += 1;
  }

  const rows = Array.from(buckets.values()).map((entry) => {
    const activeHours = entry.totalActiveMins / 60;
    const netPerActiveHour = activeHours > 0 ? entry.totalNet / activeHours : 0;
    return {
      ...entry,
      activeHours,
      netPerActiveHour,
      avgNetPerTrip: entry.tripCount > 0 ? entry.totalNet / entry.tripCount : 0,
    };
  });

  rows.sort((a, b) => {
    const idxA = TIME_BLOCK_ORDER.indexOf(a.timeBlock);
    const idxB = TIME_BLOCK_ORDER.indexOf(b.timeBlock);
    const rankA = idxA === -1 ? 99 : idxA;
    const rankB = idxB === -1 ? 99 : idxB;
    return rankA - rankB;
  });

  return rows;
}

/**
 * Calculates per-trip economics and overall weekly/period take-home metrics.
 * @param {Array} trips - List of trip objects
 * @param {Object} assumptions - Editable vehicle and wage assumptions
 * @returns {Object} Full deterministic breakdown
 */
export function calculateTrueTake(trips, assumptions) {
  const safeTrips = Array.isArray(trips) ? trips : [];
  const fuelPerKm = calcFuelCostPerKm(
    Number(assumptions.fuelPrice) || 0,
    Number(assumptions.mileage) || 1
  );
  const wearPerKm = Math.max(0, Number(assumptions.wearPerKm) || 0);
  const fallbackDeductionRate =
    Math.max(0, Number(assumptions.deductionRatePercent) || 0) / 100;
  const minWagePerHour = Math.max(0, Number(assumptions.minWagePerHour) || 0);

  const enrichedTrips = safeTrips.map((trip, index) => {
    const grossPay = Math.max(0, Number(trip.grossPay) || 0);
    const distanceKm = Math.max(0, Number(trip.distanceKm) || 0);
    const activeMins = Math.max(1, Number(trip.activeMins) || 1);
    const deduction =
      trip.deduction !== undefined && trip.deduction !== null && trip.deduction !== ''
        ? Math.max(0, Number(trip.deduction) || 0)
        : grossPay * fallbackDeductionRate;

    const fuelCost = distanceKm * fuelPerKm;
    const wearCost = distanceKm * wearPerKm;
    const netProfit = grossPay - deduction - fuelCost - wearCost;
    const payPerKm = distanceKm > 0 ? grossPay / distanceKm : grossPay;

    return {
      ...trip,
      id: trip.id || `trip-${index + 1}`,
      grossPay,
      distanceKm,
      activeMins,
      deduction,
      fuelCost,
      wearCost,
      netProfit,
      payPerKm,
      isLoss: netProfit < 0,
    };
  });

  const totalGross = enrichedTrips.reduce((sum, t) => sum + t.grossPay, 0);
  const totalDeductions = enrichedTrips.reduce((sum, t) => sum + t.deduction, 0);
  const totalFuel = enrichedTrips.reduce((sum, t) => sum + t.fuelCost, 0);
  const totalWear = enrichedTrips.reduce((sum, t) => sum + t.wearCost, 0);
  const totalNet = totalGross - totalDeductions - totalFuel - totalWear;

  const totalActiveHours =
    enrichedTrips.reduce((sum, t) => sum + t.activeMins, 0) / 60;
  const hoursLoggedIn = Math.max(
    totalActiveHours,
    Number(assumptions.hoursLoggedIn) || 0,
    0.1
  );
  const unpaidIdleHours = Math.max(0, hoursLoggedIn - totalActiveHours);

  const apparentHourly = totalActiveHours > 0 ? totalGross / totalActiveHours : 0;
  const realTakeHomeHourly = enrichedTrips.length > 0 ? totalNet / hoursLoggedIn : 0;
  const idleTimeOpportunityLoss = unpaidIdleHours * minWagePerHour;
  const lostPercent =
    apparentHourly > 0
      ? Math.max(
          0,
          Math.min(100, Math.round((1 - realTakeHomeHourly / apparentHourly) * 100))
        )
      : 0;

  // Waterfall steps matching Gross -> Deductions -> Fuel -> Wear -> Take-home
  const afterDeductions = Math.max(0, totalGross - totalDeductions);
  const afterFuel = Math.max(0, afterDeductions - totalFuel);
  const waterfall = [
    { id: 'gross', label: 'Gross', shortLabel: 'Gross', amount: totalGross, bottom: 0, top: totalGross, kind: 'start' },
    { id: 'deductions', label: 'Platform cut', shortLabel: 'Platform', amount: -totalDeductions, bottom: afterDeductions, top: totalGross, kind: 'drop' },
    { id: 'fuel', label: 'Fuel', shortLabel: 'Fuel', amount: -totalFuel, bottom: afterFuel, top: afterDeductions, kind: 'drop' },
    { id: 'wear', label: 'Vehicle wear', shortLabel: 'Wear', amount: -totalWear, bottom: Math.max(0, totalNet), top: afterFuel, kind: 'drop' },
    { id: 'net', label: 'Take-home', shortLabel: 'Take-home', amount: totalNet, bottom: 0, top: Math.max(0, totalNet), kind: 'end' },
  ];

  const bestHours = computeBestHours(enrichedTrips);
  const losingCount = enrichedTrips.filter((t) => t.isLoss).length;

  return {
    tripCount: enrichedTrips.length,
    losingCount,
    enrichedTrips,
    waterfall,
    bestHours,
    totals: {
      gross: totalGross,
      deductions: totalDeductions,
      fuel: totalFuel,
      wear: totalWear,
      net: totalNet,
      activeHours: totalActiveHours,
      hoursLoggedIn,
      unpaidIdleHours,
      idleTimeOpportunityLoss,
    },
    hourly: {
      apparent: apparentHourly,
      realTakeHome: realTakeHomeHourly,
      minWageReference: minWagePerHour,
      gapPerHour: apparentHourly - realTakeHomeHourly,
      lostPercent,
    },
    costsPerKm: {
      fuel: fuelPerKm,
      wear: wearPerKm,
      total: fuelPerKm + wearPerKm,
    },
  };
}

/**
 * Simulates skipping weak trips whose gross pay/km is below minPayPerKm.
 * Notice: when skipping bad trips, the worker avoids fuel/wear losses and frees idle/active time,
 * recalculating real hourly pay across the remaining logged-in hours (minus skipped trip active time).
 * @param {Array} enrichedTrips
 * @param {Object} assumptions
 * @param {number} minPayPerKm
 * @returns {Object}
 */
export function simulateSkipThreshold(enrichedTrips, assumptions, minPayPerKm) {
  const totalCount = enrichedTrips.length;
  if (totalCount === 0) {
    return {
      skippedCount: 0,
      keptCount: 0,
      totalCount: 0,
      beforeHourly: 0,
      afterHourly: 0,
      gainPerHour: 0,
    };
  }

  const totalNetAll = enrichedTrips.reduce((s, t) => s + t.netProfit, 0);
  const totalActiveHoursAll =
    enrichedTrips.reduce((s, t) => s + t.activeMins, 0) / 60;
  const loggedHoursAll = Math.max(
    totalActiveHoursAll,
    Number(assumptions.hoursLoggedIn) || 0,
    0.1
  );
  const beforeHourly = totalNetAll / loggedHoursAll;

  const keptTrips = enrichedTrips.filter((t) => t.payPerKm >= minPayPerKm);
  const skippedTrips = enrichedTrips.filter((t) => t.payPerKm < minPayPerKm);
  const skippedCount = skippedTrips.length;

  if (keptTrips.length === 0) {
    return {
      skippedCount,
      keptCount: 0,
      totalCount,
      beforeHourly,
      afterHourly: 0,
      gainPerHour: -beforeHourly,
    };
  }

  const keptNet = keptTrips.reduce((s, t) => s + t.netProfit, 0);
  const skippedActiveHours =
    skippedTrips.reduce((s, t) => s + t.activeMins, 0) / 60;
  const keptActiveHours =
    keptTrips.reduce((s, t) => s + t.activeMins, 0) / 60;
  // Remaining logged-in time after skipping those dispatches
  const adjustedLoggedHours = Math.max(
    keptActiveHours,
    loggedHoursAll - skippedActiveHours,
    0.1
  );
  const afterHourly = keptNet / adjustedLoggedHours;

  return {
    skippedCount,
    keptCount: keptTrips.length,
    totalCount,
    beforeHourly,
    afterHourly,
    gainPerHour: afterHourly - beforeHourly,
  };
}
