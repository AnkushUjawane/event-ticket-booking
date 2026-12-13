import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/testRender';
import { makeEvent, makeUser, requestsTo } from '../../testing/testUtils';

const admin = makeUser('ADMIN');
const rock = makeEvent();
const list = { 'GET /api/events': { body: [rock] } };

const fill = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

const openForm = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Add event' }));
};

describe('admin event list', () => {
  it('shows the upcoming events with code, price and seats', async () => {
    renderApp('/admin', { user: admin, routes: list });
    expect(await screen.findByText('EVT-1')).toBeInTheDocument();
    const row = within(screen.getByText('EVT-1').closest('tr') as HTMLElement);
    expect(row.getByText('Rock Night')).toBeInTheDocument();
    expect(row.getByText('₹100')).toBeInTheDocument();
    expect(row.getByText('50')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    renderApp('/admin', { user: admin, routes: { 'GET /api/events': { body: [] } } });
    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
  });
});

describe('creating events', () => {
  const fillValid = async () => {
    fill('Event code', 'CON-9');
    fill('Name', 'New Show');
    fill('Venue', 'Hall');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'theatre');
    fill('Date and time', '2099-03-01T19:30');
    fill('Price', '250.5');
    fill('Seats', '80');
  };

  it('creates an event with the entered details', async () => {
    const fetchMock = renderApp('/admin', {
      user: admin,
      routes: { 'GET /api/events': { body: [] }, 'POST /api/events': { status: 201, body: makeEvent({ id: 'new' }) } },
    });
    await openForm();
    await fillValid();
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));
    await waitFor(() => expect(requestsTo(fetchMock, 'POST /api/events')).toHaveLength(1));
    expect(requestsTo(fetchMock, 'POST /api/events')[0]).toEqual({
      code: 'CON-9',
      name: 'New Show',
      venue: 'Hall',
      category: 'theatre',
      startsAt: new Date('2099-03-01T19:30').toISOString(),
      price: 250.5,
      seatsAvailable: 80,
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Event created');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Create event' })).not.toBeInTheDocument());
  });

  it('shows validation messages and sends nothing for an empty form', async () => {
    const fetchMock = renderApp('/admin', { user: admin, routes: { 'GET /api/events': { body: [] } } });
    await openForm();
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));
    expect(screen.getByText('Event code is required')).toBeInTheDocument();
    expect(screen.getByText('Pick a date and time')).toBeInTheDocument();
    expect(screen.getByText('Price must be 0 or more')).toBeInTheDocument();
    expect(requestsTo(fetchMock, 'POST /api/events')).toHaveLength(0);
  });

  it('shows the duplicate event code error from the server and keeps the form open', async () => {
    renderApp('/admin', {
      user: admin,
      routes: {
        'GET /api/events': { body: [] },
        'POST /api/events': {
          status: 409,
          body: { error: 'Event code already exists. Please choose a unique event code.' },
        },
      },
    });
    await openForm();
    await fillValid();
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists');
    expect(screen.getByRole('button', { name: 'Create event' })).toBeEnabled();
  });

  it('closes the form without saving', async () => {
    renderApp('/admin', { user: admin, routes: { 'GET /api/events': { body: [] } } });
    await openForm();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Create event' })).not.toBeInTheDocument();
  });
});

describe('editing events', () => {
  it('prefills the form, hides seats and saves the changes without seat counts', async () => {
    const fetchMock = renderApp('/admin', {
      user: admin,
      routes: { ...list, 'PUT /api/events/event-1': { body: { ...rock, name: 'Renamed' } } },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Rock Night' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Rock Night');
    expect(screen.getByLabelText('Event code')).toHaveValue('EVT-1');
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
    fill('Name', 'Renamed');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(requestsTo(fetchMock, 'PUT /api/events/event-1')).toHaveLength(1));
    const body = requestsTo(fetchMock, 'PUT /api/events/event-1')[0];
    expect(body).toMatchObject({ name: 'Renamed', code: 'EVT-1', price: 100, category: 'concert' });
    expect(body).not.toHaveProperty('seatsAvailable');
    expect(await screen.findByRole('status')).toHaveTextContent('Saved changes to Renamed');
  });
});

describe('deleting events', () => {
  it('asks first, then deletes and refreshes', async () => {
    let loads = 0;
    const fetchMock = renderApp('/admin', {
      user: admin,
      routes: {
        'GET /api/events': () => ({ body: loads++ === 0 ? [rock] : [] }),
        'DELETE /api/events/event-1': { status: 204 },
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName('Delete this event?');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete event' }));
    await waitFor(() => expect(requestsTo(fetchMock, 'DELETE /api/events/event-1')).toHaveLength(1));
    expect(await screen.findByRole('status')).toHaveTextContent('Deleted Rock Night');
    expect(await screen.findByText('No upcoming events')).toBeInTheDocument();
  });

  it('does not delete when the admin keeps the event', async () => {
    const fetchMock = renderApp('/admin', { user: admin, routes: list });
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Keep event' }));
    expect(requestsTo(fetchMock, 'DELETE /api/events/event-1')).toHaveLength(0);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reports that an event with bookings cannot be deleted', async () => {
    renderApp('/admin', {
      user: admin,
      routes: {
        ...list,
        'DELETE /api/events/event-1': { status: 409, body: { error: 'Event has bookings and cannot be deleted' } },
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete event' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Event has bookings and cannot be deleted');
    expect(screen.getByText('EVT-1')).toBeInTheDocument();
  });
});

describe('adding seats', () => {
  const openSeats = async () => {
    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));
    return screen.findByRole('dialog');
  };

  it('adds the entered number of seats', async () => {
    const fetchMock = renderApp('/admin', {
      user: admin,
      routes: { ...list, 'POST /api/events/event-1/add-seats': { body: { ...rock, seatsAvailable: 75 } } },
    });
    const dialog = await openSeats();
    expect(dialog).toHaveAccessibleName('Add seats to Rock Night');
    fill('Seats to add', '25');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));
    await waitFor(() => expect(requestsTo(fetchMock, 'POST /api/events/event-1/add-seats')).toEqual([{ seats: 25 }]));
    expect(await screen.findByRole('status')).toHaveTextContent('Added 25 seats to Rock Night');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([['0'], ['-4'], ['2.5'], ['']])('rejects %p without calling the API', async (value) => {
    const fetchMock = renderApp('/admin', { user: admin, routes: list });
    const dialog = await openSeats();
    fill('Seats to add', value);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Enter a whole number of at least 1');
    expect(requestsTo(fetchMock, 'POST /api/events/event-1/add-seats')).toHaveLength(0);
  });

  it('shows a server error inside the dialog', async () => {
    renderApp('/admin', {
      user: admin,
      routes: { ...list, 'POST /api/events/event-1/add-seats': { status: 404, body: { error: 'Event not found' } } },
    });
    const dialog = await openSeats();
    fill('Seats to add', '5');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Event not found');
  });
});
