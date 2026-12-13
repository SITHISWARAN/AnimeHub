import { apiRequest } from './client.js';

export async function fetchCart({ signal } = {}) {
  const payload = await apiRequest('/api/cart', { signal });
  return payload.data.cart;
}

export async function addCartItem(productId, quantity = 1) {
  const payload = await apiRequest('/api/cart/items', {
    method: 'POST',
    body: { productId, quantity },
  });
  return payload.data.cart;
}

export async function updateCartItem(productId, quantity) {
  const payload = await apiRequest(`/api/cart/items/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: { quantity },
  });
  return payload.data.cart;
}

export async function removeCartItem(productId) {
  const payload = await apiRequest(`/api/cart/items/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
  return payload.data.cart;
}

export async function mergeGuestCart(items) {
  const payload = await apiRequest('/api/cart/merge', {
    method: 'POST',
    body: { items },
  });
  return payload.data.cart;
}
