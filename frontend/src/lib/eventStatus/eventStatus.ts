import type { EventItem } from '../../types';

export type EventStatus = 'started' | 'sold-out' | 'low' | 'available';

const LOW_SEAT_THRESHOLD = 10;

export const getEventStatus = (
  event: Pick<EventItem, 'startsAt' | 'seatsAvailable'>,
  now: Date = new Date(),
): EventStatus => {
  if (new Date(event.startsAt).getTime() <= now.getTime()) return 'started';
  if (event.seatsAvailable <= 0) return 'sold-out';
  if (event.seatsAvailable <= LOW_SEAT_THRESHOLD) return 'low';
  return 'available';
};

export const canBookEvent = (status: EventStatus) => status === 'available' || status === 'low';
