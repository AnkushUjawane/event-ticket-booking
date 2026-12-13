import { resolveSeedCredentials } from './seedCredentials';

const strong = 'a-very-long-passphrase';
const production = (extra: Record<string, string> = {}) => ({ NODE_ENV: 'production', ...extra });

describe('outside production', () => {
  it('falls back to the local demo accounts', () => {
    expect(resolveSeedCredentials({})).toEqual({
      admin: { email: 'admin@example.com', password: 'Password123' },
      user: { email: 'user@example.com', password: 'Password123' },
    });
  });

  it('lets the environment override either account', () => {
    const result = resolveSeedCredentials({ SEED_ADMIN_EMAIL: 'boss@example.com', SEED_USER_PASSWORD: 'other-pass' });
    expect(result.admin).toEqual({ email: 'boss@example.com', password: 'Password123' });
    expect(result.user).toEqual({ email: 'user@example.com', password: 'other-pass' });
  });
});

describe('in production', () => {
  it('requires an admin email and password', () => {
    expect(() => resolveSeedCredentials(production())).toThrow(/SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD/);
    expect(() => resolveSeedCredentials(production({ SEED_ADMIN_EMAIL: 'a@b.co' }))).toThrow(
      /SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD/,
    );
  });

  it('never falls back to the local default password', () => {
    expect(() => resolveSeedCredentials(production({ SEED_ADMIN_EMAIL: 'a@b.co', SEED_ADMIN_PASSWORD: '' }))).toThrow();
  });

  it('rejects a short admin password', () => {
    expect(() =>
      resolveSeedCredentials(production({ SEED_ADMIN_EMAIL: 'a@b.co', SEED_ADMIN_PASSWORD: 'short-one' })),
    ).toThrow(/at least 12 characters/);
  });

  it('seeds only the admin when no demo user is configured', () => {
    const result = resolveSeedCredentials(production({ SEED_ADMIN_EMAIL: 'a@b.co', SEED_ADMIN_PASSWORD: strong }));
    expect(result).toEqual({ admin: { email: 'a@b.co', password: strong }, user: null });
  });

  it('seeds a demo user when both values are given', () => {
    const result = resolveSeedCredentials(
      production({
        SEED_ADMIN_EMAIL: 'a@b.co',
        SEED_ADMIN_PASSWORD: strong,
        SEED_USER_EMAIL: 'u@b.co',
        SEED_USER_PASSWORD: strong,
      }),
    );
    expect(result.user).toEqual({ email: 'u@b.co', password: strong });
  });

  it('rejects a half configured demo user', () => {
    expect(() =>
      resolveSeedCredentials(
        production({ SEED_ADMIN_EMAIL: 'a@b.co', SEED_ADMIN_PASSWORD: strong, SEED_USER_EMAIL: 'u@b.co' }),
      ),
    ).toThrow(/SEED_USER_EMAIL and SEED_USER_PASSWORD/);
  });

  it('rejects a short demo user password', () => {
    expect(() =>
      resolveSeedCredentials(
        production({
          SEED_ADMIN_EMAIL: 'a@b.co',
          SEED_ADMIN_PASSWORD: strong,
          SEED_USER_EMAIL: 'u@b.co',
          SEED_USER_PASSWORD: 'short',
        }),
      ),
    ).toThrow(/at least 12 characters/);
  });

  it('trims and lower-cases emails to match how login looks them up', () => {
    const result = resolveSeedCredentials(
      production({ SEED_ADMIN_EMAIL: '  Boss@Example.COM ', SEED_ADMIN_PASSWORD: strong }),
    );
    expect(result.admin.email).toBe('boss@example.com');
  });
});
