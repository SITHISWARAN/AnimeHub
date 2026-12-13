import { apiRequest } from './client.js';

export async function fetchAnimeReviews(malId, { signal } = {}) {
  const payload = await apiRequest(`/api/reviews/anime/${encodeURIComponent(malId)}`, { signal });
  return payload.data;
}

export async function createAnimeReview(malId, { rating, title, comment }) {
  const payload = await apiRequest(`/api/reviews/anime/${encodeURIComponent(malId)}`, {
    method: 'POST',
    body: { rating, title, comment },
  });
  return payload.data.review;
}

export async function updateAnimeReview(reviewId, { rating, title, comment }) {
  const payload = await apiRequest(`/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'PATCH',
    body: { rating, title, comment },
  });
  return payload.data.review;
}

export async function deleteAnimeReview(reviewId) {
  const payload = await apiRequest(`/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
  });
  return payload.data;
}
