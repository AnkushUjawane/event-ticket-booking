import { expect, test } from '@playwright/test';
import { card, signIn } from '../helpers';

const concert = 'Midnight Echoes Live';
const derby = 'City Derby: Nagpur FC vs Pune United';

test.describe('browsing and searching events', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, 'user@example.com');
  });

  test('shows the seeded upcoming events', async ({ page }) => {
    await expect(card(page, concert)).toBeVisible();
    await expect(card(page, derby)).toBeVisible();
    await expect(card(page, 'Charity Marathon 10K').getByText('Only 2 left')).toBeVisible();
  });

  test('filters by category', async ({ page }) => {
    await page.getByLabel('Category').selectOption('sports');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(card(page, derby)).toBeVisible();
    await expect(card(page, concert)).toHaveCount(0);
  });

  test('searches by name and by price range', async ({ page }) => {
    await page.getByLabel('Name').fill('derby');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(card(page, derby)).toBeVisible();
    await expect(card(page, concert)).toHaveCount(0);

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(card(page, concert)).toBeVisible();

    await page.getByLabel('Min price').fill('500');
    await page.getByLabel('Max price').fill('700');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(card(page, derby)).toBeVisible();
    await expect(card(page, concert)).toHaveCount(0);
  });

  test('says so when nothing matches', async ({ page }) => {
    await page.getByLabel('Name').fill('zzz-no-such-event');
    await page.getByRole('button', { name: 'Search' }).click();
    await expect(page.getByText('No events match your filters')).toBeVisible();
  });
});
