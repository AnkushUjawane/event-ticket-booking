import { expect, Page, test } from '@playwright/test';
import path from 'node:path';

const OUT = path.resolve(__dirname, '../../docs/screenshots');

const account = (prefix: string, email: string) => ({
  email: process.env[`${prefix}_EMAIL`] ?? email,
  password: process.env[`${prefix}_PASSWORD`] ?? 'Password123',
});

const USER = account('SHOT_USER', 'user@example.com');
const ADMIN = account('SHOT_ADMIN', 'admin@example.com');

const shot = (page: Page, name: string, fullPage = false) =>
  page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });

const signIn = async (page: Page, credentials: { email: string; password: string }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(credentials.email);
  await page.getByLabel('Password', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  await expect(page.locator('article').first()).toBeVisible();
};

test.use({ viewport: { width: 1440, height: 900 } });

test('guest pages', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();
  await shot(page, '01-landing');

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await shot(page, '02-login');

  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await shot(page, '03-register');
});

test('events dashboard and search', async ({ page }) => {
  await signIn(page, USER);
  await shot(page, '04-events', true);

  await page.getByLabel('Category').selectOption('sports');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('heading', { name: 'Charity Marathon 10K' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Midnight Echoes Live' })).toHaveCount(0);
  await shot(page, '05-search');
});

test('booking and cancelling', async ({ page }) => {
  await signIn(page, USER);
  const concert = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Midnight Echoes Live', exact: true }) });
  await concert.getByRole('button', { name: 'Book tickets' }).click();

  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Increase tickets').click();
  await expect(dialog.getByTestId('total')).toHaveText('₹3,600');
  await shot(page, '06-book-dialog');

  await dialog.getByRole('button', { name: 'Confirm booking' }).click();
  await expect(page.getByRole('status')).toContainText('Booked 2 tickets');

  await page.getByRole('link', { name: 'My Bookings' }).click();
  const cancel = page.getByRole('button', { name: 'Cancel booking for Midnight Echoes Live' }).first();
  await expect(cancel).toBeVisible();
  await shot(page, '07-my-bookings');

  await cancel.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, '08-cancel-dialog');
  await page.getByRole('button', { name: 'Keep booking' }).click();
});

test('admin dashboard', async ({ page }) => {
  await signIn(page, ADMIN);
  await page.getByRole('link', { name: 'Admin' }).click();
  await expect(page.getByRole('heading', { name: 'Manage events' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'CON-001' })).toBeVisible();
  await shot(page, '09-admin', true);

  await page.getByRole('button', { name: 'Add event' }).click();
  await expect(page.getByRole('button', { name: 'Create event' })).toBeVisible();
  await shot(page, '10-admin-new-event');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test('events page', async ({ page }) => {
    await signIn(page, USER);
    await shot(page, '11-mobile-events');
  });
});
