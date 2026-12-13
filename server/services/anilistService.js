import { env } from '../config/env.js';

const DEFAULT_TIMEOUT_MS = 4500;
const DEFAULT_MAX_RETRIES = 1;
const DEFAULT_MIN_INTERVAL_MS = 450;
const LOW_REMAINING_INTERVAL_MS = 2200;
const LOW_REMAINING_THRESHOLD = 6;
const DEFAULT_MAX_CACHE_ENTRIES = 140;

const CACHE_TTL = {
  home: 5 * 60 * 1000,
  genres: 60 * 60 * 1000,
  search: 3 * 60 * 1000,
  detail: 10 * 60 * 1000,
};

// SFW catalog policy: exclude explicit adult genres from AniList queries and taxonomy
const EXCLUDED_GENRE_NAMES = new Set(['Hentai', 'Ecchi']);
const EXCLUDED_GENRE_LIST = Array.from(EXCLUDED_GENRE_NAMES);

/**
 * Deterministic bidirectional mapping between AnimeHub's MyAnimeList numeric genre IDs
 * (used across /anime?genres=..., GenreCollageSection, and AnimeDetailPage) and
 * AniList GraphQL genre names. Only SFW AniList genres are mapped.
 */
const SFW_GENRE_ENTRIES = [
  { id: 1, name: 'Action' },
  { id: 2, name: 'Adventure' },
  { id: 4, name: 'Comedy' },
  { id: 7, name: 'Mystery' },
  { id: 8, name: 'Drama' },
  { id: 10, name: 'Fantasy' },
  { id: 14, name: 'Horror' },
  { id: 18, name: 'Mecha' },
  { id: 19, name: 'Music' },
  { id: 22, name: 'Romance' },
  { id: 24, name: 'Sci-Fi' },
  { id: 30, name: 'Sports' },
  { id: 36, name: 'Slice of Life' },
  { id: 37, name: 'Supernatural' },
  { id: 40, name: 'Psychological' },
  { id: 41, name: 'Thriller' },
  { id: 66, name: 'Mahou Shoujo' },
];

export const MAL_ID_TO_ANILIST_GENRE = new Map(
  SFW_GENRE_ENTRIES.map((entry) => [entry.id, entry.name])
);

export const ANILIST_GENRE_TO_MAL_ID = new Map(
  SFW_GENRE_ENTRIES.map((entry) => [entry.name.toLowerCase(), entry.id])
);

const FORMAT_FILTER_MAP = {
  tv: 'TV',
  movie: 'MOVIE',
  ova: 'OVA',
  ona: 'ONA',
  special: 'SPECIAL',
};

const FORMAT_DISPLAY_MAP = {
  TV: 'TV',
  TV_SHORT: 'TV Short',
  MOVIE: 'Movie',
  SPECIAL: 'Special',
  OVA: 'OVA',
  ONA: 'ONA',
  MUSIC: 'Music',
};

const STATUS_FILTER_MAP = {
  airing: 'RELEASING',
  complete: 'FINISHED',
  upcoming: 'NOT_YET_RELEASED',
};

const STATUS_DISPLAY_MAP = {
  RELEASING: 'Currently Airing',
  FINISHED: 'Finished Airing',
  NOT_YET_RELEASED: 'Not Yet Aired',
  CANCELLED: 'Cancelled',
  HIATUS: 'On Hiatus',
};

const SOURCE_DISPLAY_MAP = {
  ORIGINAL: 'Original',
  MANGA: 'Manga',
  LIGHT_NOVEL: 'Light Novel',
  VISUAL_NOVEL: 'Visual Novel',
  VIDEO_GAME: 'Video Game',
  OTHER: 'Other',
  NOVEL: 'Novel',
  DOUJINSHI: 'Doujinshi',
  ANIME: 'Anime',
  WEB_NOVEL: 'Web Novel',
  LIVE_ACTION: 'Live Action',
  GAME: 'Game',
  COMIC: 'Comic',
  MULTIMEDIA_PROJECT: 'Multimedia Project',
  PICTURE_BOOK: 'Picture Book',
};

