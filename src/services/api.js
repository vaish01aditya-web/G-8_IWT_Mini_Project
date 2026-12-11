const API_BASE = import.meta.env.VITE_API_URL || '';
const STAFF_TOKEN_KEY = 'central_perk_staff_token';

export function getStaffToken() {
  return localStorage.getItem(STAFF_TOKEN_KEY) || '';
}

export function setStaffToken(token) {
  if (token) {
    localStorage.setItem(STAFF_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(STAFF_TOKEN_KEY);
  }
}

async function apiRequest(path, { method = 'GET', body, requireAuth = false } = {}) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (requireAuth) {
    const token = getStaffToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}

// Public Customer APIs
export function createOrder(payload) {
  return apiRequest('/api/orders', {
    method: 'POST',
    body: payload,
  });
}

export function getOrderReceiptByToken(tokenNumber) {
  return apiRequest(`/api/orders/receipt/${encodeURIComponent(tokenNumber)}`);
}

// Staff Auth APIs
export function staffLogin(username, password) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: { username, password },
  });
}

export function fetchStaffMe() {
  return apiRequest('/api/auth/me', {
    requireAuth: true,
  });
}

// Protected Staff APIs
export function fetchStaffOrders(filters = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.paymentStatus) params.set('paymentStatus', filters.paymentStatus);
  if (filters.date) params.set('date', filters.date);
  const qs = params.toString();
  return apiRequest(`/api/staff/orders${qs ? `?${qs}` : ''}`, {
    requireAuth: true,
  });
}

export function markOrderPaid(orderId) {
  return apiRequest(`/api/staff/orders/${orderId}/payment`, {
    method: 'PATCH',
    requireAuth: true,
  });
}

export function updateStaffOrderStatus(orderId, orderStatus) {
  return apiRequest(`/api/staff/orders/${orderId}/status`, {
    method: 'PATCH',
    body: { orderStatus },
    requireAuth: true,
  });
}

export function fetchStaffReceipts(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.paymentStatus) params.set('paymentStatus', filters.paymentStatus);
  if (filters.date) params.set('date', filters.date);
  const qs = params.toString();
  return apiRequest(`/api/staff/receipts${qs ? `?${qs}` : ''}`, {
    requireAuth: true,
  });
}
