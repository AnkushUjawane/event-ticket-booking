import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/testRender';
import { makeBooking, makeEvent, makeUser, requestsTo } from '../../testing/testUtils';

const person = makeUser();
const upcoming = makeBooking({ id: 'b1', tickets: 2, totalPrice: 200 });
const cancelled = makeBooking({
  id: 'b2',
  status: 'CANCELLED',
  canCancel: false,
  tickets: 1,
  totalPrice: 600,
  event: makeEvent({ id: 'e2', name: 'City Derby', venue: 'Stadium' }),
});
const started = makeBooking({
  id: 'b3',
  canCancel: false,
  tickets: 3,
  totalPrice: 900,
  event: makeEvent({ id: 'e3', name: 'Old Gig', startsAt: new Date(Date.now() - 3600000).toISOString() }),
});

const rowFor = (name: string) => within(screen.getByRole('heading', { name }).closest('article') as HTMLElement);

describe('My Bookings page', () => {
  it('lists bookings with their details and status', async () => {
    renderApp('/bookings', {
      user: person,
      routes: { 'GET /api/bookings/me': { body: [upcoming, cancelled, started] } },
    });
    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(rowFor('Rock Night').getByText('2 tickets')).toBeInTheDocument();
    expect(rowFor('Rock Night').getByText('₹200')).toBeInTheDocument();
    expect(rowFor('Rock Night').getByText('Confirmed')).toBeInTheDocument();
    expect(rowFor('City Derby').getByText('1 ticket')).toBeInTheDocument();
    expect(rowFor('City Derby').getByText('Cancelled')).toBeInTheDocument();
  });

  it('offers cancellation only where the booking can still be cancelled', async () => {
    renderApp('/bookings', {
      user: person,
      routes: { 'GET /api/bookings/me': { body: [upcoming, cancelled, started] } },
    });
    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(screen.getAllByRole('button', { name: /^cancel booking for/i })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Cancel booking for Rock Night' })).toBeInTheDocument();
    expect(rowFor('Old Gig').getByText('Event started')).toBeInTheDocument();
  });

  it('asks for confirmation, cancels and shows the updated list', async () => {
    let loads = 0;
    const fetchMock = renderApp('/bookings', {
      user: person,
      routes: {
        'GET /api/bookings/me': () => ({
          body: [loads++ === 0 ? upcoming : { ...upcoming, status: 'CANCELLED', canCancel: false }],
        }),
        'POST /api/bookings/b1/cancel': { body: { ...upcoming, status: 'CANCELLED', canCancel: false } },
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName('Cancel this booking?');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestsTo(fetchMock, 'POST /api/bookings/b1/cancel')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Booking for Rock Night cancelled');
    expect(await rowFor('Rock Night').findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^cancel booking for/i })).not.toBeInTheDocument();
  });

  it('does nothing when the user keeps the booking', async () => {
    const fetchMock = renderApp('/bookings', {
      user: person,
      routes: { 'GET /api/bookings/me': { body: [upcoming] } },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Keep booking' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(requestsTo(fetchMock, 'POST /api/bookings/b1/cancel')).toHaveLength(0);
  });

  it('reports a server refusal', async () => {
    renderApp('/bookings', {
      user: person,
      routes: {
        'GET /api/bookings/me': { body: [upcoming] },
        'POST /api/bookings/b1/cancel': {
          status: 409,
          body: { error: 'Event has already started, so the booking can no longer be cancelled' },
        },
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking for Rock Night' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Yes, cancel booking' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('can no longer be cancelled');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('invites the user to browse events when there are no bookings', async () => {
    renderApp('/bookings', { user: person, routes: { 'GET /api/bookings/me': { body: [] } } });
    expect(await screen.findByText('You have no bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('shows a load error', async () => {
    renderApp('/bookings', {
      user: person,
      routes: { 'GET /api/bookings/me': { status: 500, body: { error: 'Database is down' } } },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Database is down');
  });
});
