import { Router } from 'express';
import { asyncHandler } from '../../shared/asyncHandler';
import { authenticate } from './auth.middleware';
import { loginSchema, registerSchema } from './auth.schemas';
import * as authService from './auth.service';

export const authRouter = Router();

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const user = await authService.register(registerSchema.parse(req.body));
    res.status(201).json({ user });
  }),
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    res.json(await authService.login(loginSchema.parse(req.body)));
  }),
);

authRouter.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: await authService.getCurrentUser(req.user!.id) });
  }),
);
