import { anilistService } from '../services/anilistService.js';
import { sendError, sendSuccess } from '../utils/response.js';

const ALLOWED_TYPES = new Set(['tv', 'movie', 'ova', 'special', 'ona']);
const ALLOWED_STATUSES = new Set(['airing', 'complete', 'upcoming']);
const ALLOWED_ORDER_BY = new Set(['popularity', 'score', 'start_date', 'title', 'favorites']);
const ALLOWED_SORT = new Set(['asc', 'desc']);

const DEFAULT_SORT_FOR_ORDER = {
  popularity: 'asc',
  title: 'asc',
  score: 'desc',
  start_date: 'desc',
  favorites: 'desc',
};

function parsePositiveInt(rawValue, { min, max, fallback, fieldName, errors }) {
  if (rawValue === undefined || rawValue === '') {
    return fallback;
  }

  if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue.trim())) {
    errors.push(`${fieldName} must be an integer between ${min} and ${max}.`);
    return fallback;
  }

  const parsed = Number.parseInt(rawValue.trim(), 10);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    errors.push(`${fieldName} must be an integer between ${min} and ${max}.`);
    return fallback;
  }

  return parsed;
}

function stripControlChars(input) {
  let output = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      output += input[i];
    }
  }
  return output.trim();
}

export function validateDiscoveryQuery(query) {
  const errors = [];

  let q = '';
  if (query.q !== undefined) {
    if (typeof query.q !== 'string') {
      errors.push('q must be a text string.');
    } else {
      const cleaned = stripControlChars(query.q);
      if (cleaned.length > 100) {
        errors.push('q must be 100 characters or fewer.');
      } else {
        q = cleaned;
      }
    }
  }

  const genres = [];
  if (query.genres !== undefined && query.genres !== '') {
    if (typeof query.genres !== 'string') {
      errors.push('genres must be a comma-separated list of genre IDs.');
    } else {
      const parts = query.genres
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);

      if (parts.length > 3) {
        errors.push('At most 3 genres may be selected simultaneously.');
      } else {
        for (const part of parts) {
          if (!/^\d+$/.test(part)) {
            errors.push('genres must contain only positive integer genre IDs.');
            break;
          }
          const id = Number.parseInt(part, 10);
          if (id < 1 || id > 999) {
            errors.push('genres contains an out-of-range genre ID.');
            break;
          }
          if (!genres.includes(id)) {
            genres.push(id);
          }
        }
      }
    }
  }

  let type = '';
  if (query.type !== undefined && query.type !== '') {
    const normalized = String(query.type).trim().toLowerCase();
    if (!ALLOWED_TYPES.has(normalized)) {
      errors.push(`type must be one of: ${Array.from(ALLOWED_TYPES).join(', ')}.`);
    } else {
      type = normalized;
    }
  }

  let status = '';
  if (query.status !== undefined && query.status !== '') {
    const normalized = String(query.status).trim().toLowerCase();
    if (!ALLOWED_STATUSES.has(normalized)) {
      errors.push(`status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}.`);
    } else {
      status = normalized;
    }
  }

  let orderBy = 'popularity';
  if (query.order_by !== undefined && query.order_by !== '') {
    const normalized = String(query.order_by).trim().toLowerCase();
    if (!ALLOWED_ORDER_BY.has(normalized)) {
      errors.push(`order_by must be one of: ${Array.from(ALLOWED_ORDER_BY).join(', ')}.`);
    } else {
      orderBy = normalized;
    }
  }

  let sort = DEFAULT_SORT_FOR_ORDER[orderBy] || 'desc';
  if (query.sort !== undefined && query.sort !== '') {
    const normalized = String(query.sort).trim().toLowerCase();
    if (!ALLOWED_SORT.has(normalized)) {
      errors.push('sort must be either asc or desc.');
    } else {
      sort = normalized;
    }
  }

  const page = parsePositiveInt(query.page, {
    min: 1,
    max: 500,
    fallback: 1,
    fieldName: 'page',
    errors,
  });

  const limit = parsePositiveInt(query.limit, {
    min: 1,
    max: 24,
    fallback: 18,
    fieldName: 'limit',
    errors,
  });

  return {
    valid: errors.length === 0,
    errors,
    params: {
      q,
      genres,
      type,
      status,
      orderBy,
      sort,
      page,
      limit,
    },
  };
}

function resolveAnimeService(req) {
  return req?.app?.locals?.animeService || anilistService;
}

export async function getHomeAnime(req, res, next) {
  try {
    const result = await resolveAnimeService(req).getHomeShowcase();
    res.setHeader(
      'Cache-Control',
      result.data?.partialFailure ? 'no-store' : 'public, max-age=120, stale-while-revalidate=300'
    );
    return sendSuccess(res, result.data, 200, { cached: result.cached });
  } catch (error) {
    return next(error);
  }
}

export async function getAnimeGenres(req, res, next) {
  try {
    const result = await resolveAnimeService(req).getGenres();
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=3600');
    return sendSuccess(res, { genres: result.data }, 200, { cached: result.cached });
  } catch (error) {
    return next(error);
  }
}

export async function discoverAnime(req, res, next) {
  const validation = validateDiscoveryQuery(req.query);
  if (!validation.valid) {
    return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid anime query parameters.', {
      fields: validation.errors,
    });
  }

  try {
    const result = await resolveAnimeService(req).searchAnime(validation.params);
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    return sendSuccess(
      res,
      {
        items: result.data.items,
        pagination: result.data.pagination,
        filters: validation.params,
      },
      200,
      { cached: result.cached }
    );
  } catch (error) {
    return next(error);
  }
}

export async function getAnimeById(req, res, next) {
  const rawId = req.params.id;
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return sendError(res, 400, 'INVALID_ANIME_ID', 'Anime ID must be a positive integer.');
  }

  const animeId = Number.parseInt(rawId, 10);
  if (!Number.isInteger(animeId) || animeId < 1 || animeId > 99999999) {
    return sendError(res, 400, 'INVALID_ANIME_ID', 'Anime ID is out of valid range.');
  }

  try {
    const result = await resolveAnimeService(req).getAnimeDetail(animeId);
    res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');
    return sendSuccess(res, result.data, 200, { cached: result.cached });
  } catch (error) {
    return next(error);
  }
}
