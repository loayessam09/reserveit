import { apiRequest } from './client';

export function register(data) {
  return apiRequest('/auth/register', { method: 'POST', body: data });
}

export function login(data) {
  return apiRequest('/auth/login', { method: 'POST', body: data });
}

export function getMe() {
  return apiRequest('/auth/me');
}

export function updateMe(data) {
  return apiRequest('/auth/me', { method: 'PATCH', body: data });
}

export function logout() {
  return apiRequest('/auth/logout', { method: 'POST' });
}
