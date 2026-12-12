import type { EventItem } from './types';

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'event-1',
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  price: 100,
  seatsAvailable: 50,
  ...overrides,
});
