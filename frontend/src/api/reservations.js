import { apiRequest, toQuery } from './client';

export function createReservation(data) {
  return apiRequest('/reservations', { method: 'POST', body: data });
}

export function getMyReservations(filters) {
  return apiRequest('/reservations/my' + toQuery(filters));
}

export function getReservation(id) {
  return apiRequest(`/reservations/${id}`);
}

export function updateReservation(id, data) {
  return apiRequest(`/reservations/${id}`, { method: 'PATCH', body: data });
}

export function cancelReservation(id) {
  return apiRequest(`/reservations/${id}/cancel`, { method: 'PATCH' });
}

export function getAllReservations(filters) {
  return apiRequest('/reservations' + toQuery(filters));
}

export function setReservationStatus(id, status) {
  return apiRequest(`/reservations/${id}/status`, { method: 'PATCH', body: { status } });
}

export function deleteReservation(id) {
  return apiRequest(`/reservations/${id}`, { method: 'DELETE' });
}
