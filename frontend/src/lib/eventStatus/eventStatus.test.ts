import { makeEvent } from '../../testing/testUtils';
import { canBookEvent, getEventStatus } from './eventStatus';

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
