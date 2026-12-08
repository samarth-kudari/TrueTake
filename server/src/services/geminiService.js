import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';

const SUPPORTED_TIME_BLOCKS = [
  'Morning (8–12)',
  'Lunch (12–4)',
  'Afternoon (4–7)',
  'Dinner (7–11)',
  'Late Night',
];

const ALLOWED_LANGUAGES = new Set([
  'English',
  'Hindi',
  'Kannada',
  'Marathi',
  'Tamil',
  'Telugu',
]);

/**
 * Allowlists the target language to prevent prompt injection via request body.
 * @param {string} raw
 * @returns {string}
 */
export function sanitizeLanguage(raw) {
  return ALLOWED_LANGUAGES.has(raw) ? raw : 'English';
}

/**
 * Sanitizes short text hints before including them in a model prompt.
 * @param {string} raw
 * @returns {string}
 */
export function sanitizePlatformHint(raw) {
  return String(raw || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\w ()–-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30);
}

/**
 * Checks whether a real Gemini API key is present (not empty or placeholder).
 * @returns {boolean}
 */
export function isGeminiConfigured() {
  return (
    Boolean(env.geminiApiKey) &&
    env.geminiApiKey !== 'your_gemini_api_key_here'
  );
}

function getClient() {
  if (!isGeminiConfigured()) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  return new GoogleGenAI({ apiKey: env.geminiApiKey });
}

function normalizeTimeBlock(raw) {
  const text = String(raw || '').toLowerCase();
  if (text.includes('morning')) return 'Morning (8–12)';
  if (text.includes('lunch') || text.includes('noon')) return 'Lunch (12–4)';
  if (text.includes('afternoon') || text.includes('evening')) return 'Afternoon (4–7)';
  if (text.includes('dinner') || text.includes('night')) return 'Dinner (7–11)';
  if (SUPPORTED_TIME_BLOCKS.includes(raw)) return raw;
  return 'Lunch (12–4)';
}

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Uses Gemini multimodal vision to extract structured gig trips from a payout screenshot.
 * @param {{ imageBase64: string, mimeType: string, platformHint?: string }} params
 * @returns {Promise<{ trips: Array, detectedHoursLoggedIn: number|null }>}
 */
export async function extractTripsFromScreenshot({
  imageBase64,
  mimeType,
  platformHint = '',
}) {
  const ai = getClient();
  const base64Payload = String(imageBase64 || '').replace(/^data:[^;]+;base64,/, '');

  const prompt = `You are reading a gig delivery or ride-hailing worker's earnings screenshot (${platformHint || 'Swiggy, Zomato, Uber, Ola, Rapido, Zepto, Blinkit, or Porter'}).
Extract every visible trip or payout line item into strict JSON with this shape:
{
  "detectedHoursLoggedIn": number or null,
  "trips": [
    {
      "day": "Mon" or visible date string,
      "timeLabel": "e.g. 1:15 pm",
      "timeBlock": one of ["Morning (8–12)", "Lunch (12–4)", "Afternoon (4–7)", "Dinner (7–11)", "Late Night"],
      "platform": "Food Delivery" or app name visible,
      "grossPay": number in INR,
      "distanceKm": number in km (estimate conservatively only if total distance is shown, otherwise 4),
      "activeMins": number in minutes (default 25 if not shown),
      "deduction": number in INR (platform fee/commission/TDS shown, or 0 if not shown)
    }
  ]
}
Only include numbers visible or directly derivable from the screenshot. Never invent extra trips.`;

  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents: [
      {
        inlineData: {
          data: base64Payload,
          mimeType: mimeType || 'image/png',
        },
      },
      { text: prompt },
    ],
    config: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });

  const parsed = parseJsonSafe(response.text);
  const rawTrips = Array.isArray(parsed?.trips) ? parsed.trips : [];

  const trips = rawTrips
    .map((t, idx) => ({
      id: `ai-${Date.now()}-${idx + 1}`,
      day: String(t.day || 'Trip').slice(0, 20),
      timeLabel: String(t.timeLabel || '').slice(0, 20),
      timeBlock: normalizeTimeBlock(t.timeBlock),
      platform: String(t.platform || platformHint || 'Gig App').slice(0, 30),
      grossPay: Math.max(0, Number(t.grossPay) || 0),
      distanceKm: Math.max(0.5, Number(t.distanceKm) || 4),
      activeMins: Math.max(5, Number(t.activeMins) || 25),
      deduction: Math.max(0, Number(t.deduction) || 0),
    }))
    .filter((t) => t.grossPay > 0);

  const detectedHours =
    parsed?.detectedHoursLoggedIn !== null &&
    parsed?.detectedHoursLoggedIn !== undefined &&
    Number(parsed.detectedHoursLoggedIn) > 0
      ? Number(parsed.detectedHoursLoggedIn)
      : null;

  return {
    trips,
    detectedHoursLoggedIn: detectedHours,
  };
}

/**
 * Generates a 3-sentence plain-language summary of the worker's real take-home pay.
 * @param {{ summary: Object, language: string }} params
 * @returns {Promise<string>}
 */
export async function generatePlainLanguageExplanation({ summary, language = 'English' }) {
  const ai = getClient();

  const prompt = `You are explaining a gig worker's real take-home pay calculation in simple, respectful, everyday ${language}.
Write EXACTLY 3 short sentences. No bullet points, no markdown, no jargon, no emojis.
Sentence 1: Compare what the app makes it look like (₹${Math.round(summary.apparentHourly)}/hr) vs what they really take home (₹${Math.round(summary.realHourly)}/hr).
Sentence 2: Point out where most money leaked (₹${Math.round(summary.fuelAndWear)} on petrol & vehicle wear, ₹${Math.round(summary.deductions)} in deductions, ${summary.unpaidIdleHours.toFixed(1)} unpaid waiting hours, and ${summary.losingCount} trips that cost money).
Sentence 3: Give one practical action based on their data (skip trips paying under ₹${summary.thresholdPerKm}/km to lift pay to ₹${Math.round(summary.afterThresholdHourly)}/hr, and focus on ${summary.bestBlock || 'peak dinner/lunch'} hours).`;

  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents: [{ text: prompt }],
    config: {
      temperature: 0.3,
    },
  });

  return String(response.text || '').trim();
}
