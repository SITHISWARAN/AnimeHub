import { apiRequest } from './client.js';

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchProducts(params = {}, { signal } = {}) {
  const payload = await apiRequest(`/api/products${buildQuery(params)}`, { signal });
  return payload.data;
}

export async function fetchProductBySlug(slug, { signal } = {}) {
  const payload = await apiRequest(`/api/products/${encodeURIComponent(slug)}`, { signal });
  return payload.data;
}

export async function lookupProductsByIds(productIds, { signal } = {}) {
  const payload = await apiRequest('/api/products/lookup', {
    method: 'POST',
    body: { productIds },
    signal,
  });
  return payload.data;
}
