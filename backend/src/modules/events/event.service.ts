import { Prisma } from '@prisma/client';
import { prisma } from '../../db';
import { conflict, notFound } from '../../shared/errors';
import { isPrismaError } from '../../shared/prismaErrors';
import type { CreateEventInput, SearchFilters, UpdateEventInput } from './event.schemas';
import { serializeEvent } from './event.serializer';

const DUPLICATE_CODE_MESSAGE = 'Event code already exists. Please choose a unique event code.';

export async function createEvent(input: CreateEventInput) {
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

export async function searchEvents(filters: SearchFilters) {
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

export async function updateEvent(id: string, input: UpdateEventInput) {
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
    if (isPrismaError(e, 'P2003')) throw conflict('Event has bookings and cannot be deleted');
    throw e;
  }
}

export async function addSeats(id: string, seats: number) {
  try {
    return serializeEvent(await prisma.event.update({ where: { id }, data: { seatsAvailable: { increment: seats } } }));
  } catch (e) {
    if (isPrismaError(e, 'P2025')) throw notFound('Event not found');
    throw e;
  }
}
