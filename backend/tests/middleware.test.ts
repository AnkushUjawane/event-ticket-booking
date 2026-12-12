import { Request, Response } from 'express';
import { requireAdmin } from '../src/middleware/auth';

const run = (user?: { id: string; role: 'USER' | 'ADMIN' }) => {
  const next = jest.fn();
  requireAdmin({ user } as unknown as Request, {} as Response, next);
  return next.mock.calls[0][0];
};

describe('requireAdmin', () => {
  it('lets admins through', () => {
    expect(run({ id: 'u1', role: 'ADMIN' })).toBeUndefined();
  });

  it('forbids normal users with 403', () => {
    expect(run({ id: 'u1', role: 'USER' })).toMatchObject({ status: 403 });
  });

  it('answers 401 when nobody is authenticated', () => {
    expect(run(undefined)).toMatchObject({ status: 401 });
  });
});
