import { render, screen } from '@testing-library/react';
import { makeEvent } from '../../testing/testUtils';
import { BookModal } from './BookModal';

describe('BookModal for an event with no seats left', () => {
  it('says so and cannot be confirmed', () => {
    render(<BookModal event={makeEvent({ seatsAvailable: 0 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('No seats left')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });

  it('can still be closed', () => {
    render(<BookModal event={makeEvent({ seatsAvailable: 0 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: /^cancel$/i })).toBeEnabled();
  });

  it('does not show the notice while seats remain', () => {
    render(<BookModal event={makeEvent({ seatsAvailable: 3 })} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByText('No seats left')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeEnabled();
  });
});
