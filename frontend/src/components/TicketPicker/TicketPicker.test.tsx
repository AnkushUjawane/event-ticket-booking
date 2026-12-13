import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TicketPicker } from './TicketPicker';

describe('TicketPicker', () => {
  it('asks for one more ticket when increasing', async () => {
    const onChange = vi.fn();
    render(<TicketPicker value={2} max={5} onChange={onChange} />);
    await userEvent.click(screen.getByLabelText('Increase tickets'));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('asks for one fewer ticket when decreasing', async () => {
    const onChange = vi.fn();
    render(<TicketPicker value={3} max={5} onChange={onChange} />);
    await userEvent.click(screen.getByLabelText('Decrease tickets'));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('cannot go below one ticket', () => {
    render(<TicketPicker value={1} max={5} onChange={vi.fn()} />);
    expect(screen.getByLabelText('Decrease tickets')).toBeDisabled();
  });

  it('cannot go above the maximum', () => {
    render(<TicketPicker value={5} max={5} onChange={vi.fn()} />);
    expect(screen.getByLabelText('Increase tickets')).toBeDisabled();
  });

  it('clamps a typed value to the maximum', () => {
    const onChange = vi.fn();
    render(<TicketPicker value={1} max={5} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Number of tickets'), { target: { value: '99' } });
    expect(onChange).toHaveBeenCalledWith(5);
  });
});
