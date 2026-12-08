import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcFuelCostPerKm,
  calculateTrueTake,
  simulateSkipThreshold,
} from './calcTrueTake.js';
import { parseTripsCsv, SAMPLE_CSV_TEMPLATE } from './parseTripsCsv.js';
import { DEFAULT_ASSUMPTIONS } from '../config/vehiclePresets.js';
import { SAMPLE_WEEK } from '../data/sampleWeek.js';

test('calcFuelCostPerKm computes exact fuel cost per kilometer', () => {
  assert.equal(calcFuelCostPerKm(90, 45), 2);
  assert.equal(calcFuelCostPerKm(100, 0), 0);
});

test('calculateTrueTake flags money-losing trips and computes waterfall totals', () => {
  const report = calculateTrueTake(SAMPLE_WEEK.trips, DEFAULT_ASSUMPTIONS);

  assert.equal(report.tripCount, 21);
  assert.equal(report.losingCount, 5);
  assert.ok(report.totals.gross > report.totals.net);
  assert.ok(report.hourly.apparent > report.hourly.realTakeHome);

  // Waterfall conservation check: Gross - Deductions - Fuel - Wear === Net
  const recomputedNet =
    report.totals.gross -
    report.totals.deductions -
    report.totals.fuel -
    report.totals.wear;
  assert.ok(Math.abs(recomputedNet - report.totals.net) < 0.001);
});

test('simulateSkipThreshold improves real hourly pay when skipping weak trips', () => {
  const report = calculateTrueTake(SAMPLE_WEEK.trips, DEFAULT_ASSUMPTIONS);
  const sim = simulateSkipThreshold(report.enrichedTrips, DEFAULT_ASSUMPTIONS, 9);

  assert.equal(sim.skippedCount, 5);
  assert.equal(sim.keptCount, 16);
  assert.ok(sim.afterHourly > sim.beforeHourly);

  // Edge case: threshold higher than all trips does not produce NaN
  const allSkipped = simulateSkipThreshold(report.enrichedTrips, DEFAULT_ASSUMPTIONS, 999);
  assert.equal(allSkipped.keptCount, 0);
  assert.equal(allSkipped.afterHourly, 0);
});

test('parseTripsCsv parses valid CSV rows and rejects missing required headers', () => {
  const valid = parseTripsCsv(SAMPLE_CSV_TEMPLATE);
  assert.equal(valid.error, null);
  assert.equal(valid.trips.length, 6);

  const invalid = parseTripsCsv('day,platform\nMon,Swiggy');
  assert.equal(invalid.trips.length, 0);
  assert.ok(invalid.error);

  const formulaAttempt = parseTripsCsv(
    'day,platform,grossPay,distanceKm\n=CMD(),+Swiggy,100,4'
  );
  assert.equal(formulaAttempt.trips.length, 1);
  assert.equal(formulaAttempt.trips[0].day, 'CMD()');
  assert.equal(formulaAttempt.trips[0].platform, 'Swiggy');
});
