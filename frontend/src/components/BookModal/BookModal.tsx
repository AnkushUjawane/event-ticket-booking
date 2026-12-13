import { useState } from 'react';
import { useEscape } from '../../hooks/useEscape';
import { formatDateTime, formatPrice } from '../../lib/format';
import { clampTickets } from '../../lib/tickets';
import type { EventItem } from '../../types';
import { TicketPicker } from '../TicketPicker';

interface Props {
  event: EventItem;
  busy?: boolean;
  error?: string;
  onConfirm: (tickets: number) => void;
  onClose: () => void;
}

export function BookModal({ event, busy = false, error, onConfirm, onClose }: Props) {
  const [tickets, setTickets] = useState(1);
  const count = clampTickets(tickets, event.seatsAvailable);
  const soldOut = event.seatsAvailable < 1;

  useEscape(onClose);

  const total = Math.round(event.price * count * 100) / 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="book-title" className="text-xl font-bold text-slate-900">
          {event.name}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {event.venue} · {formatDateTime(event.startsAt)}
        </p>

        <div className="mt-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700">Tickets</p>
            <p className="text-xs text-slate-500">
              {formatPrice(event.price)} each · {event.seatsAvailable} left
            </p>
          </div>
          <TicketPicker value={count} max={event.seatsAvailable} onChange={setTickets} />
        </div>

        <div className="mt-6 flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3">
          <span className="text-sm font-medium text-indigo-900">Total</span>
          <span data-testid="total" className="text-xl font-bold text-indigo-700">
            {formatPrice(total)}
          </span>
        </div>

        {soldOut && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">No seats left</p>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={busy || soldOut}
            onClick={() => onConfirm(count)}
          >
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
