import type {
  AdminStats,
  AdminUserRecord,
  Booking,
  Journey,
  Passenger,
  TicketVerifyResult,
  User,
} from '../types/models';

const rawURL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:5000/api';
const BASE_URL = rawURL.endsWith('/api') ? rawURL : `${rawURL.replace(/\/$/, '')}/api`;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { accessToken?: string };
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
      return data.accessToken;
    }
    return null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const headers = new Headers(init.headers || {});
  const token = localStorage.getItem('accessToken');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && !retried) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request<T>(path, init, true);
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errData = (await res.json()) as { message?: string };
      if (errData.message) msg = errData.message;
    } catch {
      // ignore JSON parse failure
    }
    throw new ApiError(msg, res.status);
  }

  return (await res.json()) as T;
}

export const authApi = {
  register: (data: { name: string; email: string; phone: string; password: string }) =>
    request<{ accessToken: string; refreshToken: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    request<{ accessToken: string; refreshToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMe: () => request<User>('/auth/me'),
};

export const journeyApi = {
  getActive: () => request<Journey[]>('/journeys'),
};

export const bookingApi = {
  create: (journeyId: string, passengers: Passenger[]) =>
    request<Booking>('/bookings', {
      method: 'POST',
      body: JSON.stringify({ journeyId, passengers }),
    }),
  getMyBookings: () => request<Booking[]>('/bookings/mine'),
  getById: (id: string) => request<Booking>(`/bookings/${id}`),
};

export const paymentApi = {
  submit: (bookingId: string, paymentMethod: string, referenceNumber: string, screenshot: File) => {
    const formData = new FormData();
    formData.append('bookingId', bookingId);
    formData.append('paymentMethod', paymentMethod);
    formData.append('referenceNumber', referenceNumber);
    formData.append('screenshot', screenshot);
    return request<unknown>('/payments/submit', {
      method: 'POST',
      body: formData,
    });
  },
};

export const adminApi = {
  getStats: () => request<AdminStats>('/admin/stats'),
  getBookings: (status?: string, page = 1, limit = 500) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.set('status', status);
    return request<{ bookings: Booking[]; total: number }>(`/admin/bookings?${params.toString()}`);
  },
  getUsers: () => request<AdminUserRecord[]>('/admin/users'),
  verifyPayment: (paymentId: string, action: 'APPROVE' | 'REJECT', rejectionReason?: string) =>
    request<{ message: string }>(`/admin/payments/${paymentId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ action, rejectionReason }),
    }),
  createJourney: (data: Record<string, string | number>) =>
    request<Journey>('/admin/journeys', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateJourneyCapacity: (id: string, data: { addSeats?: number }) =>
    request<Journey>(`/admin/journeys/${id}/capacity`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  verifyTicket: (ticketCode: string) =>
    request<TicketVerifyResult>(`/admin/tickets/verify/${encodeURIComponent(ticketCode)}`),
};
