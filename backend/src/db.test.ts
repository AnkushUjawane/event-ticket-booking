import { Prisma } from '@prisma/client';
import { prisma } from './db';
import { resetDb } from './testing/helpers';

const userData = { name: 'Asha', email: 'asha@example.com', passwordHash: 'hash' };
const eventData = {
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: new Date(Date.now() + 86400000),
  price: 49.99,
  seatsAvailable: 10,
};

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('database connection', () => {
  it('connects to the test database', async () => {
    const rows = await prisma.$queryRaw<{ db: string }[]>`select current_database() as db`;
    expect(rows[0].db).toBe('ticket_test');
  });
});

describe('User', () => {
  it('defaults the role to USER', async () => {
    const user = await prisma.user.create({ data: userData });
    expect(user.role).toBe('USER');
    expect(user.id).toBeDefined();
  });

  it('enforces a unique email', async () => {
    await prisma.user.create({ data: userData });
    await expect(prisma.user.create({ data: userData })).rejects.toMatchObject({ code: 'P2002' });
  });
});

describe('Event', () => {
  it('stores price as an exact decimal', async () => {
    const event = await prisma.event.create({ data: eventData });
    expect(event.price.toString()).toBe('49.99');
  });

  it('enforces a unique event code', async () => {
    await prisma.event.create({ data: eventData });
    await expect(prisma.event.create({ data: { ...eventData, name: 'Other' } })).rejects.toMatchObject({
      code: 'P2002',
    });
  });

  it('rejects negative seats at the database level', async () => {
    await expect(prisma.event.create({ data: { ...eventData, seatsAvailable: -1 } })).rejects.toThrow();
  });

  it('rejects a negative price at the database level', async () => {
    await expect(prisma.event.create({ data: { ...eventData, price: -5 } })).rejects.toThrow();
  });
});

describe('Booking', () => {
  it('defaults to CONFIRMED and records the booking time', async () => {
    const user = await prisma.user.create({ data: userData });
    const event = await prisma.event.create({ data: eventData });
    const booking = await prisma.booking.create({
      data: { userId: user.id, eventId: event.id, tickets: 2, totalPrice: new Prisma.Decimal('99.98') },
    });
    expect(booking.status).toBe('CONFIRMED');
    expect(booking.bookedAt).toBeInstanceOf(Date);
    expect(booking.cancelledAt).toBeNull();
  });

  it('requires an existing user and event', async () => {
    await expect(
      prisma.booking.create({ data: { userId: 'nope', eventId: 'nope', tickets: 1, totalPrice: 10 } }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('rejects zero tickets at the database level', async () => {
    const user = await prisma.user.create({ data: userData });
    const event = await prisma.event.create({ data: eventData });
    await expect(
      prisma.booking.create({ data: { userId: user.id, eventId: event.id, tickets: 0, totalPrice: 0 } }),
    ).rejects.toThrow();
  });

  it('refuses to delete an event that still has bookings', async () => {
    const user = await prisma.user.create({ data: userData });
    const event = await prisma.event.create({ data: eventData });
    await prisma.booking.create({ data: { userId: user.id, eventId: event.id, tickets: 1, totalPrice: 49.99 } });
    await expect(prisma.event.delete({ where: { id: event.id } })).rejects.toMatchObject({ code: 'P2003' });
  });
});
