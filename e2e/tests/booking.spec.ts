import { expect, test } from '@playwright/test';
import { apiRegister, bookViaApi, card, createEventViaApi, signIn, signUp, toast } from '../helpers';

test.describe('booking and cancelling', () => {
  test('books tickets, lists them in My Bookings and returns the seats on cancel', async ({ page }) => {
    const event = await createEventViaApi({ seatsAvailable: 5, price: 100 });
    await signUp(page, 'Booking Tester');

    await expect(card(page, event.name).getByText('Only 5 left')).toBeVisible();
    await card(page, event.name).getByRole('button', { name: 'Book tickets' }).click();

    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Increase tickets').click();
    await expect(dialog.getByTestId('total')).toHaveText('₹200');
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(toast(page, `Booked 2 tickets for ${event.name}`)).toBeVisible();
    await expect(card(page, event.name).getByText('Only 3 left')).toBeVisible();

    await page.getByRole('link', { name: 'My Bookings' }).click();
    const booking = card(page, event.name);
    await expect(booking.getByText('2 tickets')).toBeVisible();
    await expect(booking.getByText('₹200')).toBeVisible();
    await expect(booking.getByText('Confirmed')).toBeVisible();

    await page.getByRole('button', { name: `Cancel booking for ${event.name}` }).click();
    await page.getByRole('button', { name: 'Yes, cancel booking' }).click();
    await expect(booking.getByText('Cancelled')).toBeVisible();
    await expect(page.getByRole('button', { name: `Cancel booking for ${event.name}` })).toHaveCount(0);

    await page.getByRole('link', { name: 'Events', exact: true }).click();
    await expect(card(page, event.name).getByText('Only 5 left')).toBeVisible();
  });

  test('stops at the seats available and then shows the event as sold out', async ({ page }) => {
    const event = await createEventViaApi({ seatsAvailable: 2 });
    await signUp(page, 'Sold Out Tester');

    await card(page, event.name).getByRole('button', { name: 'Book tickets' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Increase tickets').click();
    await expect(dialog.getByLabel('Increase tickets')).toBeDisabled();
    await dialog.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(card(page, event.name).getByText('No seats left')).toBeVisible();
    await expect(card(page, event.name).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  test('two people racing for the last seat: exactly one wins', async ({ browser }) => {
    const event = await createEventViaApi({ seatsAvailable: 1 });
    const contexts = [await browser.newContext(), await browser.newContext()];
    const pages = await Promise.all(contexts.map((context) => context.newPage()));
    await Promise.all(pages.map((page, index) => signUp(page, `Racer ${index + 1}`)));

    for (const page of pages) {
      await card(page, event.name).getByRole('button', { name: 'Book tickets' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    }

    await Promise.all(pages.map((page) => page.getByRole('button', { name: 'Confirm booking' }).click()));

    const outcomes = await Promise.all(
      pages.map(async (page) => {
        const won = page.getByRole('status').filter({ hasText: 'Booked 1 ticket' });
        const lost = page.getByRole('dialog').getByRole('alert');
        await expect(won.or(lost)).toBeVisible();
        return (await won.count()) > 0 ? 'won' : 'lost';
      }),
    );
    expect([...outcomes].sort()).toEqual(['lost', 'won']);

    const loser = pages[outcomes.indexOf('lost')];
    await expect(loser.getByRole('dialog').getByRole('alert')).toContainText(/sold out/i);
    await expect(loser.getByRole('dialog').getByRole('button', { name: 'Confirm booking' })).toBeDisabled();

    await Promise.all(contexts.map((context) => context.close()));
  });

  test('a booking made through the API shows up in the browser', async ({ page }) => {
    const event = await createEventViaApi({ seatsAvailable: 4, price: 250 });
    const { email, token } = await apiRegister('Api Booker');
    await bookViaApi(token, event.id, 3);

    await signIn(page, email);
    await page.getByRole('link', { name: 'My Bookings' }).click();
    const booking = card(page, event.name);
    await expect(booking.getByText('3 tickets')).toBeVisible();
    await expect(booking.getByText('₹750')).toBeVisible();
  });
});
