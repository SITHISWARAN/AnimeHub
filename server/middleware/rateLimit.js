import { sendError } from '../utils/response.js';

export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxRequests = 10,
  maxKeys = 500,
  code = 'RATE_LIMITED',
  message = 'Too many attempts. Please wait before trying again.',
  keyGenerator,
} = {}) {
  const buckets = new Map();

  function pruneExpired(now) {
    for (const [key, entry] of buckets.entries()) {
      if (now >= entry.resetAt) {
        buckets.delete(key);
      }
    }
  }

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const rawKey = keyGenerator
      ? keyGenerator(req)
      : `${req.ip || req.socket?.remoteAddress || 'unknown'}:${req.path}`;
    const key = String(rawKey).slice(0, 200);

    let entry = buckets.get(key);
    if (!entry || now >= entry.resetAt) {
      if (buckets.size >= maxKeys) {
        pruneExpired(now);
      }
      while (buckets.size >= maxKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey === undefined) break;
        buckets.delete(oldestKey);
      }

      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return sendError(res, 429, code, message);
    }

    return next();
  };
}