const RELATION_DISPLAY_MAP = {
  ADAPTATION: 'Adaptation',
  PREQUEL: 'Prequel',
  SEQUEL: 'Sequel',
  PARENT: 'Parent Story',
  SIDE_STORY: 'Side Story',
  CHARACTER: 'Character',
  SUMMARY: 'Summary',
  ALTERNATIVE: 'Alternative Version',
  SPIN_OFF: 'Spin-Off',
  OTHER: 'Other',
  SOURCE: 'Source',
  COMPILATION: 'Compilation',
  CONTAINS: 'Contains',
};

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MEDIA_SUMMARY_FIELDS = `
  id
  idMal
  isAdult
  title {
    english
    romaji
    native
  }
  coverImage {
    extraLarge
    large
    medium
  }
  bannerImage
  description(asHtml: false)
  format
  status
  episodes
  duration
  averageScore
  popularity
  favourites
  season
  seasonYear
  startDate {
    year
    month
    day
  }
  rankings {
    rank
    type
    allTime
  }
  genres
  studios(isMain: true) {
    nodes {
      id
      name
    }
  }
`;

const HOME_SHOWCASE_QUERY = `
  query HomeShowcase($excludedGenres: [String]) {
    airing: Page(page: 1, perPage: 14) {
      media(
        type: ANIME
        isAdult: false
        idMal_not: null
        status: RELEASING
        genre_not_in: $excludedGenres
        sort: [TRENDING_DESC, POPULARITY_DESC]
      ) {
        ${MEDIA_SUMMARY_FIELDS}
      }
    }
    popular: Page(page: 1, perPage: 14) {
      media(
        type: ANIME
        isAdult: false
        idMal_not: null
        genre_not_in: $excludedGenres
        sort: [POPULARITY_DESC]
      ) {
        ${MEDIA_SUMMARY_FIELDS}
      }
    }
  }
`;

const GENRE_COLLECTION_QUERY = `
  query AnimeGenres {
    GenreCollection
  }
`;

const DISCOVER_ANIME_QUERY = `
  query DiscoverAnime(
    $page: Int
    $perPage: Int
    $search: String
    $genreIn: [String]
    $excludedGenres: [String]
    $format: MediaFormat
    $status: MediaStatus
    $sort: [MediaSort]
  ) {
    Page(page: $page, perPage: $perPage) {
      pageInfo {
        total
        perPage
        currentPage
        lastPage
        hasNextPage
      }
      media(
        type: ANIME
        isAdult: false
        idMal_not: null
        search: $search
        genre_in: $genreIn
        genre_not_in: $excludedGenres
        format: $format
        status: $status
        sort: $sort
      ) {
        ${MEDIA_SUMMARY_FIELDS}
      }
    }
  }
`;

const ANIME_DETAIL_QUERY = `
  query AnimeDetail($idMal: Int) {
    Media(idMal: $idMal, type: ANIME, isAdult: false) {
      ${MEDIA_SUMMARY_FIELDS}
      source
      endDate {
        year
        month
        day
      }
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            idMal
            type
            isAdult
            title {
              english
              romaji
            }
          }
        }
      }
      recommendations(page: 1, perPage: 10, sort: [RATING_DESC]) {
        nodes {
          mediaRecommendation {
            ${MEDIA_SUMMARY_FIELDS}
          }
        }
      }
    }
  }
`;

export class AniListServiceError extends Error {
  constructor(
    message,
    { statusCode = 502, code = 'UPSTREAM_ERROR', retryAfterSeconds = null } = {}
  ) {
    super(message);
    this.name = 'AniListServiceError';
    this.statusCode = statusCode;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
    this.expose = true;
  }
}

function sanitizeImageUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    return null;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ');
}

/**
 * Convert AniList descriptions into clean, safe plain text without rendering raw HTML.
 */
function cleanDescription(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const withBreaks = value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');

  const normalized = decodeHtmlEntities(withBreaks)
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return normalized || null;
}

