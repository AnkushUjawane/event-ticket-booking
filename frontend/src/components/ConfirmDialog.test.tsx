import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmDialog } from './ConfirmDialog';

const setup = (props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmDialog
      title="Delete this event?"
      message="It will be removed."
      confirmLabel="Delete event"
      cancelLabel="Keep event"
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onConfirm, onCancel };
};

describe('ConfirmDialog', () => {
  it('shows the question as an accessible dialog', () => {
    setup();
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Delete this event?');
    expect(screen.getByText('It will be removed.')).toBeInTheDocument();
  });

  it('confirms', async () => {
    const { onConfirm } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Delete event' }));
    expect(onConfirm).toHaveBeenCalled();
  });

  it('cancels from the button', async () => {
    const { onCancel } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Keep event' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('cancels with escape', async () => {
    const { onCancel } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });

  it('disables confirmation while busy', () => {
    setup({ busy: true });
    expect(screen.getByRole('button', { name: /working/i })).toBeDisabled();
  });
});
