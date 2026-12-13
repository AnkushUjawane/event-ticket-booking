import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from '../components/EventCard';
import { renderApp } from '../testing/testRender';
import { makeEvent, makeUser, requestsTo } from '../testing/testUtils';

const person = makeUser();
const listing = { 'GET /api/events': { body: [makeEvent()] }, 'GET /api/events/search': { body: [] } };

describe('session handling', () => {
  it('sends the user to the login page when the token expires while using the app', async () => {
    renderApp('/bookings', {
      user: person,
      routes: { 'GET /api/bookings/me': { status: 401, body: { error: 'Invalid or expired token' } } },
    });
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(localStorage.getItem('eventify_token')).toBeNull();
  });

  it('sends a signed-in user away from the registration page', async () => {
    renderApp('/register', { user: person, routes: listing });
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });

  it('takes the user home from the not found page', async () => {
    renderApp('/nowhere', { user: person, routes: listing });
    await userEvent.click(await screen.findByRole('link', { name: 'Back to events' }));
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });
});

describe('search requests', () => {
  it('sends a venue filter', async () => {
    const fetchMock = renderApp('/', { user: person, routes: listing });
    await screen.findByRole('heading', { name: 'Rock Night' });
    await userEvent.type(screen.getByLabelText('Venue'), 'arena');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByText('No events match your filters');
    expect(requestsTo(fetchMock, 'GET /api/events/search?venue=arena')).toHaveLength(1);
  });

  it('sends the date range as the start of the first day and the end of the last day', async () => {
    const fetchMock = renderApp('/', { user: person, routes: listing });
    await screen.findByRole('heading', { name: 'Rock Night' });
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2027-01-15' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2027-01-20' } });
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByText('No events match your filters');
    const from = encodeURIComponent(new Date(2027, 0, 15, 0, 0, 0, 0).toISOString());
    const to = encodeURIComponent(new Date(2027, 0, 20, 23, 59, 59, 999).toISOString());
    expect(requestsTo(fetchMock, `GET /api/events/search?from=${from}&to=${to}`)).toHaveLength(1);
  });
});

describe('EventCard', () => {
  it('handles a category it has no artwork for', () => {
    render(<EventCard event={makeEvent({ category: 'workshop' })} onBook={vi.fn()} />);
    expect(screen.getByText('workshop')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled();
  });
});