function formatFuzzyDate(date) {
  if (!date || !Number.isInteger(date.year)) {
    return null;
  }
  const month =
    Number.isInteger(date.month) && date.month >= 1 && date.month <= 12
      ? MONTH_NAMES[date.month - 1]
      : null;
  if (month && Number.isInteger(date.day) && date.day >= 1 && date.day <= 31) {
    return `${month} ${date.day}, ${date.year}`;
  }
  if (month) {
    return `${month} ${date.year}`;
  }
  return String(date.year);
}

function buildAiredString(startDate, endDate, status) {
  const start = formatFuzzyDate(startDate);
  const end = formatFuzzyDate(endDate);
  if (start && end && start !== end) {
    return `${start} to ${end}`;
  }
  if (start && status === 'RELEASING') {
    return `${start} to Present`;
  }
  return start || end || null;
}

function extractAllTimeRank(rankings, rankType) {
  if (!Array.isArray(rankings)) {
    return null;
  }
  const match = rankings.find(
    (entry) => entry && entry.allTime === true && entry.type === rankType && Number.isInteger(entry.rank)
  );
  return match ? match.rank : null;
}

function normalizeGenresList(rawGenres) {
  if (!Array.isArray(rawGenres)) {
    return [];
  }

  const normalized = [];
  const seen = new Set();

  for (const name of rawGenres) {
    if (typeof name !== 'string' || EXCLUDED_GENRE_NAMES.has(name)) {
      continue;
    }
    const id = ANILIST_GENRE_TO_MAL_ID.get(name.toLowerCase());
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    normalized.push({ id, name });
  }

  return normalized;
}

export function normalizeAnimeSummary(raw) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    raw.isAdult === true ||
    !Number.isInteger(raw.idMal) ||
    raw.idMal < 1
  ) {
    return null;
  }

  const hasExcludedGenre =
    Array.isArray(raw.genres) && raw.genres.some((genre) => EXCLUDED_GENRE_NAMES.has(genre));
  if (hasExcludedGenre) {
    return null;
  }

  const posterUrl =
    sanitizeImageUrl(raw.coverImage?.extraLarge) ||
    sanitizeImageUrl(raw.coverImage?.large) ||
    sanitizeImageUrl(raw.coverImage?.medium);

  const thumbnailUrl =
    sanitizeImageUrl(raw.coverImage?.large) ||
    sanitizeImageUrl(raw.coverImage?.medium) ||
    posterUrl;

  const bannerUrl = sanitizeImageUrl(raw.bannerImage);

  const englishTitle = typeof raw.title?.english === 'string' ? raw.title.english.trim() : '';
  const romajiTitle = typeof raw.title?.romaji === 'string' ? raw.title.romaji.trim() : '';
  const nativeTitle = typeof raw.title?.native === 'string' ? raw.title.native.trim() : '';

  const studios = Array.isArray(raw.studios?.nodes)
    ? raw.studios.nodes
        .filter((s) => s && typeof s.name === 'string' && s.name.trim())
        .map((s) => ({ id: Number.isInteger(s.id) ? s.id : null, name: s.name.trim() }))
    : [];

  const score =
    typeof raw.averageScore === 'number' && Number.isFinite(raw.averageScore)
      ? Number((raw.averageScore / 10).toFixed(2))
      : null;

  const year = Number.isInteger(raw.seasonYear)
    ? raw.seasonYear
    : Number.isInteger(raw.startDate?.year)
      ? raw.startDate.year
      : null;

  return {
    id: raw.idMal,
    anilistId: Number.isInteger(raw.id) ? raw.id : null,
    title: englishTitle || romajiTitle || 'Untitled Anime',
    canonicalTitle: romajiTitle || englishTitle || 'Untitled Anime',
    japaneseTitle: nativeTitle || null,
    posterUrl,
    thumbnailUrl,
    bannerUrl,
    synopsis: cleanDescription(raw.description),
    type: FORMAT_DISPLAY_MAP[raw.format] || raw.format || null,
    status: STATUS_DISPLAY_MAP[raw.status] || raw.status || null,
    episodes: Number.isInteger(raw.episodes) ? raw.episodes : null,
    score,
    scoredBy: null,
    rank: extractAllTimeRank(raw.rankings, 'RATED'),
    popularity: extractAllTimeRank(raw.rankings, 'POPULAR'),
    members: Number.isInteger(raw.popularity) ? raw.popularity : null,
    year,
    season: typeof raw.season === 'string' ? raw.season.toLowerCase() : null,
    rating: null,
    genres: normalizeGenresList(raw.genres),
    studios,
  };
}

