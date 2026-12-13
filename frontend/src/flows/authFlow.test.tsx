import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { tokenStore } from '../api';
import { renderApp } from '../testing/testRender';
import { makeUser, requestsTo } from '../testing/testUtils';

const open = {
  'GET /api/events': { body: [] },
  'GET /api/bookings/me': { body: [] },
};

describe('route guards', () => {
  it.each(['/bookings', '/admin'])('sends guests from %s to the login page', async (path) => {
    renderApp(path, { routes: open });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('lets a signed-in user open their bookings', async () => {
    renderApp('/bookings', { user: makeUser(), routes: open });
    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
  });

  it('keeps normal users out of the admin area', async () => {
    renderApp('/admin', { user: makeUser('USER'), routes: open });
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Manage events' })).not.toBeInTheDocument();
  });

  it('lets admins into the admin area', async () => {
    renderApp('/admin', { user: makeUser('ADMIN'), routes: open });
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });

  it('sends signed-in users away from the login page', async () => {
    renderApp('/login', { user: makeUser(), routes: open });
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });
});

describe('login page', () => {
  const fillAndSubmit = async () => {
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  };

  it('signs in and shows the events dashboard', async () => {
    const fetchMock = renderApp('/login', {
      routes: { ...open, 'POST /api/auth/login': { body: { token: 'jwt', user: makeUser() } } },
    });
    await fillAndSubmit();
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(requestsTo(fetchMock, 'POST /api/auth/login')).toEqual([
      { email: 'asha@example.com', password: 'Password123' },
    ]);
    expect(tokenStore.get()).toBe('jwt');
    expect(screen.getByText('Asha Patil')).toBeInTheDocument();
  });

  it('shows the server message for wrong credentials', async () => {
    renderApp('/login', {
      routes: { 'POST /api/auth/login': { status: 401, body: { error: 'Invalid email or password' } } },
    });
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(tokenStore.get()).toBeNull();
  });

  it('returns the user to the page they were trying to open', async () => {
    renderApp('/bookings', {
      routes: { ...open, 'POST /api/auth/login': { body: { token: 'jwt', user: makeUser() } } },
    });
    await screen.findByRole('heading', { name: 'Welcome back' });
    await fillAndSubmit();
    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
  });
});

describe('registration page', () => {
  it('creates the account, signs in and shows the dashboard', async () => {
    const fetchMock = renderApp('/register', {
      routes: {
        ...open,
        'POST /api/auth/register': { status: 201, body: { user: makeUser() } },
        'POST /api/auth/login': { body: { token: 'jwt', user: makeUser() } },
      },
    });
    await userEvent.type(screen.getByLabelText('Name'), 'Asha Patil');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(requestsTo(fetchMock, 'POST /api/auth/register')).toEqual([
      { name: 'Asha Patil', email: 'asha@example.com', password: 'Password123' },
    ]);
  });

  it('shows the duplicate email message from the server', async () => {
    renderApp('/register', {
      routes: { 'POST /api/auth/register': { status: 409, body: { error: 'Email is already registered' } } },
    });
    await userEvent.type(screen.getByLabelText('Name'), 'Asha Patil');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'Password123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');
  });
});

describe('logging out', () => {
  it('returns to the landing page and forgets the token', async () => {
    renderApp('/', { user: makeUser(), routes: open });
    await screen.findByRole('heading', { name: 'Upcoming events' });
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(await screen.findByRole('link', { name: 'Get started' })).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });
});
