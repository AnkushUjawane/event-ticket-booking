import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/testRender';
import { makeBooking, makeEvent, makeUser, requestsTo } from '../../testing/testUtils';

const jazz = makeEvent({
  id: 'e1',
  code: 'JZ-1',
  name: 'Jazz Evening',
  venue: 'Blue Hall',
  category: 'concert',
  price: 300,
});
const derby = makeEvent({
  id: 'e2',
  code: 'SP-1',
  name: 'City Derby',
  venue: 'Stadium',
  category: 'sports',
  price: 600,
});
const person = makeUser();

describe('events dashboard', () => {
  it('lists upcoming events from the API', async () => {
    renderApp('/', { user: person, routes: { 'GET /api/events': { body: [jazz, derby] } } });
    expect(await screen.findByRole('heading', { name: 'Jazz Evening' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'City Derby' })).toBeInTheDocument();
    expect(screen.getByText('2 events')).toBeInTheDocument();
  });

  it('explains when there are no upcoming events', async () => {
    renderApp('/', { user: person, routes: { 'GET /api/events': { body: [] } } });
    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument();
  });

  it('shows a load error with a retry that works', async () => {
    let calls = 0;
    renderApp('/', {
      user: person,
      routes: {
        'GET /api/events': () =>
          calls++ === 0 ? { status: 500, body: { error: 'Database is down' } } : { body: [jazz] },
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Database is down');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Jazz Evening' })).toBeInTheDocument();
  });
});

describe('searching and filtering', () => {
  const routes = {
    'GET /api/events': { body: [jazz, derby] },
    'GET /api/events/search': { body: [jazz] },
  };

  it('searches by name', async () => {
    const fetchMock = renderApp('/', { user: person, routes });
    await screen.findByRole('heading', { name: 'City Derby' });
    await userEvent.type(screen.getByLabelText('Name'), 'jazz');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'City Derby' })).not.toBeInTheDocument());
    expect(requestsTo(fetchMock, 'GET /api/events/search?name=jazz')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Jazz Evening' })).toBeInTheDocument();
  });

  it('filters by category', async () => {
    const fetchMock = renderApp('/', { user: person, routes });
    await screen.findByRole('heading', { name: 'City Derby' });
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'sports');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(requestsTo(fetchMock, 'GET /api/events/search?category=sports')).toHaveLength(1));
  });

  it('filters by price range', async () => {
    const fetchMock = renderApp('/', { user: person, routes });
    await screen.findByRole('heading', { name: 'City Derby' });
    await userEvent.type(screen.getByLabelText('Min price'), '100');
    await userEvent.type(screen.getByLabelText('Max price'), '500');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(requestsTo(fetchMock, 'GET /api/events/search?minPrice=100&maxPrice=500')).toHaveLength(1),
    );
  });

  it('says so when nothing matches', async () => {
    renderApp('/', {
      user: person,
      routes: { 'GET /api/events': { body: [jazz] }, 'GET /api/events/search': { body: [] } },
    });
    await screen.findByRole('heading', { name: 'Jazz Evening' });
    await userEvent.type(screen.getByLabelText('Name'), 'zzz');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('No events match your filters')).toBeInTheDocument();
  });

  it('shows the backend validation message for a bad range', async () => {
    renderApp('/', {
      user: person,
      routes: {
        'GET /api/events': { body: [jazz] },
        'GET /api/events/search': { status: 400, body: { error: 'from must not be after to' } },
      },
    });
    await screen.findByRole('heading', { name: 'Jazz Evening' });
    await userEvent.type(screen.getByLabelText('Venue'), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('from must not be after to');
  });

  it('resets the filters and reloads every upcoming event', async () => {
    const fetchMock = renderApp('/', { user: person, routes });
    await screen.findByRole('heading', { name: 'City Derby' });
    await userEvent.type(screen.getByLabelText('Name'), 'jazz');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'City Derby' })).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(await screen.findByRole('heading', { name: 'City Derby' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(requestsTo(fetchMock, 'GET /api/events')).toHaveLength(2);
  });
});

describe('booking tickets', () => {
  const bookFirst = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Book tickets' }));
    return screen.findByRole('dialog');
  };

  it('books the chosen number of tickets and refreshes the seat count', async () => {
    let loads = 0;
    const fetchMock = renderApp('/', {
      user: person,
      routes: {
        'GET /api/events': () => ({ body: [loads++ === 0 ? jazz : { ...jazz, seatsAvailable: 48 }] }),
        'POST /api/events/e1/book': { status: 201, body: makeBooking({ tickets: 2 }) },
      },
    });
    const dialog = await bookFirst();
    await userEvent.click(within(dialog).getByLabelText('Increase tickets'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(requestsTo(fetchMock, 'POST /api/events/e1/book')).toEqual([{ tickets: 2 }]);
    expect(screen.getByRole('status')).toHaveTextContent('Booked 2 tickets for Jazz Evening');
    expect(await screen.findByText('48 seats left')).toBeInTheDocument();
  });

  it('keeps the dialog open and shows the server error with fresh seat numbers', async () => {
    let loads = 0;
    renderApp('/', {
      user: person,
      routes: {
        'GET /api/events': () => ({ body: [loads++ === 0 ? jazz : { ...jazz, seatsAvailable: 1 }] }),
        'POST /api/events/e1/book': { status: 409, body: { error: 'Only 1 seats available' } },
      },
    });
    const dialog = await bookFirst();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Only 1 seats available');
    expect(within(dialog).getByText(/1 left/)).toBeInTheDocument();
  });

  it('closes the dialog and reports the error when the event is no longer listed', async () => {
    let loads = 0;
    renderApp('/', {
      user: person,
      routes: {
        'GET /api/events': () => ({ body: loads++ === 0 ? [jazz] : [] }),
        'POST /api/events/e1/book': {
          status: 409,
          body: { error: 'This event has already started and cannot be booked' },
        },
      },
    });
    await bookFirst();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByRole('alert')).toHaveTextContent('already started');
  });

  it('disables booking for a sold out event', async () => {
    renderApp('/', { user: person, routes: { 'GET /api/events': { body: [{ ...jazz, seatsAvailable: 0 }] } } });
    expect(await screen.findByRole('button', { name: 'Sold out' })).toBeDisabled();
  });
});
