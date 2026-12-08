/**
 * Lightweight, zero-dependency CSV parser for gig trip logs.
 * Supports flexible header names (day, time, timeBlock, platform, gross, distance, mins, deduction).
 */

export const SAMPLE_CSV_TEMPLATE = `day,timeLabel,timeBlock,platform,grossPay,distanceKm,activeMins,deduction
Mon,9:00 am,Morning (8–12),Food Delivery,90,4.2,22,7
Mon,1:20 pm,Lunch (12–4),Food Delivery,160,5.0,26,13
Mon,4:50 pm,Afternoon (4–7),Quick Commerce,42,12.0,38,5
Mon,8:30 pm,Dinner (7–11),Food Delivery,235,4.9,25,19
Tue,5:15 pm,Afternoon (4–7),Parcel,45,13.5,41,5
Tue,9:00 pm,Dinner (7–11),Food Delivery,270,5.3,27,22`;

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeHeader(raw) {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findColIndex(headers, candidates) {
  for (const cand of candidates) {
    const idx = headers.indexOf(cand);
    if (idx !== -1) return idx;
  }
  return -1;
}

function cleanNumber(val, fallback = 0) {
  if (val === undefined || val === null || val === '') return fallback;
  const cleaned = String(val).replace(/[₹$,\s]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const MAX_CSV_ROWS = 500;

function sanitizeTextCell(val, fallback) {
  const cleaned = String(val || '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/^[=+\-@]+/, '') // Guard against formula-like prefixes
    .trim()
    .slice(0, 32);
  return cleaned || fallback;
}

/**
 * Parses CSV text into TrueTake trip objects.
 * @param {string} csvText
 * @returns {{ trips: Array, error: string|null }}
 */
export function parseTripsCsv(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      trips: [],
      error: 'Please include a header row and at least 1 trip row.',
    };
  }

  if (lines.length - 1 > MAX_CSV_ROWS) {
    return {
      trips: [],
      error: `CSV exceeds the ${MAX_CSV_ROWS}-trip limit for browser calculation.`,
    };
  }

  const rawHeaders = splitCsvLine(lines[0]);
  const headers = rawHeaders.map(normalizeHeader);

  const grossIdx = findColIndex(headers, [
    'grosspay',
    'gross',
    'pay',
    'payout',
    'amount',
    'earnings',
    'fare',
  ]);
  const distIdx = findColIndex(headers, ['distancekm', 'distance', 'km', 'kms']);

  if (grossIdx === -1 || distIdx === -1) {
    return {
      trips: [],
      error:
        'CSV needs at least a payout column (grossPay / pay / amount) and a distance column (distanceKm / km).',
    };
  }

  const dayIdx = findColIndex(headers, ['day', 'date']);
  const timeLabelIdx = findColIndex(headers, ['timelabel', 'time', 'timestamp']);
  const blockIdx = findColIndex(headers, ['timeblock', 'slot', 'shift', 'period']);
  const platformIdx = findColIndex(headers, ['platform', 'app', 'source']);
  const minsIdx = findColIndex(headers, ['activemins', 'mins', 'minutes', 'duration']);
  const dedIdx = findColIndex(headers, ['deduction', 'deductions', 'fee', 'commission']);

  const trips = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const grossPay = cleanNumber(cols[grossIdx], NaN);
    const distanceKm = cleanNumber(cols[distIdx], NaN);
    if (!Number.isFinite(grossPay) || !Number.isFinite(distanceKm)) continue;
    if (grossPay < 0 || distanceKm < 0) continue;

    trips.push({
      id: `csv-${i}`,
      day: dayIdx !== -1 ? sanitizeTextCell(cols[dayIdx], `Trip ${i}`) : `Trip ${i}`,
      timeLabel: timeLabelIdx !== -1 ? sanitizeTextCell(cols[timeLabelIdx], '') : '',
      timeBlock: blockIdx !== -1 ? sanitizeTextCell(cols[blockIdx], 'Lunch (12–4)') : 'Lunch (12–4)',
      platform: platformIdx !== -1 ? sanitizeTextCell(cols[platformIdx], 'Delivery') : 'Delivery',
      grossPay,
      distanceKm,
      activeMins: minsIdx !== -1 ? Math.max(1, cleanNumber(cols[minsIdx], 25)) : 25,
      deduction:
        dedIdx !== -1 && cols[dedIdx] !== ''
          ? Math.max(0, cleanNumber(cols[dedIdx], 0))
          : undefined,
    });
  }

  if (trips.length === 0) {
    return {
      trips: [],
      error: 'No valid trip rows found. Check that payout and distance values are numbers.',
    };
  }

  return { trips, error: null };
}
