export interface Credentials {
  email: string;
  password: string;
}

export interface SeedCredentials {
  admin: Credentials;
  user: Credentials | null;
}

type Env = Record<string, string | undefined>;

const MIN_PRODUCTION_PASSWORD_LENGTH = 12;
const LOCAL_ADMIN: Credentials = { email: 'admin@example.com', password: 'Password123' };
const LOCAL_USER: Credentials = { email: 'user@example.com', password: 'Password123' };

const readEmail = (env: Env, key: string) => env[key]?.trim().toLowerCase() || undefined;
const readPassword = (env: Env, key: string) => env[key] || undefined;

const assertStrong = (password: string, label: string) => {
  if (password.length < MIN_PRODUCTION_PASSWORD_LENGTH) {
    throw new Error(`${label} must be at least ${MIN_PRODUCTION_PASSWORD_LENGTH} characters in production`);
  }
};

export function resolveSeedCredentials(env: Env): SeedCredentials {
  const adminEmail = readEmail(env, 'SEED_ADMIN_EMAIL');
  const adminPassword = readPassword(env, 'SEED_ADMIN_PASSWORD');
  const userEmail = readEmail(env, 'SEED_USER_EMAIL');
  const userPassword = readPassword(env, 'SEED_USER_PASSWORD');

  if (env.NODE_ENV !== 'production') {
    return {
      admin: { email: adminEmail ?? LOCAL_ADMIN.email, password: adminPassword ?? LOCAL_ADMIN.password },
      user: { email: userEmail ?? LOCAL_USER.email, password: userPassword ?? LOCAL_USER.password },
    };
  }

  if (!adminEmail || !adminPassword) {
    throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to seed a production database');
  }
  assertStrong(adminPassword, 'SEED_ADMIN_PASSWORD');
  const admin = { email: adminEmail, password: adminPassword };

  if (!userEmail && !userPassword) return { admin, user: null };
  if (!userEmail || !userPassword) {
    throw new Error('Set both SEED_USER_EMAIL and SEED_USER_PASSWORD, or neither');
  }
  assertStrong(userPassword, 'SEED_USER_PASSWORD');
  return { admin, user: { email: userEmail, password: userPassword } };
}
