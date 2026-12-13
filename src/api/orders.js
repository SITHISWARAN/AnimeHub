import { apiRequest } from './client.js';

export async function placeSimulatedOrder({ idempotencyKey, deliveryDetails, expectedItems }) {
  const body = {
    idempotencyKey,
    deliveryDetails,
  };
  if (Array.isArray(expectedItems) && expectedItems.length > 0) {
    body.expectedItems = expectedItems;
  }

  const payload = await apiRequest('/api/orders', {
    method: 'POST',
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    body,
  });
  return payload.data;
}

export async function fetchMyOrders({ signal } = {}) {
  const payload = await apiRequest('/api/orders', { signal });
  return Array.isArray(payload.data?.orders) ? payload.data.orders : [];
}

export async function fetchMyOrderById(orderId, { signal } = {}) {
  const payload = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, { signal });
  return payload.data.order;
}
