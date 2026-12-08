import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import healthRouter from './routes/health.js';
import aiRouter from './routes/ai.js';
import { createRateLimiter } from './middleware/rateLimit.js';

const app = express();

// Disable Express signature header
app.disable('x-powered-by');

// Baseline HTTP security headers (and explicitly disable geolocation/mic/camera)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
  next();
});

app.use(
  cors({
    origin: env.clientOrigin,
    methods: ['GET', 'POST'],
  })
);
app.use(express.json({ limit: '8mb' }));

app.use('/api/health', healthRouter);
app.use('/api/ai', createRateLimiter({ windowMs: 60_000, maxRequests: 30 }), aiRouter);

// Safe global error handler (never leaks stack traces to clients)
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Payload too large. Max 8 MB allowed.' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON payload.' });
  }
  return res.status(500).json({ error: 'Internal server error.' });
});

app.listen(env.port, () => {
  console.log(`TrueTake API running on http://localhost:${env.port}`);
});
