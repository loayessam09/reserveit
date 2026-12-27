import { apiRequest, toQuery } from './client';

export function getConfig() {
  return apiRequest('/config');
}

export function getTables(filters) {
  return apiRequest('/tables' + toQuery(filters));
}

export function getAvailableTables(params) {
  return apiRequest('/tables/available' + toQuery(params));
}

export function getSlots(params) {
  return apiRequest('/tables/slots' + toQuery(params));
}

export function getTable(id) {
  return apiRequest(`/tables/${id}`);
}

export function createTable(data) {
  return apiRequest('/tables', { method: 'POST', body: data });
}

export function updateTable(id, data) {
  return apiRequest(`/tables/${id}`, { method: 'PATCH', body: data });
}

export function deleteTable(id) {
  return apiRequest(`/tables/${id}`, { method: 'DELETE' });
}
