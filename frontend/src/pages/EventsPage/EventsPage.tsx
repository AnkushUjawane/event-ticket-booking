import { FormEvent, useState } from 'react';
import { api, getErrorMessage } from '../../api';
import { BookModal } from '../../components/BookModal';
import { EventCard } from '../../components/EventCard';
import { HeroBanner } from '../../components/HeroBanner';
import { useToast } from '../../components/Toast';
import { useLoader } from '../../hooks/useLoader';
import { EVENT_CATEGORIES } from '../../lib/eventForm';
import { emptyFilters, hasActiveFilters, toSearchParams, type FilterValues } from '../../lib/filters';
import type { EventItem } from '../../types';

const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';

export function EventsPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<FilterValues>(emptyFilters);
  const [applied, setApplied] = useState<FilterValues>(emptyFilters);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [booking, setBooking] = useState({ busy: false, error: '' });

  const { data: events, loading, error, reload } = useLoader(
    () => (hasActiveFilters(applied) ? api.search(toSearchParams(applied)) : api.events()),
    [applied],
  );

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    setApplied({ ...draft });
  };

  const resetSearch = () => {
    setDraft(emptyFilters);
    setApplied(emptyFilters);
  };

  const openBooking = (event: EventItem) => {
    setBooking({ busy: false, error: '' });
    setSelected(event);
  };

  const closeBooking = () => {
    setSelected(null);
    setBooking({ busy: false, error: '' });
  };

  const confirmBooking = async (tickets: number) => {
    if (!selected) return;
    setBooking({ busy: true, error: '' });
    try {
      await api.book(selected.id, tickets);
      toast(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${selected.name}`);
      closeBooking();
      await reload();
    } catch (e) {
      const message = getErrorMessage(e);
      const fresh = await reload();
      const updated = fresh?.find((item) => item.id === selected.id);
      if (updated) {
        setSelected(updated);
        setBooking({ busy: false, error: message });
      } else {
        closeBooking();
        toast(message, 'error');
      }
    }
  };

  const textField = (key: keyof FilterValues, label: string, type = 'text') => (
    <div>
      <label htmlFor={`filter-${key}`} className={labelClass}>
        {label}
      </label>
      <input
        id={`filter-${key}`}
        type={type}
        min={type === 'number' ? 0 : undefined}
        value={draft[key]}
        onChange={(e) => setDraft((current) => ({ ...current, [key]: e.target.value }))}
        className="input"
      />
    </div>
  );

  const filtering = hasActiveFilters(applied);

  return (
    <>
      <HeroBanner />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <form onSubmit={submitSearch} aria-label="Search events" className="-mt-16 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {textField('name', 'Name')}
            {textField('venue', 'Venue')}
            <div>
              <label htmlFor="filter-category" className={labelClass}>
                Category
              </label>
              <select
                id="filter-category"
                value={draft.category}
                onChange={(e) => setDraft((current) => ({ ...current, category: e.target.value }))}
                className="input capitalize"
              >
                <option value="">All categories</option>
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            {textField('from', 'From', 'date')}
            {textField('to', 'To', 'date')}
            {textField('minPrice', 'Min price', 'number')}
            {textField('maxPrice', 'Max price', 'number')}
            <div className="flex items-end gap-2">
              <button type="submit" className="btn-primary flex-1">
                Search
              </button>
              <button type="button" className="btn-ghost" onClick={resetSearch}>
                Reset
              </button>
            </div>
          </div>
        </form>

        <div className="mb-5 mt-10 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold text-slate-900">Upcoming events</h2>
          {events && <p className="text-sm text-slate-500">{events.length} {events.length === 1 ? 'event' : 'events'}</p>}
        </div>

        {error && (
          <div role="alert" className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <p>{error}</p>
            <button type="button" className="btn-ghost" onClick={() => void reload()}>
              Try again
            </button>
          </div>
        )}

        {loading && !events && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-72 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        )}

        {events && events.length === 0 && !error && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-lg font-semibold text-slate-700">{filtering ? 'No events match your filters' : 'No upcoming events yet'}</p>
            <p className="mt-1 text-sm text-slate-500">{filtering ? 'Try widening your search.' : 'Check back soon.'}</p>
          </div>
        )}

        {events && events.length > 0 && (
          <div className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={openBooking} />
            ))}
          </div>
        )}
      </main>

      {selected && (
        <BookModal event={selected} busy={booking.busy} error={booking.error} onConfirm={confirmBooking} onClose={closeBooking} />
      )}
    </>
  );
}
