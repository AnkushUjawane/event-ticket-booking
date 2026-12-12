import { act, fireEvent, render, screen } from '@testing-library/react';
import { ToastProvider, useToast } from './Toast';

function Probe() {
  const toast = useToast();
  return (
    <>
      <button onClick={() => toast('Saved')}>show success</button>
      <button onClick={() => toast('Broke', 'error')}>show error</button>
    </>
  );
}

const setup = () =>
  render(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  );

describe('Toast', () => {
  it('shows a success message politely', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'show success' }));
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('announces errors as alerts', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'show error' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Broke');
  });

  it('can be dismissed', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'show success' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('disappears on its own after a few seconds', () => {
    vi.useFakeTimers();
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'show success' }));
    act(() => {
      vi.advanceTimersByTime(4100);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
