/**
 * Lightweight in-memory sliding-window rate limiter for AI endpoints.
 * Protects Gemini API quota from burst abuse without external dependencies.
 */
export function createRateLimiter({ windowMs = 60_000, maxRequests = 30 } = {}) {
  const hits = new Map();

  return function rateLimit(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (hits.get(key) || []).filter((ts) => ts > windowStart);
    if (timestamps.length >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a minute and try again.',
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);

    // Periodically prune stale IPs so memory stays bounded
    if (hits.size > 1000) {
      for (const [ip, list] of hits.entries()) {
        if (list.every((ts) => ts <= windowStart)) hits.delete(ip);
      }
    }

    next();
  };
}
