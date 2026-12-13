import type { Booking, EventItem, Role, User } from '../types';

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'event-1',
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  price: 100,
  seatsAvailable: 50,
  ...overrides,
});

export const makeUser = (role: Role = 'USER'): User => ({
  id: `user-${role.toLowerCase()}`,
  name: role === 'ADMIN' ? 'Admin Person' : 'Asha Patil',
  email: role === 'ADMIN' ? 'admin@example.com' : 'asha@example.com',
  role,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 'booking-1',
  tickets: 2,
  totalPrice: 200,
  status: 'CONFIRMED',
  bookedAt: new Date().toISOString(),
  canCancel: true,
  event: makeEvent(),
  ...overrides,
});

interface Reply {
  status?: number;
  body?: unknown;
}

export type Route = Reply | ((init: RequestInit | undefined, url: string) => Reply);

export const mockApi = (routes: Record<string, Route>) => {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    const route = routes[`${method} ${url}`] ?? routes[`${method} ${url.split('?')[0]}`];
    const { status = 200, body } =
      route === undefined
        ? { status: 404, body: { error: `No mock for ${method} ${url}` } }
        : typeof route === 'function'
          ? route(init, url)
          : route;
    return { ok: status < 400, status, json: async () => body };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

export const requestsTo = (fetchMock: ReturnType<typeof mockApi>, key: string) =>
  fetchMock.mock.calls
    .filter(([url, init]) => `${init?.method ?? 'GET'} ${url}` === key)
    .map(([, init]) => (init?.body ? JSON.parse(String(init.body)) : undefined));