export function normalizeAnimeDetail(raw) {
  const base = normalizeAnimeSummary(raw);
  if (!base) {
    return null;
  }

  const relations = [];
  const seenRelationIds = new Set();

  if (Array.isArray(raw.relations?.edges)) {
    for (const edge of raw.relations.edges) {
      const node = edge?.node;
      if (
        !node ||
        node.type !== 'ANIME' ||
        node.isAdult === true ||
        !Number.isInteger(node.idMal) ||
        node.idMal < 1 ||
        node.idMal === base.id ||
        seenRelationIds.has(node.idMal)
      ) {
        continue;
      }

      seenRelationIds.add(node.idMal);
      const name =
        (typeof node.title?.english === 'string' && node.title.english.trim()) ||
        (typeof node.title?.romaji === 'string' && node.title.romaji.trim()) ||
        'Related Anime';

      relations.push({
        id: node.idMal,
        name,
        relation: RELATION_DISPLAY_MAP[edge.relationType] || 'Related',
      });
    }
  }

  return {
    ...base,
    duration: Number.isInteger(raw.duration) ? `${raw.duration} min per ep` : null,
    source: SOURCE_DISPLAY_MAP[raw.source] || null,
    airedString: buildAiredString(raw.startDate, raw.endDate, raw.status),
    broadcast: null,
    background: null,
    themes: [],
    demographics: [],
    relations: relations.slice(0, 12),
  };
}

function mapSortToAniList(orderBy, sort) {
  if (orderBy === 'popularity') {
    // AnimeHub uses popularity:asc to represent Rank #1 first (most popular)
    return sort === 'desc' ? ['POPULARITY'] : ['POPULARITY_DESC'];
  }
  if (orderBy === 'score') {
    return sort === 'asc' ? ['SCORE', 'POPULARITY_DESC'] : ['SCORE_DESC', 'POPULARITY_DESC'];
  }
  if (orderBy === 'start_date') {
    return sort === 'asc'
      ? ['START_DATE', 'POPULARITY_DESC']
      : ['START_DATE_DESC', 'POPULARITY_DESC'];
  }
  if (orderBy === 'favorites') {
    return sort === 'asc'
      ? ['FAVOURITES', 'POPULARITY_DESC']
      : ['FAVOURITES_DESC', 'POPULARITY_DESC'];
  }
  if (orderBy === 'title') {
    return sort === 'desc'
      ? ['TITLE_ENGLISH_DESC', 'TITLE_ROMAJI_DESC']
      : ['TITLE_ENGLISH', 'TITLE_ROMAJI'];
  }
  return ['POPULARITY_DESC'];
}

function mapGenreIdsToAniListNames(genreIds) {
  if (!Array.isArray(genreIds) || genreIds.length === 0) {
    return [];
  }

  const names = [];
  const unsupported = [];

  for (const id of genreIds) {
    const mapped = MAL_ID_TO_ANILIST_GENRE.get(id);
    if (!mapped) {
      unsupported.push(id);
    } else if (!names.includes(mapped)) {
      names.push(mapped);
    }
  }

  if (unsupported.length > 0) {
    throw new AniListServiceError(
      `Unsupported genre filter ID(s): ${unsupported.join(', ')}. Please choose genres from the available AniList genre list.`,
      {
        statusCode: 400,
        code: 'UNSUPPORTED_GENRE',
      }
    );
  }

  return names;
}

