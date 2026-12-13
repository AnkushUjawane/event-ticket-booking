import request from 'supertest';
import { app } from '../app';
import { prisma } from '../db';

export const resetDb = async () => {
  await prisma.$executeRawUnsafe('TRUNCATE "Booking","Event","User" RESTART IDENTITY CASCADE');
};

let counter = 0;

export const makeUser = async (role: 'USER' | 'ADMIN' = 'USER') => {
  counter += 1;
  const email = `user${counter}@example.com`;
  const password = 'Password123';
  await request(app)
    .post('/api/auth/register')
    .send({ name: `User ${counter}`, email, password });
  if (role === 'ADMIN') {
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  }
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.token as string, id: res.body.user.id as string, email };
};

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export const futureDate = (days = 7) => new Date(Date.now() + days * 86400000).toISOString();

export const eventPayload = (overrides: Record<string, unknown> = {}) => ({
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  startsAt: futureDate(),
  price: 50,
  seatsAvailable: 10,
  ...overrides,
});

export const createEvent = async (adminToken: string, overrides: Record<string, unknown> = {}) => {
  const res = await request(app).post('/api/events').set(auth(adminToken)).send(eventPayload(overrides));
  return res.body as { id: string; code: string };
};
