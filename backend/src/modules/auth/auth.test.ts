import jwt from 'jsonwebtoken';
import request from 'supertest';
import { app } from '../../app';
import { prisma } from '../../db';
import { resetDb } from '../../testing/helpers';

const credentials = { name: 'Asha', email: 'asha@example.com', password: 'Password123' };

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe('POST /api/auth/register', () => {
  it('creates a user without exposing the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(credentials);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('stores a hashed password, never plain text', async () => {
    await request(app).post('/api/auth/register').send(credentials);
    const user = await prisma.user.findUniqueOrThrow({ where: { email: credentials.email } });
    expect(user.passwordHash).not.toBe(credentials.password);
    expect(user.passwordHash.length).toBeGreaterThan(20);
  });

  it('normalises the email to lower case', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...credentials, email: 'ASHA@Example.com' });
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(credentials);
    const res = await request(app).post('/api/auth/register').send(credentials);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it.each([
    ['empty name', { name: '' }],
    ['invalid email', { email: 'not-an-email' }],
    ['short password', { password: '123' }],
    ['missing password', { password: undefined }],
  ])('rejects invalid input: %s', async (_label, override) => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...credentials, ...override });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it('ignores a client supplied role so nobody can self-promote to admin', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...credentials, role: 'ADMIN' });
    expect(res.body.user.role).toBe('USER');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app).post('/api/auth/register').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(credentials);
  });

  it('returns a JWT and the user for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });
    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.email).toBe(credentials.email);
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('puts the user id and role in the token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });
    const payload = jwt.decode(res.body.token) as { sub: string; role: string };
    expect(payload.sub).toBe(res.body.user.id);
    expect(payload.role).toBe('USER');
  });

  it('is case-insensitive for the email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.com', password: credentials.password });
    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'wrong-password' });
    expect(res.status).toBe(401);
  });

  it('gives the same message for an unknown email so accounts cannot be enumerated', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'Password123' });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.error).toBe(wrongPassword.body.error);
  });

  it('rejects a missing body with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  const login = async () => {
    await request(app).post('/api/auth/register').send(credentials);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });
    return res.body as { token: string; user: { id: string } };
  };

  it('returns the current user for a valid token', async () => {
    const { token } = await login();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(credentials.email);
  });

  it('rejects a missing token with 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });

  it('rejects a malformed token with 401', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with a different secret', async () => {
    const { user } = await login();
    const forged = jwt.sign({ role: 'ADMIN' }, 'another-secret', { subject: user.id });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token with 401', async () => {
    const { user } = await login();
    const expired = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET as string, { subject: user.id, expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('rejects a valid token whose user no longer exists', async () => {
    const { token } = await login();
    await prisma.user.deleteMany();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});
