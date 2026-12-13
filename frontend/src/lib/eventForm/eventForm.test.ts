import type { EventFormValues } from './eventForm';
import { toCreatePayload, toFormValues, toLocalInput, toUpdatePayload, validateEventForm } from './eventForm';
import { makeEvent } from '../../testing/testUtils';

const valid: EventFormValues = {
  code: 'CON-1',
  name: 'Show',
  venue: 'Hall',
  category: 'concert',
  startsAt: '2099-03-01T19:30',
  price: '250',
  seatsAvailable: '80',
};

const now = new Date('2027-01-01T00:00:00Z');

describe('validateEventForm', () => {
  it('accepts a complete form', () => {
    expect(validateEventForm(valid, 'create', now)).toEqual({});
  });

  it.each([
    ['blank code', { code: ' ' }, 'code', 'Event code is required'],
    ['blank name', { name: '' }, 'name', 'Name is required'],
    ['blank venue', { venue: '' }, 'venue', 'Venue is required'],
    ['missing date', { startsAt: '' }, 'startsAt', 'Pick a date and time'],
    ['past date', { startsAt: '2020-01-01T10:00' }, 'startsAt', 'Event must be in the future'],
    ['blank price', { price: '' }, 'price', 'Price must be 0 or more'],
    ['negative price', { price: '-1' }, 'price', 'Price must be 0 or more'],
    ['blank seats', { seatsAvailable: '' }, 'seatsAvailable', 'Seats must be a whole number, 0 or more'],
    ['fractional seats', { seatsAvailable: '2.5' }, 'seatsAvailable', 'Seats must be a whole number, 0 or more'],
    ['negative seats', { seatsAvailable: '-3' }, 'seatsAvailable', 'Seats must be a whole number, 0 or more'],
  ])('rejects %s', (_label, override, field, message) => {
    expect(validateEventForm({ ...valid, ...override }, 'create', now)).toHaveProperty(field, message);
  });

  it('does not ask for seats when editing', () => {
    expect(validateEventForm({ ...valid, seatsAvailable: '' }, 'edit', now)).toEqual({});
  });
});

describe('payloads', () => {
  it('builds a create payload with trimmed text and numeric fields', () => {
    expect(toCreatePayload({ ...valid, code: ' CON-1 ', name: ' Show ' })).toEqual({
      code: 'CON-1',
      name: 'Show',
      venue: 'Hall',
      category: 'concert',
      startsAt: new Date('2099-03-01T19:30').toISOString(),
      price: 250,
      seatsAvailable: 80,
    });
  });

  it('never includes seats in an update payload', () => {
    expect(toUpdatePayload(valid)).not.toHaveProperty('seatsAvailable');
  });
});

describe('form values', () => {
  it('round-trips a local date and time', () => {
    expect(toLocalInput(new Date(2027, 2, 1, 19, 30).toISOString())).toBe('2027-03-01T19:30');
  });

  it('prefills the form from an event', () => {
    const event = makeEvent({ price: 99.5, seatsAvailable: 7 });
    expect(toFormValues(event)).toMatchObject({
      code: 'EVT-1',
      name: 'Rock Night',
      price: '99.5',
      seatsAvailable: '7',
    });
  });
});
