import { ApiError, api, getErrorMessage, setUnauthorizedHandler, tokenStore } from './api';

const fetchMock = vi.fn();

const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValueOnce({ ok: status < 400, status, json: async () => body });

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url: url as string, init: init as RequestInit & { headers: Record<string, string> } };
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  setUnauthorizedHandler(null);
});

describe('request basics', () => {
  it('calls the /api prefix with JSON headers', async () => {
    reply(200, []);
    await api.events();
    const { url, init } = lastCall();
    expect(url).toBe('/api/events');
    expect(init.method).toBe('GET');
    expect(init.headers['Content-Type']).toBe('application/json');
  });

  it('adds the bearer token when one is stored', async () => {
    tokenStore.set('abc');
    reply(200, []);
    await api.events();
    expect(lastCall().init.headers.Authorization).toBe('Bearer abc');
  });

  it('sends no Authorization header without a token', async () => {
    reply(200, []);
    await api.events();
    expect(lastCall().init.headers.Authorization).toBeUndefined();
  });

  it('returns the parsed response body', async () => {
    reply(200, [{ id: 'e1' }]);
    await expect(api.events()).resolves.toEqual([{ id: 'e1' }]);
  });

  it('returns undefined for 204 responses', async () => {
    reply(204);
    await expect(api.deleteEvent('e1')).resolves.toBeUndefined();
    expect(lastCall().init.method).toBe('DELETE');
  });
});

describe('errors', () => {
  it('throws an ApiError carrying the status and the server message', async () => {
    reply(409, { error: 'Sold out: no seats available' });
    const failure = await api.book('e1', 1).catch((e) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status: 409, message: 'Sold out: no seats available' });
  });

  it('uses a generic message when the error body is not JSON', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('not json');
      },
    });
    await expect(api.events()).rejects.toMatchObject({ status: 500, message: 'Something went wrong' });
  });

  it('turns a network failure into a friendly ApiError', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(api.events()).rejects.toMatchObject({
      status: 0,
      message: expect.stringMatching(/cannot reach the server/i),
    });
  });

  it('shows only ApiError messages to users', () => {
    expect(getErrorMessage(new ApiError(400, 'Bad input'))).toBe('Bad input');
    expect(getErrorMessage(new Error('stack trace details'))).toBe('Something went wrong');
    expect(getErrorMessage('weird')).toBe('Something went wrong');
  });
});

describe('unauthorized handler', () => {
  it('runs on a 401 when a token was sent', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    tokenStore.set('expired');
    reply(401, { error: 'Invalid or expired token' });
    await api.myBookings().catch(() => undefined);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not run when no token was sent', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    reply(401, { error: 'Authentication required' });
    await api.events().catch(() => undefined);
    expect(handler).not.toHaveBeenCalled();
  });

  it('does not run for failed logins', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    tokenStore.set('old');
    reply(401, { error: 'Invalid email or password' });
    await api.login({ email: 'a@b.co', password: 'x' }).catch(() => undefined);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe('endpoints', () => {
  it('builds search queries without empty values', async () => {
    reply(200, []);
    await api.search({ name: 'jazz', venue: '', category: undefined, minPrice: '10' });
    expect(lastCall().url).toBe('/api/events/search?name=jazz&minPrice=10');
  });

  it('calls the plain search path when there are no filters', async () => {
    reply(200, []);
    await api.search({});
    expect(lastCall().url).toBe('/api/events/search');
  });

  it('books tickets', async () => {
    reply(201, {});
    await api.book('e1', 3);
    const { url, init } = lastCall();
    expect([url, init.method, init.body]).toEqual(['/api/events/e1/book', 'POST', '{"tickets":3}']);
  });

  it('adds seats', async () => {
    reply(200, {});
    await api.addSeats('e1', 25);
    const { url, init } = lastCall();
    expect([url, init.method, init.body]).toEqual(['/api/events/e1/add-seats', 'POST', '{"seats":25}']);
  });

  it('cancels a booking', async () => {
    reply(200, {});
    await api.cancelBooking('b1');
    const { url, init } = lastCall();
    expect([url, init.method]).toEqual(['/api/bookings/b1/cancel', 'POST']);
  });

  it('logs in with credentials', async () => {
    reply(200, { token: 't', user: {} });
    await api.login({ email: 'a@b.co', password: 'Password123' });
    expect(lastCall().init.body).toBe('{"email":"a@b.co","password":"Password123"}');
  });
});
