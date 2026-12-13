import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getErrorMessage } from '../../api';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageSpinner } from '../../components/PageSpinner';
import { useToast } from '../../components/Toast';
import { useLoader } from '../../hooks/useLoader';
import { formatDateTime, formatPrice } from '../../lib/format';
import type { Booking } from '../../types';

const ticketsLabel = (count: number) => `${count} ticket${count === 1 ? '' : 's'}`;

function StatusBadge({ status }: { status: Booking['status'] }) {
  const confirmed = status === 'CONFIRMED';
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${confirmed ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
      {confirmed ? 'Confirmed' : 'Cancelled'}
    </span>
  );
}

export function BookingsPage() {
  const toast = useToast();
  const { data: bookings, loading, error, reload } = useLoader(() => api.myBookings(), []);
  const [target, setTarget] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmCancel = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await api.cancelBooking(target.id);
      toast(`Booking for ${target.event.name} cancelled`);
    } catch (e) {
      toast(getErrorMessage(e), 'error');
    } finally {
      setBusy(false);
      setTarget(null);
      await reload();
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-extrabold text-slate-900">My bookings</h1>

      {loading && !bookings && <PageSpinner />}

      {error && (
        <div role="alert" className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <p>{error}</p>
          <button type="button" className="btn-ghost" onClick={() => void reload()}>
            Try again
          </button>
        </div>
      )}

      {bookings && bookings.length === 0 && !error && (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-lg font-semibold text-slate-700">You have no bookings yet</p>
          <Link to="/" className="btn-primary mt-4">
            Browse events
          </Link>
        </div>
      )}

      {bookings && bookings.length > 0 && (
        <div className="mt-6 space-y-4">
          {bookings.map((booking) => (
            <article key={booking.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{booking.event.name}</h3>
                  <p className="text-sm text-slate-500">
                    {booking.event.venue} · {formatDateTime(booking.event.startsAt)}
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                <div className="text-sm text-slate-600">
                  <p className="font-semibold text-slate-800">{ticketsLabel(booking.tickets)}</p>
                  <p>Booked {formatDateTime(booking.bookedAt)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <p className="text-xl font-extrabold text-slate-900">{formatPrice(booking.totalPrice)}</p>
                  {booking.canCancel && (
                    <button type="button" className="btn-ghost" aria-label={`Cancel booking for ${booking.event.name}`} onClick={() => setTarget(booking)}>
                      Cancel
                    </button>
                  )}
                  {booking.status === 'CONFIRMED' && !booking.canCancel && (
                    <span className="text-sm font-medium text-slate-500">Event started</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {target && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${ticketsLabel(target.tickets)} for ${target.event.name} will be released.`}
          confirmLabel="Yes, cancel booking"
          cancelLabel="Keep booking"
          busy={busy}
          onConfirm={confirmCancel}
          onCancel={() => setTarget(null)}
        />
      )}
    </main>
  );
}
