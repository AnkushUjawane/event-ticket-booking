import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../../testing/testRender';
import { makeEvent, makeUser } from '../../testing/testUtils';

const jazz = makeEvent({ id: 'e1', name: 'Jazz Evening', seatsAvailable: 1 });

describe('booking an event that sells out while the dialog is open', () => {
  it('keeps the server message and blocks a second attempt', async () => {
    let loads = 0;
    renderApp('/', {
      user: makeUser(),
      routes: {
        'GET /api/events': () => ({ body: [loads++ === 0 ? jazz : { ...jazz, seatsAvailable: 0 }] }),
        'POST /api/events/e1/book': { status: 409, body: { error: 'Sold out: no seats available' } },
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Book tickets' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Sold out: no seats available');
    expect(within(dialog).getByText('No seats left')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });
});
