import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { makeEvent } from '../../testing/testUtils';
import { BookModal } from './BookModal';

const setup = (props: Partial<React.ComponentProps<typeof BookModal>> = {}) => {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <BookModal
      event={makeEvent({ price: 100, seatsAvailable: 3 })}
      onConfirm={onConfirm}
      onClose={onClose}
      {...props}
    />,
  );
  return { onConfirm, onClose };
};

describe('BookModal', () => {
  it('shows the event and starts with one ticket', () => {
    setup();
    expect(screen.getByRole('dialog')).toHaveAccessibleName(/rock night/i);
    expect(screen.getByLabelText('Number of tickets')).toHaveValue(1);
    expect(screen.getByTestId('total')).toHaveTextContent('₹100');
  });

  it('updates the total as tickets change', async () => {
    setup();
    await userEvent.click(screen.getByLabelText('Increase tickets'));
    expect(screen.getByTestId('total')).toHaveTextContent('₹200');
  });

  it('cannot exceed the seats available', async () => {
    setup();
    await userEvent.click(screen.getByLabelText('Increase tickets'));
    await userEvent.click(screen.getByLabelText('Increase tickets'));
    expect(screen.getByLabelText('Increase tickets')).toBeDisabled();
    expect(screen.getByTestId('total')).toHaveTextContent('₹300');
  });

  it('confirms with the chosen number of tickets', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByLabelText('Increase tickets'));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('closes from the cancel button', async () => {
    const { onClose } = setup();
    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }));
    expect(onClose).toHaveBeenCalled();
  });

  it('closes when escape is pressed', async () => {
    const { onClose } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('disables confirmation while a booking is in progress', () => {
    setup({ busy: true });
    expect(screen.getByRole('button', { name: /booking/i })).toBeDisabled();
  });

  it('shows a server error message', () => {
    setup({ error: 'Only 2 seats available' });
    expect(screen.getByRole('alert')).toHaveTextContent('Only 2 seats available');
  });
});
