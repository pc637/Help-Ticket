async function request(path, options) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error(result?.error || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return result;
}

export const api = {
  authSetupStatus: () => request('/api/auth/setup-status'),
  me: () => request('/api/auth/me'),
  bootstrap: (account) => request('/api/auth/bootstrap', { method: 'POST', body: JSON.stringify(account) }),
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  dashboard: (filters = {}) => request(`/api/dashboard?${new URLSearchParams(filters)}`),
  tickets: (filters = {}) => request(`/api/tickets?${new URLSearchParams(filters)}`),
  lookups: () => request('/api/lookups'),
  users: () => request('/api/users'),
  notifications: () => request('/api/notifications'),
  readNotification: (id) => request(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  createUser: (user) => request('/api/users', { method: 'POST', body: JSON.stringify(user) }),
  setUserRole: (id, role) => request(`/api/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
  setUserActive: (id, active) => request(`/api/users/${id}/active`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  createTicket: (ticket) => request('/api/tickets', { method: 'POST', body: JSON.stringify(ticket) }),
  updateStatus: (id, status, actualDate, reason) => request(`/api/tickets/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, actual_date: actualDate, reason })
  })
};
