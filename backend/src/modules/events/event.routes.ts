import { Router } from 'express';
import { asyncHandler } from '../../shared/asyncHandler';
import { requireAdmin } from '../auth/auth.middleware';
import { bookSchema } from '../bookings/booking.schemas';
import * as bookingService from '../bookings/booking.service';
import { addSeatsSchema, createEventSchema, searchSchema, updateEventSchema } from './event.schemas';
import * as eventService from './event.service';

export const eventRouter = Router();

eventRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await eventService.listUpcomingEvents());
  }),
);

eventRouter.get(
  '/search',
  asyncHandler(async (req, res) => {
    res.json(await eventService.searchEvents(searchSchema.parse(req.query)));
  }),
);

eventRouter.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.status(201).json(await eventService.createEvent(createEventSchema.parse(req.body)));
  }),
);

eventRouter.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    res.json(await eventService.updateEvent(String(req.params.id), updateEventSchema.parse(req.body)));
  }),
);

eventRouter.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    await eventService.deleteEvent(String(req.params.id));
    res.status(204).end();
  }),
);

eventRouter.post(
  '/:id/book',
  asyncHandler(async (req, res) => {
    const { tickets } = bookSchema.parse(req.body);
    res.status(201).json(await bookingService.bookTickets(req.user!.id, String(req.params.id), tickets));
  }),
);

eventRouter.post(
  '/:id/add-seats',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { seats } = addSeatsSchema.parse(req.body);
    res.json(await eventService.addSeats(String(req.params.id), seats));
  }),
);
