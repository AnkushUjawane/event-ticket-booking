import { Router } from 'express';
import { asyncHandler } from '../../shared/asyncHandler';
import * as bookingService from './booking.service';

export const bookingRouter = Router();

bookingRouter.get(
  '/me',
  asyncHandler(async (req, res) => {
    res.json(await bookingService.listBookingsForUser(req.user!.id));
  }),
);

bookingRouter.post(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    res.json(await bookingService.cancelBooking(req.user!.id, String(req.params.id)));
  }),
);
