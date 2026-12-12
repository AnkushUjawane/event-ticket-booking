import { FormEvent, useEffect, useState } from 'react';
import type { EventItem } from '../types';

interface Props {
  event: EventItem;
  busy: boolean;
  error: string;
  onSubmit: (seats: number) => void;
  onClose: () => void;
}

export function AddSeatsDialog({ event, busy, error, onSubmit, onClose }: Props) {
  const [value, setValue] = useState('');
  const [validation, setValidation] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const seats = Number(value);
    if (value.trim() === '' || !Number.isInteger(seats) || seats < 1) {
      setValidation('Enter a whole number of at least 1');
      return;
    }
    setValidation('');
    onSubmit(seats);
  };

  const message = validation || error;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-4 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <form
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="seats-title"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 id="seats-title" className="text-lg font-bold text-slate-900">
          {`Add seats to ${event.name}`}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{event.seatsAvailable} seats available now</p>

        <label htmlFor="seats-to-add" className="mb-1.5 mt-5 block text-sm font-medium text-slate-700">
          Seats to add
        </label>
        <input id="seats-to-add" type="number" min={1} step={1} value={value} onChange={(e) => setValue(e.target.value)} className="input" />

        {message && (
          <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {message}
          </p>
        )}

        <div className="mt-6 flex gap-3">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary flex-1" disabled={busy}>
            {busy ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </div>
  );
}
