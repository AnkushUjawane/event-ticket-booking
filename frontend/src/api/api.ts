import type { Booking, EventItem, User } from '../types';

const TOKEN_KEY = 'eventify_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const getErrorMessage = (error: unknown) => (error instanceof ApiError ? error.message : 'Something went wrong');

let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = tokenStore.get();
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Please check your connection.');
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token && path !== '/auth/login') onUnauthorized?.();
    throw new ApiError(response.status, data.error ?? 'Something went wrong');
  }
  return data as T;
}

export interface SearchParams {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface EventUpdateInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: number;
}

export interface EventInput extends EventUpdateInput {
  seatsAvailable: number;
}

export const api = {
  register: (input: { name: string; email: string; password: string }) =>
    request<{ user: User }>('/auth/register', 'POST', input),
  login: (input: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', 'POST', input),
  me: () => request<{ user: User }>('/auth/me'),
  events: () => request<EventItem[]>('/events'),
  search: (params: SearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') query.set(key, String(value));
    });
    const text = query.toString();
    return request<EventItem[]>(`/events/search${text ? `?${text}` : ''}`);
  },
  createEvent: (input: EventInput) => request<EventItem>('/events', 'POST', input),
  updateEvent: (id: string, input: EventUpdateInput) => request<EventItem>(`/events/${id}`, 'PUT', input),
  deleteEvent: (id: string) => request<void>(`/events/${id}`, 'DELETE'),
  addSeats: (id: string, seats: number) => request<EventItem>(`/events/${id}/add-seats`, 'POST', { seats }),
  book: (id: string, tickets: number) => request<Booking>(`/events/${id}/book`, 'POST', { tickets }),
  myBookings: () => request<Booking[]>('/bookings/me'),
  cancelBooking: (id: string) => request<Booking>(`/bookings/${id}/cancel`, 'POST'),
};
