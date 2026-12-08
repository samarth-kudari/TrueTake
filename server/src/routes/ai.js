import { Router } from 'express';
import {
  extractTripsFromScreenshot,
  generatePlainLanguageExplanation,
  isGeminiConfigured,
  sanitizeLanguage,
  sanitizePlatformHint,
} from '../services/geminiService.js';
import {
  generateGroqExplanation,
  isGroqConfigured,
} from '../services/groqService.js';
import { buildDeterministicFallbackExplanation } from '../services/fallbackExplainer.js';

const router = Router();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const MAX_BASE64_LENGTH = 7_500_000; // ~5.5 MB decoded

function clampNum(value, min, max, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeSummary(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return {
    apparentHourly: clampNum(raw.apparentHourly, 0, 100_000, 0),
    realHourly: clampNum(raw.realHourly, -100_000, 100_000, 0),
    fuelAndWear: clampNum(raw.fuelAndWear, 0, 1_000_000, 0),
    deductions: clampNum(raw.deductions, 0, 1_000_000, 0),
    unpaidIdleHours: clampNum(raw.unpaidIdleHours, 0, 500, 0),
    losingCount: Math.round(clampNum(raw.losingCount, 0, 5000, 0)),
    thresholdPerKm: clampNum(raw.thresholdPerKm, 0, 500, 9),
    afterThresholdHourly: clampNum(raw.afterThresholdHourly, -100_000, 100_000, 0),
    bestBlock: sanitizePlatformHint(raw.bestBlock || 'Dinner (7–11)'),
  };
}

/**
 * POST /api/ai/extract-screenshot
 * Extracts trip rows from an uploaded earnings screenshot using Gemini multimodal.
 * Returns source: 'fallback' (without faking AI trips) when API key is missing or fails.
 */
router.post('/extract-screenshot', async (req, res) => {
  const { imageBase64, mimeType = 'image/png', platformHint = '' } = req.body || {};

  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    return res.status(400).json({ error: 'imageBase64 is required.' });
  }

  if (imageBase64.length > MAX_BASE64_LENGTH) {
    return res.status(413).json({ error: 'Screenshot is too large (max 5 MB).' });
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return res.status(400).json({
      error: 'Unsupported image type. Use PNG, JPEG, or WEBP.',
    });
  }

  const safeHint = sanitizePlatformHint(platformHint);

  if (!isGeminiConfigured()) {
    return res.json({
      source: 'fallback',
      reason: 'GEMINI_API_KEY is not configured in .env.',
      trips: [],
      detectedHoursLoggedIn: null,
    });
  }

  try {
    const result = await extractTripsFromScreenshot({
      imageBase64,
      mimeType,
      platformHint: safeHint,
    });

    return res.json({
      source: 'gemini',
      ...result,
    });
  } catch (err) {
    console.error('Gemini screenshot extraction error:', err.message);
    return res.json({
      source: 'fallback',
      reason: 'Gemini request could not complete. Please review or add trips manually.',
      trips: [],
      detectedHoursLoggedIn: null,
    });
  }
});

/**
 * POST /api/ai/explain
 * Produces a 3-sentence plain-language summary via Gemini, with a clearly labeled
 * deterministic offline fallback if GEMINI_API_KEY is missing or unavailable.
 */
router.post('/explain', async (req, res) => {
  const rawSummary = req.body?.summary;
  const safeLanguage = sanitizeLanguage(req.body?.language);
  const safeSummary = sanitizeSummary(rawSummary);

  if (!safeSummary) {
    return res.status(400).json({ error: 'Valid summary object is required.' });
  }

  if (isGeminiConfigured()) {
    try {
      const text = await generatePlainLanguageExplanation({
        summary: safeSummary,
        language: safeLanguage,
      });
      return res.json({
        source: 'gemini',
        language: safeLanguage,
        text,
      });
    } catch (err) {
      console.error('Gemini explain error:', err.message);
    }
  }

  if (isGroqConfigured()) {
    try {
      const text = await generateGroqExplanation({
        summary: safeSummary,
        language: safeLanguage,
      });
      return res.json({
        source: 'groq',
        language: safeLanguage,
        text,
      });
    } catch (err) {
      console.error('Groq explain error:', err.message);
    }
  }

  return res.json({
    source: 'offline-deterministic',
    language: safeLanguage,
    text: buildDeterministicFallbackExplanation({
      summary: safeSummary,
      language: safeLanguage,
    }),
  });
});

export default router;
