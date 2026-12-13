import { ChangeEvent, FormEvent, useState } from 'react';
import {
  emptyEventForm,
  EVENT_CATEGORIES,
  toFormValues,
  validateEventForm,
  type EventFormErrors,
  type EventFormValues,
} from '../../lib/eventForm';
import type { EventItem } from '../../types';

interface Props {
  event: EventItem | null;
  busy: boolean;
  error: string;
  onSubmit: (values: EventFormValues) => void;
  onCancel: () => void;
}

export function EventForm({ event, busy, error, onSubmit, onCancel }: Props) {
  const mode = event ? 'edit' : 'create';
  const [values, setValues] = useState<EventFormValues>(event ? toFormValues(event) : emptyEventForm);
  const [errors, setErrors] = useState<EventFormErrors>({});

  const change = (key: keyof EventFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setValues((current) => ({ ...current, [key]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateEventForm(values, mode);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(values);
  };

  const field = (
    key: keyof EventFormValues,
    label: string,
    type = 'text',
    extra: Record<string, string | number> = {},
  ) => (
    <div>
      <label htmlFor={`event-${key}`} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <input
        id={`event-${key}`}
        type={type}
        value={values[key]}
        onChange={change(key)}
        aria-invalid={Boolean(errors[key])}
        className="input"
        {...extra}
      />
      {errors[key] && <p className="mt-1 text-xs text-rose-600">{errors[key]}</p>}
    </div>
  );

  return (
    <form noValidate onSubmit={submit} className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-lg">
      <h2 className="text-lg font-bold text-slate-900">{event ? 'Edit event' : 'New event'}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {field('code', 'Event code')}
        {field('name', 'Name')}
        {field('venue', 'Venue')}
        <div>
          <label htmlFor="event-category" className="mb-1.5 block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="event-category"
            value={values.category}
            onChange={change('category')}
            className="input capitalize"
          >
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        {field('startsAt', 'Date and time', 'datetime-local')}
        {field('price', 'Price', 'number', { min: 0, step: '0.01' })}
        {!event && field('seatsAvailable', 'Seats', 'number', { min: 0, step: '1' })}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving…' : event ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  );
}
