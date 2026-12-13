import { expect, request, test } from '@playwright/test';
import { API_URL, apiRegister, signIn, signUp } from '../helpers';

test.describe('authentication', () => {
  test('guests are sent to login, can register, stay signed in after a refresh and can log out', async ({ page }) => {
    await page.goto('/bookings');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

    await signUp(page, 'Asha Patil');
    await expect(page.getByText('Asha Patil')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page.getByRole('link', { name: 'Get started' })).toBeVisible();

    await page.goto('/bookings');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  });

  test('a wrong password shows the server message', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill('user@example.com');
    await page.getByLabel('Password', { exact: true }).fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
  });

  test('a duplicate email shows the server message', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Name').fill('Copy Cat');
    await page.getByLabel('Email').fill('user@example.com');
    await page.getByLabel('Password', { exact: true }).fill('Password123');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('alert')).toHaveText('Email is already registered');
  });

  test('normal users cannot reach the admin area or the admin API', async ({ page }) => {
    const { email, token } = await apiRegister('Plain User');
    await signIn(page, email);
    await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0);

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();

    const context = await request.newContext();
    const response = await context.post(`${API_URL}/events`, {
      headers: { Authorization: `Bearer ${token}` },
      data: {
        code: 'NOPE',
        name: 'x',
        venue: 'x',
        category: 'concert',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        price: 1,
        seatsAvailable: 1,
      },
    });
    expect(response.status()).toBe(403);
    await context.dispose();
  });
});
