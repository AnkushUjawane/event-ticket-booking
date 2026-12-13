import type { EventInput, EventUpdateInput } from '../../api';
import type { EventItem } from '../../types';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  price: string;
  seatsAvailable: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

export const emptyEventForm: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: EVENT_CATEGORIES[0],
  startsAt: '',
  price: '',
  seatsAvailable: '',
};

const pad = (value: number) => String(value).padStart(2, '0');

export const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const toFormValues = (event: EventItem): EventFormValues => ({
  code: event.code,
  name: event.name,
  venue: event.venue,
  category: event.category,
  startsAt: toLocalInput(event.startsAt),
  price: String(event.price),
  seatsAvailable: String(event.seatsAvailable),
});

export const validateEventForm = (
  values: EventFormValues,
  mode: 'create' | 'edit' = 'create',
  now: Date = new Date(),
): EventFormErrors => {
  const errors: EventFormErrors = {};
  if (!values.code.trim()) errors.code = 'Event code is required';
  if (!values.name.trim()) errors.name = 'Name is required';
  if (!values.venue.trim()) errors.venue = 'Venue is required';

  if (!values.startsAt) errors.startsAt = 'Pick a date and time';
  else if (new Date(values.startsAt).getTime() <= now.getTime()) errors.startsAt = 'Event must be in the future';

  const price = Number(values.price);
  if (values.price.trim() === '' || Number.isNaN(price) || price < 0) errors.price = 'Price must be 0 or more';

  if (mode === 'create') {
    const seats = Number(values.seatsAvailable);
    if (values.seatsAvailable.trim() === '' || !Number.isInteger(seats) || seats < 0) {
      errors.seatsAvailable = 'Seats must be a whole number, 0 or more';
    }
  }
  return errors;
};

export const toUpdatePayload = (values: EventFormValues): EventUpdateInput => ({
  code: values.code.trim(),
  name: values.name.trim(),
  venue: values.venue.trim(),
  category: values.category,
  startsAt: new Date(values.startsAt).toISOString(),
  price: Number(values.price),
});

export const toCreatePayload = (values: EventFormValues): EventInput => ({
  ...toUpdatePayload(values),
  seatsAvailable: Number(values.seatsAvailable),
});
