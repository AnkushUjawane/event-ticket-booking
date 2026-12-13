import cors from 'cors';
import express from 'express';
import { authenticate } from './modules/auth/auth.middleware';
import { errorHandler } from './shared/errorHandler';
import { authRouter } from './modules/auth/auth.routes';
import { bookingRouter } from './modules/bookings/booking.routes';
import { eventRouter } from './modules/events/event.routes';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', authenticate, eventRouter);
app.use('/api/bookings', authenticate, bookingRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use(errorHandler);
