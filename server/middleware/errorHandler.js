import { sendError } from '../utils/response.js';

export function notFoundHandler(req, res) {
  return sendError(
    res,
    404,
    'ROUTE_NOT_FOUND',
    `API endpoint ${req.method} ${req.originalUrl} does not exist.`
  );
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');
  const message =
    statusCode >= 500 && !err.expose && statusCode !== 503
      ? 'An unexpected server error occurred.'
      : err.message || 'Request failed.';

  if (Number.isInteger(err.retryAfterSeconds) && err.retryAfterSeconds > 0) {
    res.setHeader('Retry-After', String(err.retryAfterSeconds));
  }

  if (statusCode >= 500) {
    console.error(`[AnimeHub API] ${code}:`, err.message);
  }

  return sendError(res, statusCode, code, message);
}
