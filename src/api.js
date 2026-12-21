const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

async function request(path, options) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  let result = null;
  if (response.status !== 204) {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('json')) {
      throw new Error(
        `The API returned a non-JSON response (HTTP ${response.status}). Check that VITE_API_URL points to the deployed backend.`
      );
    }
    result = await response.json();
  }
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
