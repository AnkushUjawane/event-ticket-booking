import { expect, test } from '@playwright/test';
import { apiRegister, bookViaApi, createEventViaApi, signIn, toast, unique } from '../helpers';

test.describe('admin dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, 'admin@example.com');
    await page.getByRole('link', { name: 'Admin' }).click();
    await expect(page.getByRole('heading', { name: 'Manage events' })).toBeVisible();
  });

  const row = (page: import('@playwright/test').Page, text: string) => page.locator('tr').filter({ hasText: text });

  test('creates, rejects a duplicate code, edits, adds seats to and deletes an event', async ({ page }) => {
    const code = unique('ADM');
    const name = unique('Admin Event');
    const renamed = `${name} Renamed`;

    const fillForm = async (formCode: string, formName: string) => {
      await page.getByLabel('Event code').fill(formCode);
      await page.getByLabel('Name').fill(formName);
      await page.getByLabel('Venue').fill('Admin Hall');
      await page.getByLabel('Category').selectOption('theatre');
      await page.getByLabel('Date and time').fill('2099-03-01T19:30');
      await page.getByLabel('Price').fill('250');
      await page.getByLabel('Seats', { exact: true }).fill('5');
    };

    await page.getByRole('button', { name: 'Add event' }).click();
    await fillForm(code, name);
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(toast(page, `Event created: ${name}`)).toBeVisible();
    await expect(row(page, code)).toContainText('₹250');

    await page.getByRole('button', { name: 'Add event' }).click();
    await fillForm(code, 'Same code again');
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page.getByRole('alert')).toContainText('Event code already exists');
    await page.getByRole('button', { name: 'Cancel' }).click();

    await page.getByRole('button', { name: `Edit ${name}` }).click();
    await expect(page.getByLabel('Seats', { exact: true })).toHaveCount(0);
    await page.getByLabel('Name').fill(renamed);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(toast(page, `Saved changes to ${renamed}`)).toBeVisible();
    await expect(row(page, code)).toContainText(renamed);

    await page.getByRole('button', { name: `Add seats to ${renamed}` }).click();
    await page.getByLabel('Seats to add').fill('25');
    await page.getByRole('dialog').getByRole('button', { name: 'Add seats' }).click();
    await expect(toast(page, `Added 25 seats to ${renamed}`)).toBeVisible();
    await expect(row(page, code).getByRole('cell', { name: '30', exact: true })).toBeVisible();

    await page.getByRole('button', { name: `Delete ${renamed}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete event' }).click();
    await expect(toast(page, `Deleted ${renamed}`)).toBeVisible();
    await expect(row(page, code)).toHaveCount(0);
  });

  test('refuses to delete an event that already has bookings', async ({ page }) => {
    const event = await createEventViaApi({ seatsAvailable: 5 });
    const { token } = await apiRegister('Early Booker');
    await bookViaApi(token, event.id, 1);
    await page.reload();

    await page.getByRole('button', { name: `Delete ${event.name}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete event' }).click();
    await expect(page.getByRole('alert')).toContainText('Event has bookings and cannot be deleted');
    await expect(row(page, event.code)).toHaveCount(1);
  });

  test('validates the form before sending anything', async ({ page }) => {
    await page.getByRole('button', { name: 'Add event' }).click();
    await page.getByRole('button', { name: 'Create event' }).click();
    await expect(page.getByText('Event code is required')).toBeVisible();
    await expect(page.getByText('Pick a date and time')).toBeVisible();
  });
});
