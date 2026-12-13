import { fireEvent, render, screen } from '@testing-library/react';
import { makeEvent } from '../../testing/testUtils';
import { BookModal } from './BookModal';

describe('BookModal when seats change underneath it', () => {
  it('lowers the selection when fewer seats remain', () => {
    const event = makeEvent({ price: 100, seatsAvailable: 5 });
    const { rerender } = render(<BookModal event={event} onConfirm={vi.fn()} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Number of tickets'), { target: { value: '5' } });
    rerender(<BookModal event={{ ...event, seatsAvailable: 2 }} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(2);
    expect(screen.getByTestId('total')).toHaveTextContent('₹200');
  });

  it('confirms with the lowered number of tickets', () => {
    const onConfirm = vi.fn();
    const event = makeEvent({ seatsAvailable: 5 });
    const { rerender } = render(<BookModal event={event} onConfirm={onConfirm} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Number of tickets'), { target: { value: '5' } });
    rerender(<BookModal event={{ ...event, seatsAvailable: 3 }} onConfirm={onConfirm} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(3);
  });
});
