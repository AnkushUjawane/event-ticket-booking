import { parseOrigins } from './shared/cors';

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error('JWT_SECRET is not set');
}

export const config = {
  jwtSecret,
  jwtExpiresIn: '1d',
  bcryptRounds: process.env.NODE_ENV === 'test' ? 4 : 10,
  corsOrigins: parseOrigins(process.env.CORS_ORIGIN),
};