function normalizePagination(rawPageInfo, requestedPage, requestedLimit, filteredCount, rawCount) {
  const currentPage = Number.isInteger(rawPageInfo?.currentPage)
    ? rawPageInfo.currentPage
    : requestedPage;
  const hasNextPage = Boolean(rawPageInfo?.hasNextPage);
  const rawLastPage = Number.isInteger(rawPageInfo?.lastPage) ? rawPageInfo.lastPage : currentPage;
  const totalPages = Math.max(1, hasNextPage ? Math.max(rawLastPage, currentPage + 1) : currentPage);

  let totalItems = Number.isInteger(rawPageInfo?.total) ? rawPageInfo.total : null;
  const excludedCount = Math.max(0, rawCount - filteredCount);

  if (!hasNextPage && currentPage === 1) {
    totalItems = filteredCount;
  } else if (totalItems !== null && excludedCount > 0) {
    totalItems = Math.max(filteredCount, totalItems - excludedCount);
  }

  return {
    page: currentPage,
    limit: requestedLimit,
    totalPages,
    hasNextPage,
    totalItems,
  };
}

function deduplicateById(items) {
  const seen = new Set();
  const result = [];
  for (const item of items) {
    if (item && !seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createAniListService(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const apiUrl = options.apiUrl || env.anilistApiUrl;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const baseMinIntervalMs = options.minIntervalMs ?? DEFAULT_MIN_INTERVAL_MS;
  const maxCacheEntries = options.maxCacheEntries ?? DEFAULT_MAX_CACHE_ENTRIES;

  const cache = new Map();
  const inFlight = new Map();

  let rateQueue = Promise.resolve();
  let lastRequestTimestamp = 0;
  let dynamicMinIntervalMs = baseMinIntervalMs;
  let retryBlockedUntil = 0;

  function updatePacingFromHeaders(headers) {
    if (!headers?.get) {
      return;
    }

    const remainingRaw = headers.get('x-ratelimit-remaining');
    const remaining = remainingRaw !== null ? Number.parseInt(remainingRaw, 10) : NaN;
    if (Number.isFinite(remaining)) {
      dynamicMinIntervalMs =
        remaining <= LOW_REMAINING_THRESHOLD
          ? Math.max(baseMinIntervalMs, LOW_REMAINING_INTERVAL_MS)
          : baseMinIntervalMs;
    }

    const retryAfterRaw = headers.get('retry-after');
    const retryAfterSec = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : NaN;
    if (Number.isFinite(retryAfterSec) && retryAfterSec > 0) {
      retryBlockedUntil = Math.max(retryBlockedUntil, Date.now() + Math.min(retryAfterSec, 60) * 1000);
    }
  }

  function scheduleUpstreamSlot() {
    const slotPromise = rateQueue.then(async () => {
      const now = Date.now();
      const pacingWait = Math.max(0, lastRequestTimestamp + dynamicMinIntervalMs - now);
      const retryWait = Math.max(0, retryBlockedUntil - now);
      const waitMs = Math.min(Math.max(pacingWait, retryWait), 4000);
      if (waitMs > 0) {
        await delay(waitMs);
      }
      lastRequestTimestamp = Date.now();
    });

    rateQueue = slotPromise.catch(() => {});
    return slotPromise;
  }

  function getCached(key) {
    const entry = cache.get(key);
    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      cache.delete(key);
      return null;
    }

    // Refresh LRU order
    cache.delete(key);
    cache.set(key, entry);
    return entry.value;
  }

  function setCached(key, value, ttlMs) {
    const now = Date.now();

    if (cache.size >= maxCacheEntries) {
      for (const [entryKey, entry] of cache.entries()) {
        if (now > entry.expiresAt) {
          cache.delete(entryKey);
        }
      }
    }

    while (cache.size >= maxCacheEntries) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      cache.delete(oldestKey);
    }

    cache.set(key, {
      value,
      expiresAt: now + ttlMs,
    });
  }

  async function executeGraphQL(query, variables = {}, requestOptions = {}) {
    const reqTimeoutMs = requestOptions.timeoutMs ?? timeoutMs;
    const reqMaxRetries = requestOptions.maxRetries ?? maxRetries;
    const allowNotFound = Boolean(requestOptions.allowNotFound);

    let attempt = 0;
    while (attempt <= reqMaxRetries) {
      await scheduleUpstreamSlot();

      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), reqTimeoutMs);

      try {
        const response = await fetchImpl(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'User-Agent': 'AnimeHub-Portfolio/1.0',
          },
          body: JSON.stringify({ query, variables }),
          signal: controller.signal,
        });

        clearTimeout(timeoutHandle);
        updatePacingFromHeaders(response.headers);

        if (response.status === 429) {
          const retryAfterRaw = response.headers?.get?.('retry-after');
          const retryAfterSec = retryAfterRaw ? Number.parseInt(retryAfterRaw, 10) : NaN;
          if (attempt < reqMaxRetries) {
            const backoffMs = Number.isFinite(retryAfterSec)
              ? Math.min(2500, Math.max(500, retryAfterSec * 1000))
              : 1000 * (attempt + 1);
            attempt += 1;
            await delay(backoffMs);
            continue;
          }

          throw new AniListServiceError(
            'Upstream AniList catalog is temporarily rate-limited. Please try again shortly.',
            {
              statusCode: 429,
              code: 'UPSTREAM_RATE_LIMITED',
              retryAfterSeconds: Number.isFinite(retryAfterSec) ? retryAfterSec : 15,
            }
          );
        }

        if (response.status >= 500) {
          if (attempt < reqMaxRetries) {
            attempt += 1;
            await delay(400 * attempt);
            continue;
          }

          throw new AniListServiceError(
            'Upstream AniList catalog is temporarily unavailable. Please try again shortly.',
            {
              statusCode: 502,
              code: 'UPSTREAM_UNAVAILABLE',
            }
          );
        }

        let payload;
        try {
          payload = await response.json();
        } catch {
          throw new AniListServiceError(
            'Upstream AniList catalog returned an unreadable response. Please try again shortly.',
            {
              statusCode: 502,
              code: 'UPSTREAM_INVALID_PAYLOAD',
            }
          );
        }

        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
          throw new AniListServiceError(
            'Upstream AniList catalog returned an unexpected payload format. Please try again shortly.',
            {
              statusCode: 502,
              code: 'UPSTREAM_INVALID_PAYLOAD',
            }
          );
        }

        // Handle GraphQL errors even when AniList responds with HTTP 200 or 404
        if (Array.isArray(payload.errors) && payload.errors.length > 0) {
          const hasNotFound = payload.errors.some(
            (err) => err?.status === 404 || /not found/i.test(err?.message || '')
          );

          if (hasNotFound && allowNotFound) {
            throw new AniListServiceError('Requested anime record was not found.', {
              statusCode: 404,
              code: 'ANIME_NOT_FOUND',
            });
          }

          const hasRateLimit = payload.errors.some(
            (err) => err?.status === 429 || /too many requests|rate limit/i.test(err?.message || '')
          );
          if (hasRateLimit) {
            throw new AniListServiceError(
              'Upstream AniList catalog is temporarily rate-limited. Please try again shortly.',
              {
                statusCode: 429,
                code: 'UPSTREAM_RATE_LIMITED',
                retryAfterSeconds: 15,
              }
            );
          }

          if (response.status === 404 && allowNotFound) {
            throw new AniListServiceError('Requested anime record was not found.', {
              statusCode: 404,
              code: 'ANIME_NOT_FOUND',
            });
          }

          // If partial data was returned with non-fatal errors and no usable data, reject safely
          if (!payload.data || typeof payload.data !== 'object') {
            throw new AniListServiceError(
              'Upstream AniList catalog returned a GraphQL error. Please try again shortly.',
              {
                statusCode: 502,
                code: 'UPSTREAM_GRAPHQL_ERROR',
              }
            );
          }
        }

        if (!response.ok) {
          if (response.status === 404 && allowNotFound) {
            throw new AniListServiceError('Requested anime record was not found.', {
              statusCode: 404,
              code: 'ANIME_NOT_FOUND',
            });
          }

          throw new AniListServiceError(
            `Upstream AniList catalog rejected the request (${response.status}).`,
            {
              statusCode: 502,
              code: 'UPSTREAM_BAD_RESPONSE',
            }
          );
        }

        if (!payload.data || typeof payload.data !== 'object') {
          throw new AniListServiceError(
            'Upstream AniList catalog returned an empty response payload. Please try again shortly.',
            {
              statusCode: 502,
              code: 'UPSTREAM_INVALID_PAYLOAD',
            }
          );
        }

        return payload.data;
      } catch (error) {
        clearTimeout(timeoutHandle);

        if (error instanceof AniListServiceError) {
          throw error;
        }

        const isAbort = error?.name === 'AbortError' || error?.name === 'TimeoutError';

        if (attempt < reqMaxRetries) {
          attempt += 1;
          await delay(400 * attempt);
          continue;
        }

        if (isAbort) {
          throw new AniListServiceError('Upstream AniList catalog timed out. Please try again.', {
            statusCode: 504,
            code: 'UPSTREAM_TIMEOUT',
          });
        }

        throw new AniListServiceError('Unable to reach the upstream AniList catalog right now.', {
          statusCode: 502,
          code: 'UPSTREAM_NETWORK_ERROR',
        });
      }
    }

    throw new AniListServiceError('Upstream AniList request failed.', {
      statusCode: 502,
      code: 'UPSTREAM_ERROR',
    });
  }

  async function cachedCall(cacheKey, ttlMs, loader) {
    const cached = getCached(cacheKey);
    if (cached !== null) {
      return { data: cached, cached: true };
    }

    if (inFlight.has(cacheKey)) {
      const shared = await inFlight.get(cacheKey);
      return { data: shared, cached: false, coalesced: true };
    }

    const pending = loader()
      .then((result) => {
        setCached(cacheKey, result, ttlMs);
        return result;
      })
      .finally(() => {
        inFlight.delete(cacheKey);
      });

    inFlight.set(cacheKey, pending);
    const data = await pending;
    return { data, cached: false };
  }

  async function getHomeShowcase() {
    const cacheKey = 'home:showcase';
    const cached = getCached(cacheKey);
    if (cached !== null) {
      return { data: cached, cached: true };
    }

    if (inFlight.has(cacheKey)) {
      const shared = await inFlight.get(cacheKey);
      return { data: shared, cached: false, coalesced: true };
    }

    const pending = (async () => {
      const data = await executeGraphQL(HOME_SHOWCASE_QUERY, {
        excludedGenres: EXCLUDED_GENRE_LIST,
      });

      const airingRaw = Array.isArray(data.airing?.media) ? data.airing.media : null;
      const popularRaw = Array.isArray(data.popular?.media) ? data.popular.media : null;

      if (!airingRaw && !popularRaw) {
        throw new AniListServiceError(
          'Upstream AniList catalog returned an invalid showcase payload. Please try again shortly.',
          {
            statusCode: 502,
            code: 'UPSTREAM_INVALID_PAYLOAD',
          }
        );
      }

      const airing = airingRaw
        ? deduplicateById(airingRaw.map(normalizeAnimeSummary)).filter(Boolean)
        : [];
      const popular = popularRaw
        ? deduplicateById(popularRaw.map(normalizeAnimeSummary)).filter(Boolean)
        : [];

      if (airing.length === 0 && popular.length === 0) {
        throw new AniListServiceError(
          'Upstream AniList catalog returned no displayable titles. Please try again shortly.',
          {
            statusCode: 502,
            code: 'UPSTREAM_EMPTY_CATALOG',
          }
        );
      }

      const spotlightPool = deduplicateById([...airing, ...popular]).filter(
        (item) => item.posterUrl && item.synopsis
      );

      const featured = (
        spotlightPool.length > 0 ? spotlightPool : deduplicateById([...airing, ...popular])
      ).slice(0, 4);

      const partialFailure = !(airingRaw && popularRaw);

      const showcase = {
        featured,
        airing: airing.slice(0, 8),
        popular: popular.slice(0, 8),
        partialFailure,
      };

      if (!partialFailure) {
        setCached(cacheKey, showcase, CACHE_TTL.home);
      }

      return showcase;
    })().finally(() => {
      inFlight.delete(cacheKey);
    });

    inFlight.set(cacheKey, pending);
    const data = await pending;
    return { data, cached: false };
  }

  async function getGenres() {
    return cachedCall('genres:list', CACHE_TTL.genres, async () => {
      const data = await executeGraphQL(GENRE_COLLECTION_QUERY);
      if (!Array.isArray(data.GenreCollection)) {
        throw new AniListServiceError('Upstream AniList catalog returned an invalid genre list.', {
          statusCode: 502,
          code: 'UPSTREAM_INVALID_PAYLOAD',
        });
      }

      const unique = [];
      const seen = new Set();

      for (const name of data.GenreCollection) {
        if (typeof name !== 'string' || EXCLUDED_GENRE_NAMES.has(name)) {
          continue;
        }
        const id = ANILIST_GENRE_TO_MAL_ID.get(name.toLowerCase());
        if (!id || seen.has(id)) {
          continue;
        }
        seen.add(id);
        unique.push({
          id,
          name,
          count: null,
        });
      }

      unique.sort((a, b) => a.name.localeCompare(b.name));
      return unique;
    });
  }

  async function searchAnime(params) {
    const genreNames = mapGenreIdsToAniListNames(params.genres);

    const variables = {
      page: params.page,
      perPage: params.limit,
      excludedGenres: EXCLUDED_GENRE_LIST,
      sort: mapSortToAniList(params.orderBy, params.sort),
    };

    if (params.q) {
      variables.search = params.q;
    }
    if (genreNames.length > 0) {
      variables.genreIn = genreNames;
    }
    if (params.type && FORMAT_FILTER_MAP[params.type]) {
      variables.format = FORMAT_FILTER_MAP[params.type];
    }
    if (params.status && STATUS_FILTER_MAP[params.status]) {
      variables.status = STATUS_FILTER_MAP[params.status];
    }

    const cacheKey = `search:${JSON.stringify(variables)}`;

    return cachedCall(cacheKey, CACHE_TTL.search, async () => {
      const data = await executeGraphQL(DISCOVER_ANIME_QUERY, variables);
      const pageData = data.Page;
      if (!pageData || !Array.isArray(pageData.media)) {
        throw new AniListServiceError(
          'Upstream AniList catalog returned an invalid search payload.',
          {
            statusCode: 502,
            code: 'UPSTREAM_INVALID_PAYLOAD',
          }
        );
      }

      const rawCount = pageData.media.length;
      const items = deduplicateById(pageData.media.map(normalizeAnimeSummary)).filter(Boolean);

      return {
        items,
        pagination: normalizePagination(
          pageData.pageInfo,
          params.page,
          params.limit,
          items.length,
          rawCount
        ),
      };
    });
  }

  async function getAnimeDetail(malId) {
    const cacheKey = `detail:${malId}`;

    return cachedCall(cacheKey, CACHE_TTL.detail, async () => {
      const data = await executeGraphQL(
        ANIME_DETAIL_QUERY,
        { idMal: malId },
        { allowNotFound: true }
      );

      if (!data.Media || typeof data.Media !== 'object') {
        throw new AniListServiceError('Requested anime record was not found.', {
          statusCode: 404,
          code: 'ANIME_NOT_FOUND',
        });
      }

      const anime = normalizeAnimeDetail(data.Media);
      if (!anime) {
        throw new AniListServiceError('Requested anime record was not found.', {
          statusCode: 404,
          code: 'ANIME_NOT_FOUND',
        });
      }

      const rawRecommendations = Array.isArray(data.Media.recommendations?.nodes)
        ? data.Media.recommendations.nodes
            .map((node) => node?.mediaRecommendation)
            .filter(Boolean)
        : [];

      const recommendations = deduplicateById(rawRecommendations.map(normalizeAnimeSummary))
        .filter((item) => item && item.id !== anime.id)
        .slice(0, 8);

      return {
        anime,
        recommendations,
        recommendationContext: {
          genres: anime.genres.slice(0, 2),
          unavailable: false,
        },
      };
    });
  }

  return {
    getHomeShowcase,
    getGenres,
    searchAnime,
    getAnimeDetail,
    clearCache() {
      cache.clear();
      inFlight.clear();
    },
    getCacheStats() {
      return {
        entries: cache.size,
        maxEntries: maxCacheEntries,
        inFlight: inFlight.size,
      };
    },
  };
}

export const anilistService = createAniListService();
