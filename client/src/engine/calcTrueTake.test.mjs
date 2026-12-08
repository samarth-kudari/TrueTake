import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcFuelCostPerKm,
  calculateTrueTake,
  computeBestHours,
  simulateSkipThreshold,
} from './calcTrueTake.js';
import { parseTripsCsv, SAMPLE_CSV_TEMPLATE } from './parseTripsCsv.js';
import { buildLocalFallbackSummary } from './fallbackSummary.js';
import { formatRs, formatSignedNetRs } from '../utils/formatCurrency.js';
import { DEFAULT_ASSUMPTIONS } from '../config/vehiclePresets.js';
import { SAMPLE_WEEK } from '../data/sampleWeek.js';

test('calcFuelCostPerKm computes exact fuel cost per kilometer', () => {
  assert.equal(calcFuelCostPerKm(90, 45), 2);
  assert.equal(calcFuelCostPerKm(100, 0), 0);
});

test('calculateTrueTake handles empty trips safely without NaN', () => {
  const empty = calculateTrueTake([], DEFAULT_ASSUMPTIONS);
  assert.equal(empty.tripCount, 0);
  assert.equal(empty.hourly.apparent, 0);
  assert.equal(empty.hourly.realTakeHome, 0);
  assert.equal(empty.hourly.lostPercent, 0);
});

test('calculateTrueTake flags money-losing trips and preserves waterfall conservation', () => {
  const report = calculateTrueTake(SAMPLE_WEEK.trips, DEFAULT_ASSUMPTIONS);

  assert.equal(report.tripCount, 21);
  assert.equal(report.losingCount, 5);
  assert.ok(report.totals.gross > report.totals.net);
  assert.ok(report.hourly.apparent > report.hourly.realTakeHome);

  const recomputedNet =
    report.totals.gross -
    report.totals.deductions -
    report.totals.fuel -
    report.totals.wear;
  assert.ok(Math.abs(recomputedNet - report.totals.net) < 0.001);
});

test('computeBestHours orders shift blocks chronologically and calculates active hourly pay', () => {
  const report = calculateTrueTake(SAMPLE_WEEK.trips, DEFAULT_ASSUMPTIONS);
  const blocks = computeBestHours(report.enrichedTrips);

  assert.equal(blocks[0].timeBlock, 'Morning (8–12)');
  assert.equal(blocks[blocks.length - 1].timeBlock, 'Dinner (7–11)');
  assert.ok(blocks.find((b) => b.timeBlock === 'Afternoon (4–7)').netPerActiveHour < 0);
});

test('simulateSkipThreshold improves real hourly pay and handles skipping all trips', () => {
  const report = calculateTrueTake(SAMPLE_WEEK.trips, DEFAULT_ASSUMPTIONS);
  const sim = simulateSkipThreshold(report.enrichedTrips, DEFAULT_ASSUMPTIONS, 9);

  assert.equal(sim.skippedCount, 5);
  assert.equal(sim.keptCount, 16);
  assert.ok(sim.afterHourly > sim.beforeHourly);

  const allSkipped = simulateSkipThreshold(report.enrichedTrips, DEFAULT_ASSUMPTIONS, 999);
  assert.equal(allSkipped.keptCount, 0);
  assert.equal(allSkipped.afterHourly, 0);
});

test('parseTripsCsv parses valid CSV rows, rejects missing headers, and strips formula prefixes', () => {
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

test('formatCurrency and fallbackSummary format Indian rupee strings cleanly', () => {
  assert.equal(formatRs(3434), '₹3,434');
  assert.equal(formatRs(-286), '−₹286');
  assert.equal(formatSignedNetRs(88), '+₹88 net');
  assert.equal(formatSignedNetRs(-14), '−₹14 net');

  const summary = buildLocalFallbackSummary({
    apparentHourly: 342,
    realHourly: 54,
    fuelAndWear: 558,
    unpaidIdleHours: 38,
    losingCount: 5,
    thresholdPerKm: 9,
    afterThresholdHourly: 59,
    bestBlock: 'Dinner (7–11)',
  });
  assert.ok(summary.includes('₹342/hr'));
  assert.ok(summary.includes('₹54/hr'));
});
