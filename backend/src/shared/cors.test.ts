import express from 'express';
import request from 'supertest';
import { app } from '../app';
import { corsMiddleware, parseOrigins } from './cors';

describe('parseOrigins', () => {
  it('returns no origins when nothing is configured', () => {
    expect(parseOrigins(undefined)).toEqual([]);
    expect(parseOrigins('')).toEqual([]);
    expect(parseOrigins('  ,  ')).toEqual([]);
  });

  it('splits a comma separated list and trims each entry', () => {
    expect(parseOrigins(' https://a.example , https://b.example ')).toEqual(['https://a.example', 'https://b.example']);
  });

  it('removes trailing slashes so entries match the browser Origin header', () => {
    expect(parseOrigins('https://a.example/')).toEqual(['https://a.example']);
  });
});

const appWith = (origins: string[]) => {
  const instance = express();
  instance.use(corsMiddleware(origins));
  instance.get('/ping', (_req, res) => res.json({ ok: true }));
  return instance;
};

describe('corsMiddleware', () => {
  it('adds no CORS headers when no origins are configured', async () => {
    const res = await request(appWith([])).get('/ping').set('Origin', 'https://evil.example');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows a configured origin', async () => {
    const res = await request(appWith(['https://app.example']))
      .get('/ping')
      .set('Origin', 'https://app.example');
    expect(res.headers['access-control-allow-origin']).toBe('https://app.example');
  });

  it('does not allow an origin that is not configured', async () => {
    const res = await request(appWith(['https://app.example']))
      .get('/ping')
      .set('Origin', 'https://evil.example');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('answers preflight requests for a configured origin', async () => {
    const res = await request(appWith(['https://app.example']))
      .options('/ping')
      .set('Origin', 'https://app.example')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://app.example');
    expect(res.headers['access-control-allow-methods']).toMatch(/POST/);
  });
});

describe('the application', () => {
  it('sends no CORS headers unless origins are configured', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
