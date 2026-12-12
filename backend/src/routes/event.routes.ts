import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { requireAdmin } from '../middleware/auth';
import * as eventService from '../services/event.service';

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
    res.json(await eventService.searchEvents(eventService.searchSchema.parse(req.query)));
  }),
);

eventRouter.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const event = await eventService.createEvent(eventService.createEventSchema.parse(req.body));
    res.status(201).json(event);
  }),
);

eventRouter.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const input = eventService.updateEventSchema.parse(req.body);
    res.json(await eventService.updateEvent(String(req.params.id), input));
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
