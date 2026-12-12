import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import * as bookingService from '../services/booking.service';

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
