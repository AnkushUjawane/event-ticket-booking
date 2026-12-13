import type { Event as EventRecord } from '@prisma/client';

export const serializeEvent = (event: EventRecord) => ({ ...event, price: event.price.toNumber() });
