import { expect, Locator, Page, request } from '@playwright/test';

export const API_URL = 'http://localhost:4100/api';
export const DEMO_PASSWORD = 'Password123';

let counter = 0;
export const unique = (label: string) => `${label}-${Date.now().toString(36)}${(counter += 1)}`;

const call = async <T>(method: 'get' | 'post', path: string, data?: unknown, token?: string): Promise<T> => {
  const context = await request.newContext();
  const response = await context[method](`${API_URL}${path}`, {
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  const body = await response.json().catch(() => ({}));
  await context.dispose();
  expect(
    response.ok(),
    `${method.toUpperCase()} ${path} returned ${response.status()}: ${JSON.stringify(body)}`,
  ).toBeTruthy();
  return body as T;
};

export const apiLogin = async (email: string, password = DEMO_PASSWORD) =>
  (await call<{ token: string }>('post', '/auth/login', { email, password })).token;

export const apiRegister = async (name: string) => {
  const email = `${unique('user')}@example.com`;
  await call('post', '/auth/register', { name, email, password: DEMO_PASSWORD });
  return { email, token: await apiLogin(email) };
};

export const createEventViaApi = async (overrides: Record<string, unknown> = {}) => {
  const token = await apiLogin('admin@example.com');
  return call<{ id: string; name: string; code: string }>(
    'post',
    '/events',
    {
      code: unique('E2E'),
      name: unique('E2E Event'),
      venue: 'Test Hall',
      category: 'concert',
      startsAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      price: 100,
      seatsAvailable: 5,
      ...overrides,
    },
    token,
  );
};

export const bookViaApi = (token: string, eventId: string, tickets: number) =>
  call('post', `/events/${eventId}/book`, { tickets }, token);

export const signIn = async (page: Page, email: string, password = DEMO_PASSWORD) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
};

export const signUp = async (page: Page, name: string) => {
  const email = `${unique('user')}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  return email;
};

export const toast = (page: Page, text: string): Locator => page.getByRole('status').filter({ hasText: text });

export const card = (page: Page, name: string): Locator =>
  page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
