import { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/db';
import { HttpError } from '../src/errors';
import { asyncHandler } from '../src/middleware/asyncHandler';
import { errorHandler } from '../src/middleware/error';
import { auth, makeUser, resetDb } from './helpers';

afterAll(() => prisma.$disconnect());

const mockResponse = () => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  return res as unknown as Response & typeof res;
};

describe('error handler', () => {
  it('converts an HttpError into its status and message', () => {
    const res = mockResponse();
    errorHandler(new HttpError(418, 'teapot', { hint: 1 }), {} as Request, res, jest.fn() as NextFunction);
    expect(res.status).toHaveBeenCalledWith(418);
    expect(res.json).toHaveBeenCalledWith({ error: 'teapot', details: { hint: 1 } });
  });

  it('hides internal details of unexpected errors behind a generic 500', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = mockResponse();
    errorHandler(new Error('database password is hunter2'), {} as Request, res, jest.fn() as NextFunction);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('asyncHandler', () => {
  it('forwards a rejected promise to next', async () => {
    const failure = new Error('boom');
    const next = jest.fn();
    asyncHandler(async () => {
      throw failure;
    })({} as Request, {} as Response, next);
    await new Promise((resolve) => setImmediate(resolve));
    expect(next).toHaveBeenCalledWith(failure);
  });
});

describe('config', () => {
  it('refuses to load without a JWT secret', () => {
    const original = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
      jest.isolateModules(() => {
        expect(() => require('../src/config')).toThrow('JWT_SECRET is not set');
      });
    } finally {
      process.env.JWT_SECRET = original;
    }
  });
});

describe('request handling at the edges', () => {
  it('returns 400 for malformed JSON', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/malformed json/i);
  });

  it('returns 413 instead of 500 for an oversized body', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'x'.repeat(300 * 1024), email: 'big@example.com', password: 'Password123' });
    spy.mockRestore();
    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/too large/i);
  });

  it('returns a JSON 404 for an unknown route', async () => {
    await resetDb();
    const user = await makeUser();
    const res = await request(app).get('/api/events/some-id/unknown').set(auth(user.token));
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Route not found');
  });

  it('returns 400 when a query parameter is repeated', async () => {
    await resetDb();
    const user = await makeUser();
    const res = await request(app).get('/api/events/search?name=a&name=b').set(auth(user.token));
    expect(res.status).toBe(400);
  });
});
