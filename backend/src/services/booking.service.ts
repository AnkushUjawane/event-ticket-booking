import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../db';
import { conflict, forbidden, notFound } from '../errors';
import { serializeEvent } from './event.service';

const TICKETS_MESSAGE = 'Tickets must be a whole number of at least 1';

export const bookSchema = z.object({
  tickets: z.number({ message: TICKETS_MESSAGE }).int(TICKETS_MESSAGE).min(1, TICKETS_MESSAGE),
});

type BookingWithEvent = Prisma.BookingGetPayload<{ include: { event: true } }>;

const serializeBooking = (booking: BookingWithEvent) => ({
  ...booking,
  totalPrice: booking.totalPrice.toNumber(),
  event: serializeEvent(booking.event),
  canCancel: booking.status === 'CONFIRMED' && booking.event.startsAt.getTime() > Date.now(),
});

export async function bookTickets(userId: string, eventId: string, tickets: number) {
  const booking = await prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });
    if (!event) throw notFound('Event not found');
    if (event.startsAt.getTime() <= Date.now()) throw conflict('This event has already started and cannot be booked');

    const claimed = await tx.event.updateMany({
      where: { id: eventId, seatsAvailable: { gte: tickets } },
      data: { seatsAvailable: { decrement: tickets } },
    });

    if (claimed.count === 0) {
      const current = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      throw conflict(
        current.seatsAvailable === 0 ? 'Sold out: no seats available' : `Only ${current.seatsAvailable} seats available`,
      );
    }

    const locked = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
    return tx.booking.create({
      data: { userId, eventId, tickets, totalPrice: locked.price.mul(tickets) },
      include: { event: true },
    });
  });
  return serializeBooking(booking);
}

export async function listBookingsForUser(userId: string) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });
  return bookings.map(serializeBooking);
}

export async function cancelBooking(userId: string, bookingId: string) {
  const cancelled = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { event: true } });
    if (!booking) throw notFound('Booking not found');
    if (booking.userId !== userId) throw forbidden('You can only cancel your own bookings');
    if (booking.status === 'CANCELLED') throw conflict('Booking is already cancelled');
    if (booking.event.startsAt.getTime() <= Date.now()) {
      throw conflict('Event has already started, so the booking can no longer be cancelled');
    }

    const flipped = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    if (flipped.count === 0) throw conflict('Booking is already cancelled');

    await tx.event.update({
      where: { id: booking.eventId },
      data: { seatsAvailable: { increment: booking.tickets } },
    });

    return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: { event: true } });
  });
  return serializeBooking(cancelled);
}
