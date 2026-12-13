import { z } from 'zod';
import { loginSchema, registerSchema } from './auth.schemas';

const failedFields = (schema: z.ZodType, input: unknown) => {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0] ?? 'body'));
};

const validRegistration = { name: 'Asha', email: 'asha@example.com', password: 'Password123' };

describe('registerSchema', () => {
  it('accepts valid details', () => {
    expect(registerSchema.parse(validRegistration)).toEqual(validRegistration);
  });

  it('trims the name and lower-cases the email', () => {
    const parsed = registerSchema.parse({ name: '  Asha  ', email: 'ASHA@Example.com', password: 'Password123' });
    expect(parsed).toEqual(validRegistration);
  });

  it('drops a client supplied role', () => {
    const parsed = registerSchema.parse({ ...validRegistration, role: 'ADMIN' });
    expect(parsed).not.toHaveProperty('role');
  });

  it.each([
    ['empty name', { name: '' }, 'name'],
    ['blank name', { name: '   ' }, 'name'],
    ['invalid email', { email: 'not-an-email' }, 'email'],
    ['seven character password', { password: '1234567' }, 'password'],
    ['missing password', { password: undefined }, 'password'],
  ])('rejects %s', (_label, override, field) => {
    expect(failedFields(registerSchema, { ...validRegistration, ...override })).toContain(field);
  });

  it('accepts an eight character password', () => {
    expect(registerSchema.safeParse({ ...validRegistration, password: '12345678' }).success).toBe(true);
  });
});

describe('loginSchema', () => {
  it('lower-cases the email', () => {
    expect(loginSchema.parse({ email: 'ASHA@Example.com', password: 'x' })).toEqual({
      email: 'asha@example.com',
      password: 'x',
    });
  });

  it.each([
    ['invalid email', { email: 'nope', password: 'x' }, 'email'],
    ['empty password', { email: 'asha@example.com', password: '' }, 'password'],
  ])('rejects %s', (_label, input, field) => {
    expect(failedFields(loginSchema, input)).toContain(field);
  });
});
