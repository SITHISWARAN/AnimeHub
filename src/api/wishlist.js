import { apiRequest } from './client.js';

export async function fetchWishlist({ signal } = {}) {
  const payload = await apiRequest('/api/wishlist', { signal });
  return payload.data.wishlist;
}

export async function addWishlistItem(productId) {
  const payload = await apiRequest(`/api/wishlist/${encodeURIComponent(productId)}`, {
    method: 'POST',
  });
  return payload.data.wishlist;
}

export async function removeWishlistItem(productId) {
  const payload = await apiRequest(`/api/wishlist/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
  return payload.data.wishlist;
}

export async function mergeGuestWishlist(productIds) {
  const payload = await apiRequest('/api/wishlist/merge', {
    method: 'POST',
    body: { productIds },
  });
  return payload.data.wishlist;
}

export async function moveWishlistItemToCart(productId) {
  const payload = await apiRequest(`/api/wishlist/${encodeURIComponent(productId)}/move-to-cart`, {
    method: 'POST',
  });
  return payload.data;
}
