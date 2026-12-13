import { apiRequest } from './client.js';

export async function fetchCurrentUser({ signal } = {}) {
  const response = await apiRequest('/api/auth/me', { signal });
  return response.data;
}

export async function registerUser({ name, email, password }) {
  const response = await apiRequest('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
  return response.data.user;
}

export async function loginUser({ email, password }) {
  const response = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  return response.data.user;
}

export async function logoutUser() {
  await apiRequest('/api/auth/logout', { method: 'POST' });
}
