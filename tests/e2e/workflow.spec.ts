import { test, expect, type Page } from '@playwright/test';
const apiOrigin = process.env.PLAYWRIGHT_API_URL || 'http://localhost:4000';
async function role(page: Page, value: string) {
  await page.getByLabel('Switch demo role').selectOption(value);
  await expect(page.getByLabel('Switch demo role')).toHaveValue(value);
}
async function close(page: Page) {
  await page.getByRole('button', { name: 'Close dialog' }).click();
}
test('complete customer → dispatcher → driver journey and reconnect', async ({
  page,
  context,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Try Live Demo', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Operations overview', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('System connected')).toBeAttached();
  await expect(page.getByText('240 total delivery requests')).toBeVisible();
  const initialCompleted = (await (await page.request.get(`${apiOrigin}/api/dashboard`)).json())
    .completed;
  await page.screenshot({ path: `.demo/dashboard-${testInfo.project.name}.png`, fullPage: true });
  await role(page, 'customer');
  await page.getByRole('button', { name: 'New delivery', exact: true }).click();
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/api/deliveries') && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Confirm delivery', exact: true }).click();
  const created = await (await response).json();
  await expect(page.getByText('Delivery timeline')).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Delivery timeline')).toBeVisible();
  await close(page);
  await role(page, 'admin');
  await page.goto('/deliveries');
  await page.getByLabel('Search deliveries').fill(created.trackingNumber);
  await page.getByRole('button', { name: created.trackingNumber, exact: true }).click();
  await page.getByLabel('Available driver').selectOption({ label: 'Oliver Bennett · Bicycle' });
  await page.getByRole('button', { name: 'Assign driver', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Continue as assigned driver' })).toBeVisible();
  await page.getByRole('button', { name: 'Continue as assigned driver' }).click();
  await expect(page.getByRole('heading', { name: 'Driver workspace', exact: true })).toBeVisible();
  await page.getByRole('button', { name: created.trackingNumber, exact: true }).click();
  for (const action of ['Accept assignment', 'Confirm pickup', 'Start delivery']) {
    await page.getByRole('button', { name: action, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Start simulated tracking', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'GPS simulation running', exact: true }),
  ).toBeVisible();
  await context.setOffline(true);
  await page.waitForTimeout(3500);
  await context.setOffline(false);
  await expect
    .poll(async () => {
      const r = await page.request.get(`${apiOrigin}/api/deliveries/${created._id}`);
      return (await r.json()).location.step;
    })
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Complete delivery', exact: true }).click();
  await page.getByLabel('Confirmation code', { exact: true }).fill('4826');
  await page.getByRole('button', { name: 'Confirm delivery', exact: true }).click();
  await expect(page.getByText('Delivery confirmed', { exact: true })).toBeVisible();
  await close(page);
  await role(page, 'customer');
  await page.goto('/customer');
  await page.getByRole('button', { name: 'Delivery history', exact: true }).click();
  await page.getByRole('button', { name: created.trackingNumber, exact: true }).click();
  await expect(page.getByText('Simulated confirmation proof', { exact: false })).toBeVisible();
  await close(page);
  await role(page, 'admin');
  await page.goto('/');
  await expect(
    page
      .getByRole('link')
      .filter({ hasText: 'Completed deliveries' })
      .getByText(String(initialCompleted + 1), { exact: true }),
  ).toBeVisible();
  await page.goto('/reports');
  await expect(page.getByRole('heading', { name: 'Delivery outcomes' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('swiftroute-deliveries.csv');
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Use dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({
    path: `.demo/settings-dark-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Use light mode' }).click();
  expect(errors).toEqual([]);
});
test('search, directory navigation, notifications, responsive overflow and isolated reset', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try Live Demo', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Operations overview', exact: true }),
  ).toBeVisible();
  for (const path of [
    '/deliveries',
    '/drivers',
    '/customers',
    '/tracking',
    '/reports',
    '/audit',
    '/notifications',
    '/settings',
  ]) {
    await page.goto(path);
    await expect(page.locator('.page-heading h1')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      )
      .toBe(true);
  }
  await page.goto('/customers');
  await page.getByLabel('Search customers').fill('Juniper');
  await expect(page.getByText('Juniper Coffee', { exact: true }).first()).toBeVisible();
  await page.getByLabel('Search customers').fill('no-such-fictional-person');
  await expect(page.getByText('Nothing here yet', { exact: true })).toBeVisible();
  await page.goto('/notifications');
  await page.getByRole('button', { name: 'Mark all as read', exact: true }).click();
  await expect(page.getByText('0 unread', { exact: true })).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('button', { name: 'Keep my data', exact: true }).click();
  await page.getByRole('button', { name: 'Reset demo data', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, reset demo', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Operations overview', exact: true }),
  ).toBeVisible();
  await expect(page.getByText('240 total delivery requests')).toBeVisible();
});
