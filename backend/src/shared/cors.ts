import cors from 'cors';
import type { RequestHandler } from 'express';

export const parseOrigins = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const corsMiddleware = (origins: string[]): RequestHandler =>
  origins.length === 0 ? (_req, _res, next) => next() : cors({ origin: origins });
