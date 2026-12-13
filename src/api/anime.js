import { ApiError, apiRequest } from './client.js';

function assertObjectData(response, fallbackMessage) {
  const data = response?.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError(fallbackMessage, {
      status: 502,
      code: 'INVALID_API_RESPONSE',
    });
  }
  return data;
}

export async function fetchHomeAnime({ signal } = {}) {
  const response = await apiRequest('/api/anime/home', { signal });
  const data = assertObjectData(
    response,
    'Live anime showcase data could not be loaded right now. Please try again.'
  );

  return {
    featured: Array.isArray(data.featured) ? data.featured : [],
    airing: Array.isArray(data.airing) ? data.airing : [],
    popular: Array.isArray(data.popular) ? data.popular : [],
    partialFailure: Boolean(data.partialFailure),
  };
}

export async function fetchAnimeGenres({ signal } = {}) {
  const response = await apiRequest('/api/anime/genres', { signal });
  const data = assertObjectData(
    response,
    'Anime genre filters are temporarily unavailable.'
  );
  return Array.isArray(data.genres) ? data.genres : [];
}

export async function fetchAnimeDiscovery(params = {}, { signal } = {}) {
  const searchParams = new URLSearchParams();

  if (params.q && params.q.trim()) {
    searchParams.set('q', params.q.trim());
  }
  if (Array.isArray(params.genres) && params.genres.length > 0) {
    searchParams.set('genres', params.genres.join(','));
  }
  if (params.type) {
    searchParams.set('type', params.type);
  }
  if (params.status) {
    searchParams.set('status', params.status);
  }
  if (params.orderBy) {
    searchParams.set('order_by', params.orderBy);
  }
  if (params.sort) {
    searchParams.set('sort', params.sort);
  }
  if (params.page && params.page > 1) {
    searchParams.set('page', String(params.page));
  }
  if (params.limit) {
    searchParams.set('limit', String(params.limit));
  }

  const queryString = searchParams.toString();
  const path = queryString ? `/api/anime?${queryString}` : '/api/anime';
  const response = await apiRequest(path, { signal });
  const data = assertObjectData(
    response,
    'Anime directory results could not be loaded right now.'
  );

  return {
    items: Array.isArray(data.items) ? data.items : [],
    pagination:
      data.pagination && typeof data.pagination === 'object'
        ? data.pagination
        : { page: 1, limit: 18, totalPages: 1, hasNextPage: false, totalItems: 0 },
    filters: data.filters || {},
  };
}

export async function fetchAnimeDetail(id, { signal } = {}) {
  const response = await apiRequest(`/api/anime/${encodeURIComponent(id)}`, { signal });
  const data = assertObjectData(
    response,
    'Anime details could not be loaded right now.'
  );

  if (!data.anime || typeof data.anime !== 'object') {
    throw new ApiError('Requested anime details were incomplete. Please try again.', {
      status: 502,
      code: 'INVALID_API_RESPONSE',
    });
  }

  return {
    anime: data.anime,
    recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    recommendationContext: data.recommendationContext || { genres: [], unavailable: false },
  };
}
