import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBanner } from './ErrorBanner';

describe('ErrorBanner', () => {
  it('announces the message as an alert', () => {
    render(<ErrorBanner message="Database is down" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Database is down');
  });

  it('offers a retry button that calls the handler', async () => {
    const onRetry = vi.fn();
    render(<ErrorBanner message="Database is down" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has no retry button when there is nothing to retry', () => {
    render(<ErrorBanner message="Database is down" />);
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('accepts extra classes for spacing', () => {
    render(<ErrorBanner message="x" className="mt-6" />);
    expect(screen.getByRole('alert')).toHaveClass('mt-6');
  });
});
