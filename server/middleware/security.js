import { env } from '../config/env.js';
import { sendError } from '../utils/response.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function securityHeaders(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

function addParsedOrigin(set, rawUrl) {
  if (!rawUrl) {
    return;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      set.add(parsed.origin);
    }
  } catch {
    // Ignore malformed optional origin URLs
  }
}

function getAllowedOrigins(req) {
  const origins = new Set();

  addParsedOrigin(origins, env.clientUrl);
  addParsedOrigin(origins, env.appUrl);

  const forwardedHost = req.get('x-forwarded-host');
  const host = (forwardedHost || req.get('host') || '').split(',')[0].trim();
  const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const proto = rawProto === 'https' ? 'https' : 'http';

  if (host) {
    addParsedOrigin(origins, `${proto}://${host}`);
  }

  return origins;
}

export function verifyCsrfOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');

  let requestOrigin = null;
  if (originHeader) {
    try {
      requestOrigin = new URL(originHeader).origin;
    } catch {
      return sendError(res, 403, 'CSRF_INVALID_ORIGIN', 'Invalid request origin.');
    }
  } else if (refererHeader) {
    try {
      requestOrigin = new URL(refererHeader).origin;
    } catch {
      return sendError(res, 403, 'CSRF_INVALID_REFERER', 'Invalid request referer.');
    }
  }

  // Block cross-site and cross-origin browser fetch mutations (including sibling subdomains).
  const secFetchSite = req.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return sendError(res, 403, 'CSRF_CROSS_SITE_BLOCKED', 'Cross-site state-changing requests are not permitted.');
  }

  if (requestOrigin) {
    const allowedOrigins = getAllowedOrigins(req);
    if (!allowedOrigins.has(requestOrigin)) {
      return sendError(res, 403, 'CSRF_ORIGIN_MISMATCH', 'Request origin is not allowed.');
    }
  } else if (req.headers.cookie) {
    return sendError(res, 403, 'CSRF_MISSING_ORIGIN', 'Missing origin header for cookie-authenticated mutation.');
  }

  return next();
}
