import { useState } from 'react';
import { api, getErrorMessage } from '../../api';
import { AddSeatsDialog } from '../../components/AddSeatsDialog';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EventForm } from '../../components/EventForm';
import { PageSpinner } from '../../components/PageSpinner';
import { useToast } from '../../components/Toast';
import { ErrorBanner } from '../../components/ErrorBanner';
import { useLoader } from '../../hooks/useLoader';
import { toCreatePayload, toUpdatePayload, type EventFormValues } from '../../lib/eventForm';
import { formatDateTime, formatPrice } from '../../lib/format';
import type { EventItem } from '../../types';

const actionButton = 'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition';

export function AdminPage() {
  const toast = useToast();
  const { data: events, loading, error, reload } = useLoader(() => api.events(), []);
  const [formTarget, setFormTarget] = useState<EventItem | 'new' | null>(null);
  const [saving, setSaving] = useState({ busy: false, error: '' });
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [seatsState, setSeatsState] = useState({ busy: false, error: '' });
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openForm = (target: EventItem | 'new') => {
    setSaving({ busy: false, error: '' });
    setFormTarget(target);
  };

  const save = async (values: EventFormValues) => {
    const editing = formTarget !== 'new' && formTarget !== null ? formTarget : null;
    setSaving({ busy: true, error: '' });
    try {
      if (editing) {
        await api.updateEvent(editing.id, toUpdatePayload(values));
        toast(`Saved changes to ${values.name.trim()}`);
      } else {
        await api.createEvent(toCreatePayload(values));
        toast(`Event created: ${values.name.trim()}`);
      }
      setFormTarget(null);
      setSaving({ busy: false, error: '' });
      await reload();
    } catch (e) {
      setSaving({ busy: false, error: getErrorMessage(e) });
    }
  };

  const addSeats = async (seats: number) => {
    if (!seatsTarget) return;
    setSeatsState({ busy: true, error: '' });
    try {
      await api.addSeats(seatsTarget.id, seats);
      toast(`Added ${seats} seats to ${seatsTarget.name}`);
      setSeatsTarget(null);
      setSeatsState({ busy: false, error: '' });
      await reload();
    } catch (e) {
      setSeatsState({ busy: false, error: getErrorMessage(e) });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteEvent(deleteTarget.id);
      toast(`Deleted ${deleteTarget.name}`);
    } catch (e) {
      toast(getErrorMessage(e), 'error');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
      await reload();
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-slate-900">Manage events</h1>
        <button type="button" className="btn-primary" onClick={() => openForm('new')}>
          Add event
        </button>
      </div>

      {formTarget && (
        <div className="mt-6">
          <EventForm
            key={formTarget === 'new' ? 'new' : formTarget.id}
            event={formTarget === 'new' ? null : formTarget}
            busy={saving.busy}
            error={saving.error}
            onSubmit={save}
            onCancel={() => setFormTarget(null)}
          />
        </div>
      )}

      {loading && !events && <PageSpinner />}

      {error && <ErrorBanner message={error} className="mt-6" onRetry={() => void reload()} />}

      {events && events.length === 0 && !error && (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-lg font-semibold text-slate-700">No upcoming events</p>
          <p className="mt-1 text-sm text-slate-500">Use Add event to create the first one.</p>
        </div>
      )}

      {events && events.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats left</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">{event.code}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{event.name}</p>
                    <p className="text-xs text-slate-500">
                      {event.venue} · <span className="capitalize">{event.category}</span>
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(event.startsAt)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{formatPrice(event.price)}</td>
                  <td className="px-4 py-3 text-slate-800">{event.seatsAvailable}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        aria-label={`Edit ${event.name}`}
                        className={`${actionButton} text-indigo-700 hover:bg-indigo-50`}
                        onClick={() => openForm(event)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Add seats to ${event.name}`}
                        className={`${actionButton} text-emerald-700 hover:bg-emerald-50`}
                        onClick={() => {
                          setSeatsState({ busy: false, error: '' });
                          setSeatsTarget(event);
                        }}
                      >
                        + Seats
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${event.name}`}
                        className={`${actionButton} text-rose-700 hover:bg-rose-50`}
                        onClick={() => setDeleteTarget(event)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {seatsTarget && (
        <AddSeatsDialog
          event={seatsTarget}
          busy={seatsState.busy}
          error={seatsState.error}
          onSubmit={addSeats}
          onClose={() => setSeatsTarget(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this event?"
          message={`${deleteTarget.name} will be permanently removed.`}
          confirmLabel="Delete event"
          cancelLabel="Keep event"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </main>
  );
}
