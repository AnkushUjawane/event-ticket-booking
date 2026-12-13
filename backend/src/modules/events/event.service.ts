import { Event as EventRecord, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../db';
import { conflict, notFound } from '../../shared/errors';
import { isPrismaError } from '../../shared/prismaErrors';

const DUPLICATE_CODE_MESSAGE = 'Event code already exists. Please choose a unique event code.';

const startsAtField = z.coerce.date({ message: 'A valid date and time is required' });

const eventFields = {
  code: z.string({ message: 'Event code is required' }).trim().min(1, 'Event code is required').max(40, 'Event code is too long'),
  name: z.string({ message: 'Name is required' }).trim().min(1, 'Name is required'),
  venue: z.string({ message: 'Venue is required' }).trim().min(1, 'Venue is required'),
  category: z.string({ message: 'Category is required' }).trim().toLowerCase().min(1, 'Category is required'),
  price: z
    .number({ message: 'Price must be a number' })
    .min(0, 'Price cannot be negative')
    .max(99999999.99, 'Price is too large'),
  seatsAvailable: z
    .number({ message: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative')
    .max(1000000, 'Too many seats'),
  startsAt: startsAtField.refine((date) => date.getTime() > Date.now(), 'Event must start in the future'),
};

export const createEventSchema = z.object(eventFields);

export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, 'At least one field is required');

export const searchSchema = z
  .object({
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    from: z.coerce.date({ message: 'from must be a valid date' }).optional(),
    to: z.coerce.date({ message: 'to must be a valid date' }).optional(),
    minPrice: z.coerce.number({ message: 'minPrice must be a number' }).min(0, 'minPrice cannot be negative').optional(),
    maxPrice: z.coerce.number({ message: 'maxPrice must be a number' }).min(0, 'maxPrice cannot be negative').optional(),
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, 'from must not be after to')
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, 'minPrice must not exceed maxPrice');

export const serializeEvent = (event: EventRecord) => ({ ...event, price: event.price.toNumber() });

export async function createEvent(input: z.infer<typeof createEventSchema>) {
  try {
    return serializeEvent(await prisma.event.create({ data: input }));
  } catch (e) {
    if (isPrismaError(e, 'P2002')) throw conflict(DUPLICATE_CODE_MESSAGE);
    throw e;
  }
}

export async function listUpcomingEvents() {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
  });
  return events.map(serializeEvent);
}

export async function searchEvents(filters: z.infer<typeof searchSchema>) {
  const now = new Date();
  const lowerBound = filters.from && filters.from > now ? filters.from : now;
  const where: Prisma.EventWhereInput = {
    startsAt: { gte: lowerBound, ...(filters.to ? { lte: filters.to } : {}) },
    ...(filters.name ? { name: { contains: filters.name, mode: 'insensitive' } } : {}),
    ...(filters.venue ? { venue: { contains: filters.venue, mode: 'insensitive' } } : {}),
    ...(filters.category ? { category: { equals: filters.category, mode: 'insensitive' } } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? {
          price: {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
          },
        }
      : {}),
  };
  const events = await prisma.event.findMany({ where, orderBy: { startsAt: 'asc' } });
  return events.map(serializeEvent);
}

export async function updateEvent(id: string, input: z.infer<typeof updateEventSchema>) {
  try {
    return serializeEvent(await prisma.event.update({ where: { id }, data: input }));
  } catch (e) {
    if (isPrismaError(e, 'P2002')) throw conflict(DUPLICATE_CODE_MESSAGE);
    if (isPrismaError(e, 'P2025')) throw notFound('Event not found');
    throw e;
  }
}

export async function deleteEvent(id: string) {
  try {
    await prisma.event.delete({ where: { id } });
  } catch (e) {
    if (isPrismaError(e, 'P2025')) throw notFound('Event not found');
    if (isPrismaError(e, 'P2003')) {
      throw conflict('Event has bookings and cannot be deleted');
    }
    throw e;
  }
}

export const addSeatsSchema = z.object({
  seats: z
    .number({ message: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1')
    .max(1000000, 'Too many seats'),
});

export async function addSeats(id: string, seats: number) {
  try {
    return serializeEvent(await prisma.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } }));
  } catch (e) {
    if (isPrismaError(e, 'P2025')) throw notFound('Event not found');
    throw e;
  }
}
