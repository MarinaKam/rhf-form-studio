import { expect, test } from '@playwright/test';

test('dependencies, retention, nested identity, save-in-flight and accessible errors', async ({
  page,
}) => {
  await page.goto('/');
  const format = page.getByLabel('Format', { exact: true });
  const venue = page.getByLabel('Session venue', { exact: true }).first();
  await format.selectOption('onsite');
  await expect(venue).toHaveValue('video');
  await expect(venue).toHaveAttribute('aria-invalid', 'true');
  await venue.selectOption('studio');
  await expect(venue).toHaveAttribute('aria-invalid', 'false');
  await format.selectOption('');
  await expect(format).toHaveAttribute('aria-invalid', 'false');
  const toggle = page.getByLabel('Include arrival details', { exact: true });
  await toggle.check();
  const arrival = page.getByRole('textbox', { name: 'Arrival note', exact: true });
  await arrival.fill('Use the side entrance');
  await toggle.uncheck();
  await expect(arrival).toHaveCount(0);
  await toggle.check();
  await expect(arrival).toHaveValue('Use the side entrance');
  const sessions = page.locator('[data-array-path="sessions"]');
  const originalIds = await sessions
    .locator(':scope > [data-row-id]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-row-id')));
  await page.getByRole('button', { name: 'Move Sessions 2 up', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Session name', exact: true }).first(),
  ).toHaveValue('Small group practice');
  const movedIds = await sessions
    .locator(':scope > [data-row-id]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-row-id')));
  expect(movedIds).toEqual([...originalIds].reverse());
  await page.getByRole('button', { name: 'Remove Sessions 1', exact: true }).click();
  await page.getByRole('button', { name: 'Add Sessions', exact: true }).click();
  const nextIds = await sessions
    .locator(':scope > [data-row-id]')
    .evaluateAll((rows) => rows.map((row) => row.getAttribute('data-row-id')));
  expect(nextIds[0]).toBe(originalIds[0]);
  expect(originalIds).not.toContain(nextIds[1]);
  const activities = page.locator('[data-array-path="sessions.0.activities"]');
  await activities.getByRole('button', { name: 'Add Activities', exact: true }).click();
  await activities
    .getByRole('textbox', { name: 'Activity name', exact: true })
    .nth(1)
    .fill('New exercise');
  await activities.getByRole('button', { name: 'Move Activities 2 up', exact: true }).click();
  await expect(
    activities.getByRole('textbox', { name: 'Activity name', exact: true }).first(),
  ).toHaveValue('New exercise');
  const title = page.getByRole('textbox', { name: 'Workshop title', exact: true });
  await title.fill('Snapshot A');
  await page.getByRole('button', { name: 'Simulate save', exact: true }).click();
  await title.fill('Edit B');
  await expect(page.getByRole('status')).toContainText('Newer edits remain unsaved');
  await expect(title).toHaveValue('Edit B');
  await expect(page.locator('pre')).toContainText('Snapshot A');
  await title.fill('');
  await page.getByRole('button', { name: 'Validate & submit', exact: true }).click();
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await expect(title).toBeFocused();
  const described = await title.getAttribute('aria-describedby');
  expect(described).toContain('-error');
  const ids = await page.locator('[id]').evaluateAll((nodes) => nodes.map((node) => node.id));
  expect(new Set(ids).size).toBe(ids.length);
  await page.getByRole('button', { name: 'Simulate failed save', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('save failed');
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await expect(title).toHaveValue('');
  await page.getByLabel('Disable form', { exact: true }).check();
  await expect(title).toBeDisabled();
});
