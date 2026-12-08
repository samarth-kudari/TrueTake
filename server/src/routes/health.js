import { Router } from 'express';
import { isGeminiConfigured } from '../services/geminiService.js';

const router = Router();

/**
 * GET /api/health
 * Reports backend readiness and whether a Gemini API key is configured.
 * Never leaks secrets.
 */
router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'truetake-api',
    geminiConfigured: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

export default router;
