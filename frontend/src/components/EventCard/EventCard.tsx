import { canBookEvent, getEventStatus, type EventStatus } from '../../lib/eventStatus';
import { formatDateTime, formatPrice } from '../../lib/format';
import type { EventItem } from '../../types';

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const categoryStyle: Record<string, { icon: string; gradient: string }> = {
  concert: { icon: '🎵', gradient: 'from-fuchsia-500 to-indigo-600' },
  conference: { icon: '💼', gradient: 'from-sky-500 to-indigo-600' },
  sports: { icon: '⚽', gradient: 'from-emerald-500 to-teal-600' },
  theatre: { icon: '🎭', gradient: 'from-amber-500 to-rose-600' },
};

const fallbackStyle = { icon: '🎟️', gradient: 'from-slate-500 to-slate-700' };

const buttonLabel: Record<EventStatus, string> = {
  available: 'Book tickets',
  low: 'Book tickets',
  'sold-out': 'Sold out',
  started: 'Event started',
};

const seatsLabel = (status: EventStatus, seats: number) => {
  if (status === 'sold-out') return 'No seats left';
  if (status === 'low') return `Only ${seats} left`;
  if (status === 'started') return 'Already started';
  return `${seats} seats left`;
};

const seatsColor: Record<EventStatus, string> = {
  available: 'text-emerald-600',
  low: 'text-amber-600',
  'sold-out': 'text-rose-600',
  started: 'text-slate-500',
};

export function EventCard({ event, onBook }: Props) {
  const status = getEventStatus(event);
  const style = categoryStyle[event.category] ?? fallbackStyle;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className={`flex h-28 items-center justify-between bg-gradient-to-br ${style.gradient} px-5`}>
        <span className="text-4xl drop-shadow" aria-hidden="true">
          {style.icon}
        </span>
        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold capitalize text-white backdrop-blur">
          {event.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold leading-snug text-slate-900">{event.name}</h3>
        <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
        <p className="mt-3 text-sm font-medium text-slate-700">{formatDateTime(event.startsAt)}</p>

        <div className="mt-auto flex items-end justify-between pt-5">
          <div>
            <p className="text-2xl font-extrabold text-slate-900">{formatPrice(event.price)}</p>
            <p className={`text-xs font-semibold ${seatsColor[status]}`}>{seatsLabel(status, event.seatsAvailable)}</p>
          </div>
          <button type="button" className="btn-primary" disabled={!canBookEvent(status)} onClick={() => onBook(event)}>
            {buttonLabel[status]}
          </button>
        </div>
      </div>
    </article>
  );
}
