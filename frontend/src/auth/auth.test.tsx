import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { api, tokenStore } from '../api';
import { AuthProvider, useAuth } from './auth';
import { makeUser, mockApi, requestsTo } from '../testing/testUtils';

function Probe() {
  const { user, loading, login, register, logout } = useAuth();
  const [error, setError] = useState('');
  if (loading) return <p>Checking session</p>;
  return (
    <div>
      <p>{user ? `Signed in as ${user.name}` : 'Guest'}</p>
      <button onClick={() => login('asha@example.com', 'Password123').catch((e: Error) => setError(e.message))}>
        do login
      </button>
      <button onClick={() => register('Asha Patil', 'asha@example.com', 'Password123')}>do register</button>
      <button onClick={logout}>do logout</button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

const renderProbe = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

const person = makeUser();

describe('AuthProvider', () => {
  it('starts as a guest without calling the API when there is no token', () => {
    const fetchMock = mockApi({});
    renderProbe();
    expect(screen.getByText('Guest')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('restores the session from a stored token', async () => {
    tokenStore.set('stored');
    const fetchMock = mockApi({ 'GET /api/auth/me': { body: { user: person } } });
    renderProbe();
    expect(screen.getByText('Checking session')).toBeInTheDocument();
    expect(await screen.findByText('Signed in as Asha Patil')).toBeInTheDocument();
    expect((fetchMock.mock.calls[0][1]?.headers as Record<string, string>).Authorization).toBe('Bearer stored');
  });

  it('discards a stored token the server rejects', async () => {
    tokenStore.set('stale');
    mockApi({ 'GET /api/auth/me': { status: 401, body: { error: 'Invalid or expired token' } } });
    renderProbe();
    expect(await screen.findByText('Guest')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('logs in, keeps the token and exposes the user', async () => {
    const fetchMock = mockApi({ 'POST /api/auth/login': { body: { token: 'jwt', user: person } } });
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'do login' }));
    expect(await screen.findByText('Signed in as Asha Patil')).toBeInTheDocument();
    expect(tokenStore.get()).toBe('jwt');
    expect(requestsTo(fetchMock, 'POST /api/auth/login')).toEqual([
      { email: 'asha@example.com', password: 'Password123' },
    ]);
  });

  it('rejects a failed login with the server message and stays a guest', async () => {
    mockApi({ 'POST /api/auth/login': { status: 401, body: { error: 'Invalid email or password' } } });
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'do login' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByText('Guest')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('registers and then signs in', async () => {
    const fetchMock = mockApi({
      'POST /api/auth/register': { status: 201, body: { user: person } },
      'POST /api/auth/login': { body: { token: 'jwt', user: person } },
    });
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'do register' }));
    expect(await screen.findByText('Signed in as Asha Patil')).toBeInTheDocument();
    expect(requestsTo(fetchMock, 'POST /api/auth/register')).toEqual([
      { name: 'Asha Patil', email: 'asha@example.com', password: 'Password123' },
    ]);
    expect(requestsTo(fetchMock, 'POST /api/auth/login')).toHaveLength(1);
  });

  it('logs out and forgets the token', async () => {
    mockApi({ 'POST /api/auth/login': { body: { token: 'jwt', user: person } } });
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'do login' }));
    await screen.findByText('Signed in as Asha Patil');
    await userEvent.click(screen.getByRole('button', { name: 'do logout' }));
    expect(screen.getByText('Guest')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('ends the session when the API later reports an expired token', async () => {
    tokenStore.set('stored');
    mockApi({
      'GET /api/auth/me': { body: { user: person } },
      'GET /api/bookings/me': { status: 401, body: { error: 'Invalid or expired token' } },
    });
    renderProbe();
    await screen.findByText('Signed in as Asha Patil');
    await act(async () => {
      await api.myBookings().catch(() => undefined);
    });
    expect(screen.getByText('Guest')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('refuses to be used outside the provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow();
    spy.mockRestore();
  });
});
