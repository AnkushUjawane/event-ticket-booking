import request from 'supertest';
import { app } from '../../app';
import { prisma } from '../../db';
import { auth, createEvent, eventPayload, futureDate, makeUser, resetDb } from '../../testing/helpers';

let admin: { token: string; id: string };
let user: { token: string; id: string };

beforeEach(async () => {
  await resetDb();
  admin = await makeUser('ADMIN');
  user = await makeUser('USER');
});

afterAll(() => prisma.$disconnect());

describe('authentication on event routes', () => {
  it.each([
    ['GET', '/api/events'],
    ['GET', '/api/events/search'],
    ['POST', '/api/events'],
    ['PUT', '/api/events/some-id'],
    ['DELETE', '/api/events/some-id'],
  ])('%s %s requires a token', async (method, path) => {
    const res = await request(app)[method.toLowerCase() as 'get'](path);
    expect(res.status).toBe(401);
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event with every required field', async () => {
    const res = await request(app).post('/api/events').set(auth(admin.token)).send(eventPayload());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: 'EVT-001',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      seatsAvailable: 10,
    });
    expect(res.body.id).toBeDefined();
    expect(res.body.price).toBe(50);
    expect(new Date(res.body.startsAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('forbids normal users with 403', async () => {
    const res = await request(app).post('/api/events').set(auth(user.token)).send(eventPayload());
    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects a duplicate event code with a clear 409 error', async () => {
    await createEvent(admin.token);
    const res = await request(app)
      .post('/api/events')
      .set(auth(admin.token))
      .send(eventPayload({ name: 'Another show' }));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code/i);
    expect(await prisma.event.count()).toBe(1);
  });

  it('normalises the category to lower case', async () => {
    const res = await request(app)
      .post('/api/events')
      .set(auth(admin.token))
      .send(eventPayload({ category: 'Concert' }));
    expect(res.body.category).toBe('concert');
  });

  it.each([
    ['missing code', { code: undefined }],
    ['blank name', { name: '   ' }],
    ['missing venue', { venue: undefined }],
    ['missing category', { category: undefined }],
    ['negative price', { price: -1 }],
    ['price as text', { price: 'free' }],
    ['price too large', { price: 1e12 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['fractional seats', { seatsAvailable: 2.5 }],
    ['missing date', { startsAt: undefined }],
    ['invalid date', { startsAt: 'not-a-date' }],
    ['date in the past', { startsAt: new Date(Date.now() - 86400000).toISOString() }],
  ])('rejects invalid input: %s', async (_label, overrides) => {
    const res = await request(app).post('/api/events').set(auth(admin.token)).send(eventPayload(overrides));
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(await prisma.event.count()).toBe(0);
  });
});

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first, with numeric prices', async () => {
    await createEvent(admin.token, { code: 'LATER', startsAt: futureDate(10) });
    await createEvent(admin.token, { code: 'SOON', startsAt: futureDate(2) });
    await prisma.event.create({
      data: {
        code: 'OLD',
        name: 'Old show',
        venue: 'Somewhere',
        category: 'sports',
        startsAt: new Date(Date.now() - 86400000),
        price: 5,
        seatsAvailable: 5,
      },
    });
    const res = await request(app).get('/api/events').set(auth(user.token));
    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
    expect(typeof res.body[0].price).toBe('number');
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const res = await request(app).get('/api/events').set(auth(user.token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent(admin.token, {
      code: 'C1',
      name: 'Jazz Evening',
      venue: 'Blue Hall',
      category: 'concert',
      price: 30,
      startsAt: futureDate(3),
    });
    await createEvent(admin.token, {
      code: 'C2',
      name: 'Tech Summit',
      venue: 'Expo Center',
      category: 'conference',
      price: 200,
      startsAt: futureDate(20),
    });
    await createEvent(admin.token, {
      code: 'C3',
      name: 'Cup Final',
      venue: 'Blue Stadium',
      category: 'sports',
      price: 80,
      startsAt: futureDate(10),
    });
    await prisma.event.create({
      data: {
        code: 'OLD',
        name: 'Jazz Yesterday',
        venue: 'Blue Hall',
        category: 'concert',
        startsAt: new Date(Date.now() - 86400000),
        price: 10,
        seatsAvailable: 5,
      },
    });
  });

  const searchCodes = async (query: string) => {
    const res = await request(app).get(`/api/events/search${query}`).set(auth(user.token));
    const codes = Array.isArray(res.body) ? res.body.map((e: { code: string }) => e.code).sort() : [];
    return { status: res.status, codes };
  };

  it('returns all upcoming events when no filter is given', async () => {
    expect(await searchCodes('')).toEqual({ status: 200, codes: ['C1', 'C2', 'C3'] });
  });

  it('matches names case-insensitively and partially', async () => {
    expect((await searchCodes('?name=JAZZ')).codes).toEqual(['C1']);
  });

  it('matches venues partially', async () => {
    expect((await searchCodes('?venue=blue')).codes).toEqual(['C1', 'C3']);
  });

  it('filters by category case-insensitively', async () => {
    expect((await searchCodes('?category=CONFERENCE')).codes).toEqual(['C2']);
  });

  it('filters by an inclusive price range', async () => {
    expect((await searchCodes('?minPrice=30&maxPrice=80')).codes).toEqual(['C1', 'C3']);
  });

  it('supports a minimum price on its own', async () => {
    expect((await searchCodes('?minPrice=100')).codes).toEqual(['C2']);
  });

  it('filters by date range', async () => {
    const from = encodeURIComponent(futureDate(5));
    const to = encodeURIComponent(futureDate(15));
    expect((await searchCodes(`?from=${from}&to=${to}`)).codes).toEqual(['C3']);
  });

  it('never returns past events, even when from is in the past', async () => {
    const from = encodeURIComponent(new Date(Date.now() - 30 * 86400000).toISOString());
    expect((await searchCodes(`?from=${from}&name=jazz`)).codes).toEqual(['C1']);
  });

  it('combines several filters', async () => {
    expect((await searchCodes('?venue=blue&category=sports&maxPrice=100')).codes).toEqual(['C3']);
  });

  it('returns an empty list when nothing matches', async () => {
    expect(await searchCodes('?name=zzz')).toEqual({ status: 200, codes: [] });
  });

  it.each([
    ['non-numeric minPrice', '?minPrice=abc'],
    ['negative maxPrice', '?maxPrice=-5'],
    ['minPrice above maxPrice', '?minPrice=100&maxPrice=10'],
    ['invalid from date', '?from=yesterday-ish'],
    ['from after to', `?from=${encodeURIComponent(futureDate(9))}&to=${encodeURIComponent(futureDate(2))}`],
  ])('rejects %s with 400', async (_label, query) => {
    expect((await searchCodes(query)).status).toBe(400);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update event details', async () => {
    const event = await createEvent(admin.token);
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(admin.token))
      .send({ name: 'Renamed', price: 75, venue: 'New Arena' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: 'Renamed', price: 75, venue: 'New Arena', code: 'EVT-001' });
  });

  it('forbids normal users', async () => {
    const event = await createEvent(admin.token);
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(user.token)).send({ name: 'Hacked' });
    expect(res.status).toBe(403);
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).name).toBe('Rock Night');
  });

  it('rejects changing the code to one that already exists', async () => {
    await createEvent(admin.token, { code: 'TAKEN' });
    const event = await createEvent(admin.token, { code: 'MINE' });
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin.token)).send({ code: 'TAKEN' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/event code/i);
  });

  it('allows an update that keeps the same code', async () => {
    const event = await createEvent(admin.token, { code: 'SAME' });
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(admin.token))
      .send({ code: 'SAME', name: 'Edited' });
    expect(res.status).toBe(200);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).put('/api/events/does-not-exist').set(auth(admin.token)).send({ name: 'x' });
    expect(res.status).toBe(404);
  });

  it.each([
    ['empty body', {}],
    ['negative price', { price: -1 }],
    ['negative seats', { seatsAvailable: -1 }],
    ['blank name', { name: '' }],
    ['date in the past', { startsAt: new Date(Date.now() - 86400000).toISOString() }],
  ])('rejects invalid input: %s', async (_label, body) => {
    const event = await createEvent(admin.token);
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(admin.token)).send(body);
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event', async () => {
    const event = await createEvent(admin.token);
    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(admin.token));
    expect(res.status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });

  it('forbids normal users', async () => {
    const event = await createEvent(admin.token);
    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(user.token));
    expect(res.status).toBe(403);
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app).delete('/api/events/does-not-exist').set(auth(admin.token));
    expect(res.status).toBe(404);
  });

  it('refuses to delete an event that has bookings', async () => {
    const event = await createEvent(admin.token);
    await prisma.booking.create({ data: { userId: user.id, eventId: event.id, tickets: 1, totalPrice: 50 } });
    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(admin.token));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/bookings/i);
    expect(await prisma.event.count()).toBe(1);
  });
});
