import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeEvent } from '../../testing/testUtils';
import { EventCard } from './EventCard';

const past = () => new Date(Date.now() - 3600000).toISOString();

describe('EventCard', () => {
  it('shows the key event details', () => {
    render(<EventCard event={makeEvent({ price: 1800 })} onBook={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText('₹1,800')).toBeInTheDocument();
    expect(screen.getByText('50 seats left')).toBeInTheDocument();
  });

  it('lets the user book an available event', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);
    await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('warns when few seats remain but stays bookable', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} onBook={vi.fn()} />);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled();
  });

  it('disables booking when sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(screen.getByText('No seats left')).toBeInTheDocument();
  });

  it('disables booking when the event has started', () => {
    render(<EventCard event={makeEvent({ startsAt: past() })} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled();
  });

  it('does not call onBook for a disabled button', async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={onBook} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sold out' }));
    expect(onBook).not.toHaveBeenCalled();
  });
});
