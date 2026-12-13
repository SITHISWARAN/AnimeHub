import { apiRequest } from './client.js';

export async function fetchAdminSummary({ signal } = {}) {
  const payload = await apiRequest('/api/admin/summary', { signal });
  return payload.data.summary;
}

export async function fetchAdminProducts(params = {}, { signal } = {}) {
  const search = new URLSearchParams();
  if (params.status && params.status !== 'all') {
    search.set('status', params.status);
  }
  if (params.category) {
    search.set('category', params.category);
  }
  const qs = search.toString();
  const payload = await apiRequest(`/api/admin/products${qs ? `?${qs}` : ''}`, { signal });
  return payload.data;
}

export async function createAdminProduct(productInput) {
  const payload = await apiRequest('/api/admin/products', {
    method: 'POST',
    body: productInput,
  });
  return payload.data.product;
}

export async function updateAdminProduct(productId, updates) {
  const payload = await apiRequest(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: updates,
  });
  return payload.data.product;
}

export async function deleteOrDeactivateAdminProduct(productId, { mode } = {}) {
  const qs = mode ? `?mode=${encodeURIComponent(mode)}` : '';
  const payload = await apiRequest(
    `/api/admin/products/${encodeURIComponent(productId)}${qs}`,
    {
      method: 'DELETE',
    }
  );
  return payload.data;
}

export async function fetchAdminOrders(params = {}, { signal } = {}) {
  const search = new URLSearchParams();
  if (params.status) {
    search.set('status', params.status);
  }
  const qs = search.toString();
  const payload = await apiRequest(`/api/admin/orders${qs ? `?${qs}` : ''}`, { signal });
  return payload.data;
}

export async function updateAdminOrderStatus(orderId, status) {
  const payload = await apiRequest(
    `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: 'PATCH',
      body: { status },
    }
  );
  return payload.data.order;
}
