import request from 'supertest';
import { app } from '../../app';
import { prisma } from '../../db';
import { auth, createEvent, makeUser, resetDb } from '../../testing/helpers';

let admin: { token: string; id: string };
let alice: { token: string; id: string };
let bob: { token: string; id: string };

beforeEach(async () => {
  await resetDb();
  admin = await makeUser('ADMIN');
  alice = await makeUser();
  bob = await makeUser();
});

afterAll(() => prisma.$disconnect());

const book = (token: string, eventId: string, body: unknown) =>
  request(app)
    .post(`/api/events/${eventId}/book`)
    .set(auth(token))
    .send(body as object);

const cancel = (token: string, bookingId: string) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

const addSeats = (token: string, eventId: string, body: unknown) =>
  request(app)
    .post(`/api/events/${eventId}/add-seats`)
    .set(auth(token))
    .send(body as object);

const seatsOf = async (eventId: string) =>
  (await prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

describe('POST /api/events/:id/book', () => {
  it('books tickets, reduces seats and stores a complete booking record', async () => {
    const event = await createEvent(admin.token, { price: 25.5, seatsAvailable: 10 });
    const before = Date.now();
    const res = await book(alice.token, event.id, { tickets: 3 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ userId: alice.id, eventId: event.id, tickets: 3, status: 'CONFIRMED' });
    expect(res.body.totalPrice).toBeCloseTo(76.5);
    expect(new Date(res.body.bookedAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(res.body.event.name).toBe('Rock Night');
    expect(await seatsOf(event.id)).toBe(7);
    expect(await prisma.booking.count()).toBe(1);
  });

  it('requires authentication', async () => {
    const event = await createEvent(admin.token);
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it.each([[0], [-2], [1.5], ['2'], [null], [undefined]])(
    'rejects a ticket count of %p and leaves seats unchanged',
    async (tickets) => {
      const event = await createEvent(admin.token, { seatsAvailable: 5 });
      const res = await book(alice.token, event.id, { tickets });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/tickets/i);
      expect(await seatsOf(event.id)).toBe(5);
      expect(await prisma.booking.count()).toBe(0);
    },
  );

  it('rejects more tickets than seats available with a clear error', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 2 });
    const res = await book(alice.token, event.id, { tickets: 3 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/only 2 seats/i);
    expect(await seatsOf(event.id)).toBe(2);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('allows booking exactly the remaining seats and then reports sold out', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 2 });
    expect((await book(alice.token, event.id, { tickets: 2 })).status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
    const res = await book(bob.token, event.id, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/sold out/i);
  });

  it('rejects booking an event that has already started', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 10 });
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now() - 1000) } });
    const res = await book(alice.token, event.id, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await book(alice.token, 'does-not-exist', { tickets: 1 });
    expect(res.status).toBe(404);
  });

  it('stores the price at booking time even if the event price changes later', async () => {
    const event = await createEvent(admin.token, { price: 40 });
    await book(alice.token, event.id, { tickets: 2 });
    await request(app).put(`/api/events/${event.id}`).set(auth(admin.token)).send({ price: 999 });
    const mine = await request(app).get('/api/bookings/me').set(auth(alice.token));
    expect(mine.body[0].totalPrice).toBe(80);
  });

  it('never oversells under concurrent requests', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 3 });
    const results = await Promise.all(Array.from({ length: 8 }, () => book(alice.token, event.id, { tickets: 1 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(3);
    expect(results.filter((r) => r.status === 409)).toHaveLength(5);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await prisma.booking.count()).toBe(3);
  });

  it('never oversells with concurrent multi-ticket requests', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 5 });
    const results = await Promise.all(Array.from({ length: 6 }, () => book(bob.token, event.id, { tickets: 2 })));
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(await seatsOf(event.id)).toBe(1);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 10 });
    const res = await addSeats(admin.token, event.id, { seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(60);
    expect(await seatsOf(event.id)).toBe(60);
  });

  it('forbids normal users', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 10 });
    const res = await addSeats(alice.token, event.id, { seats: 5 });
    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it.each([[0], [-5], [2.5], ['x'], [undefined]])('rejects seats value %p', async (seats) => {
    const event = await createEvent(admin.token, { seatsAvailable: 10 });
    const res = await addSeats(admin.token, event.id, { seats });
    expect(res.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    expect((await addSeats(admin.token, 'does-not-exist', { seats: 5 })).status).toBe(404);
  });

  it('does not lose seats when additions happen at the same time', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 0 });
    await Promise.all(Array.from({ length: 5 }, () => addSeats(admin.token, event.id, { seats: 10 })));
    expect(await seatsOf(event.id)).toBe(50);
  });

  it('makes a sold out event bookable again', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 1 });
    await book(alice.token, event.id, { tickets: 1 });
    expect((await book(bob.token, event.id, { tickets: 1 })).status).toBe(409);
    await addSeats(admin.token, event.id, { seats: 2 });
    expect((await book(bob.token, event.id, { tickets: 2 })).status).toBe(201);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only the logged-in user bookings with event details, newest first', async () => {
    const event = await createEvent(admin.token);
    await book(alice.token, event.id, { tickets: 1 });
    await book(bob.token, event.id, { tickets: 2 });
    await book(alice.token, event.id, { tickets: 3 });
    const res = await request(app).get('/api/bookings/me').set(auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([3, 1]);
    expect(res.body[0].event).toMatchObject({ name: 'Rock Night', venue: 'City Arena' });
    expect(res.body[0].canCancel).toBe(true);
  });

  it('returns an empty list for a user with no bookings', async () => {
    const res = await request(app).get('/api/bookings/me').set(auth(alice.token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('marks bookings as not cancellable once the event has started', async () => {
    const event = await createEvent(admin.token);
    await book(alice.token, event.id, { tickets: 1 });
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now() - 1000) } });
    const res = await request(app).get('/api/bookings/me').set(auth(alice.token));
    expect(res.body[0].canCancel).toBe(false);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const makeBooking = async (tickets = 2) => {
    const event = await createEvent(admin.token, { seatsAvailable: 10 });
    const res = await book(alice.token, event.id, { tickets });
    return { event, booking: res.body as { id: string } };
  };

  it('cancels the booking and returns the tickets to the seats available', async () => {
    const { event, booking } = await makeBooking(4);
    expect(await seatsOf(event.id)).toBe(6);
    const res = await cancel(alice.token, booking.id);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('CANCELLED');
    expect(res.body.cancelledAt).toBeTruthy();
    expect(res.body.canCancel).toBe(false);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('requires authentication', async () => {
    const { booking } = await makeBooking();
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`)).status).toBe(401);
  });

  it('lets only the owner cancel, and leaves seats alone otherwise', async () => {
    const { event, booking } = await makeBooking();
    expect((await cancel(bob.token, booking.id)).status).toBe(403);
    expect((await cancel(admin.token, booking.id)).status).toBe(403);
    expect(await seatsOf(event.id)).toBe(8);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe('CONFIRMED');
  });

  it('cannot be cancelled twice and returns seats only once', async () => {
    const { event, booking } = await makeBooking();
    expect((await cancel(alice.token, booking.id)).status).toBe(200);
    const second = await cancel(alice.token, booking.id);
    expect(second.status).toBe(409);
    expect(second.body.error).toMatch(/already cancelled/i);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns seats exactly once when cancelled twice in parallel', async () => {
    const { event, booking } = await makeBooking(3);
    const results = await Promise.all([cancel(alice.token, booking.id), cancel(alice.token, booking.id)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    const { event, booking } = await makeBooking();
    await prisma.event.update({ where: { id: event.id }, data: { startsAt: new Date(Date.now() - 1000) } });
    const res = await cancel(alice.token, booking.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already started/i);
    expect(await seatsOf(event.id)).toBe(8);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe('CONFIRMED');
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel(alice.token, 'does-not-exist')).status).toBe(404);
  });

  it('frees seats that another user can then book', async () => {
    const event = await createEvent(admin.token, { seatsAvailable: 2 });
    const first = await book(alice.token, event.id, { tickets: 2 });
    expect((await book(bob.token, event.id, { tickets: 1 })).status).toBe(409);
    await cancel(alice.token, first.body.id);
    expect((await book(bob.token, event.id, { tickets: 2 })).status).toBe(201);
  });

  it('keeps the cancelled booking in the history with the cancelled status', async () => {
    const { booking } = await makeBooking();
    await cancel(alice.token, booking.id);
    const res = await request(app).get('/api/bookings/me').set(auth(alice.token));
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ id: booking.id, status: 'CANCELLED', canCancel: false });
  });
});
