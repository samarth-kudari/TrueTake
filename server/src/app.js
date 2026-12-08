import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import healthRouter from './routes/health.js';
import aiRouter from './routes/ai.js';
import { createRateLimiter } from './middleware/rateLimit.js';

/**
 * Creates and configures the Express application instance without binding a port,
 * enabling clean serverless export on Vercel and isolated HTTP integration tests.
 * @returns {import('express').Express}
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');

  // Security headers for API responses (strict framing, MIME, referrer & permission isolation)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
    next();
  });

  const allowedOrigins = new Set(
    [
      env.clientOrigin,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
      process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : '',
    ].filter(Boolean)
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      methods: ['GET', 'POST'],
    })
  );
  app.use(express.json({ limit: '8mb' }));

  app.use('/api/health', healthRouter);
  app.use('/api/ai', createRateLimiter({ windowMs: 60_000, maxRequests: 30 }), aiRouter);

  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Payload too large. Max 8 MB allowed.' });
    }
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ error: 'Malformed JSON payload.' });
    }
    if (err?.message === 'Origin not allowed by CORS') {
      return res.status(403).json({ error: 'Forbidden origin.' });
    }
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
