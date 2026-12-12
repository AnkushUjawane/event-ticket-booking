import { makeEvent } from '../testUtils';
import { canBookEvent, getEventStatus } from './eventStatus';
import { formatDateTime, formatPrice } from './format';
import { clampTickets } from './tickets';

describe('formatPrice', () => {
  it('formats whole rupee amounts without decimals', () => {
    expect(formatPrice(1800)).toBe('₹1,800');
  });

  it('keeps two decimals for fractional amounts', () => {
    expect(formatPrice(25.5)).toBe('₹25.50');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('₹0');
  });
});

describe('formatDateTime', () => {
  it('shows day, month, year and time', () => {
    const iso = new Date(2027, 0, 15, 19, 30).toISOString();
    const text = formatDateTime(iso);
    expect(text).toMatch(/15 Jan 2027/);
    expect(text).toMatch(/7:30\s?pm/i);
  });
});

describe('getEventStatus', () => {
  const now = new Date('2027-01-01T10:00:00Z');
  const at = (startsAt: string, seatsAvailable: number) => makeEvent({ startsAt, seatsAvailable });

  it('is started once the start time has passed', () => {
    expect(getEventStatus(at('2027-01-01T09:59:59Z', 50), now)).toBe('started');
  });

  it('is started exactly at the start time', () => {
    expect(getEventStatus(at('2027-01-01T10:00:00Z', 50), now)).toBe('started');
  });

  it('prefers started over sold out', () => {
    expect(getEventStatus(at('2026-12-31T10:00:00Z', 0), now)).toBe('started');
  });

  it('is sold out with no seats left', () => {
    expect(getEventStatus(at('2027-02-01T10:00:00Z', 0), now)).toBe('sold-out');
  });

  it('is low with ten seats or fewer', () => {
    expect(getEventStatus(at('2027-02-01T10:00:00Z', 10), now)).toBe('low');
    expect(getEventStatus(at('2027-02-01T10:00:00Z', 1), now)).toBe('low');
  });

  it('is available with more than ten seats', () => {
    expect(getEventStatus(at('2027-02-01T10:00:00Z', 11), now)).toBe('available');
  });
});

describe('canBookEvent', () => {
  it.each([
    ['available', true],
    ['low', true],
    ['sold-out', false],
    ['started', false],
  ] as const)('%s -> %s', (status, expected) => {
    expect(canBookEvent(status)).toBe(expected);
  });
});

describe('clampTickets', () => {
  it.each([
    [3, 5, 3],
    [0, 5, 1],
    [-4, 5, 1],
    [99, 5, 5],
    [2.7, 5, 2],
    [Number.NaN, 5, 1],
    [3, 0, 1],
  ])('clamp(%p, max %p) = %p', (value, max, expected) => {
    expect(clampTickets(value, max)).toBe(expected);
  });
});
