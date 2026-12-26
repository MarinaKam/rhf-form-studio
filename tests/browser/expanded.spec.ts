import { expect, test } from '@playwright/test';

test('configuration, locale, read-only, server errors, stale reset and responsive keyboard', async ({
  page,
}) => {
  await page.goto('/');
  const title = page.getByRole('textbox', { name: 'Workshop title', exact: true });
  await expect(title).toBeVisible();
  const id = await title.getAttribute('id');
  await page.evaluate(() => window.__studioBench.setLocale('fr'));
  await expect(title).toHaveAttribute('id', id!);
  await page.evaluate(() => window.__studioBench.setReadOnly(true));
  await expect(title).toHaveAttribute('readonly', '');
  await page.evaluate(() => window.__studioBench.setReadOnly(false));
  await page.evaluate(() => window.__studioBench.serverError('title', 'Synthetic server error'));
  await expect(title).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('alert').filter({ hasText: 'Synthetic server error' })).toBeVisible();
  const first = await page.evaluate(() => window.__studioBench.beginSave());
  await title.fill('New live value');
  const second = await page.evaluate(() => window.__studioBench.beginSave());
  expect(await page.evaluate((id) => window.__studioBench.acknowledge(id), first)).toBe('stale');
  expect(await page.evaluate((id) => window.__studioBench.reject(id, 'conflict'), second)).toBe(
    'rejected',
  );
  await expect(title).toHaveValue('New live value');
  const old = await page.evaluate(() => window.__studioBench.beginSave());
  await page.evaluate(() => {
    const values = window.__studioBench.snapshot() as Record<string, unknown>;
    window.__studioBench.resetDocument({ ...values, title: 'Reopened' });
  });
  expect(await page.evaluate((id) => window.__studioBench.acknowledge(id), old)).toBe('stale');
  await expect(title).toHaveValue('Reopened');
  await page.evaluate(() => {
    const config = window.__studioBench.config();
    const basics = config.nodes[0];
    if ('children' in basics) {
      const format = basics.children.find((node) => node.id === 'format');
      if (format?.kind === 'field') {
        format.options = [{ id: 'new', label: 'New option' }];
        format.required = true;
      }
    }
    window.__studioBench.setConfig(config);
  });
  const format = page.getByRole('combobox', { name: 'Format', exact: true });
  await expect(format).toHaveValue('remote');
  await expect(format).toHaveAttribute('aria-invalid', 'true');
  await format.selectOption('');
  await expect(format).toHaveAttribute('aria-invalid', 'true');
  await format.selectOption('new');
  await expect(format).toHaveAttribute('aria-invalid', 'false');
  await page.getByLabel('Require session notes', { exact: true }).first().check();
  const notes = page.getByRole('textbox', { name: 'Session notes', exact: true }).first();
  await expect(notes).toHaveAttribute('aria-invalid', 'true');
  await notes.fill('Row-scoped note');
  await expect(notes).toHaveAttribute('aria-invalid', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await title.focus();
  await title.press('Tab');
  await expect(page.getByLabel('Start date', { exact: true })).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('untrusted DOM identifiers cannot break labels or ARIA after config refresh', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(() => Boolean(window.__studioBench));
  await page.evaluate(() => {
    const config = window.__studioBench.config();
    config.id = 'document with\tspaces []';
    const basics = config.nodes[0];
    if ('children' in basics) basics.children[0].id = 'title with\nspaces';
    const row = document.querySelector('[data-row-path="sessions.0"]')!.getAttribute('data-row-id');
    config.nodes.push({
      kind: 'field',
      id: `${row}-session-name`,
      name: 'collisionAttempt',
      type: 'text',
      label: 'Root collision attempt',
      help: 'Own help',
      required: true,
    });
    window.__studioBench.setConfig(config);
  });
  const root = page.getByRole('textbox', { name: 'Root collision attempt', exact: true });
  await expect(root).toBeVisible();
  await page.evaluate(() => window.__studioBench.serverError('title', 'Identity fixture error'));
  await expect(page.getByRole('alert').filter({ hasText: 'Identity fixture error' })).toBeVisible();
  const bindings = await page.evaluate(() => {
    const all = [...document.querySelectorAll('[id]')];
    const ids = all.map((element) => element.id);
    return {
      unique: new Set(ids).size === ids.length,
      valid: ids.every((id) => !/\s/.test(id)),
      labels: [...document.querySelectorAll('label[for]')].every(
        (label) => ids.filter((id) => id === label.getAttribute('for')).length === 1,
      ),
      descriptions: [...document.querySelectorAll('[data-field-path] [aria-describedby]')].every(
        (input) =>
          input
            .getAttribute('aria-describedby')!
            .split(/\s+/)
            .every(
              (token) =>
                all.filter((element) => element.id === token).length === 1 &&
                input.closest('[data-field-path]')!.contains(document.getElementById(token)),
            ),
      ),
    };
  });
  expect(bindings).toEqual({ unique: true, valid: true, labels: true, descriptions: true });
  await expect(page.getByRole('textbox', { name: 'Session name', exact: true })).toHaveCount(2);
});

test('normalized array grid layout reaches root and nested row geometry through mutations', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(() => Boolean(window.__studioBench));
  await page.evaluate(() => {
    const config = window.__studioBench.config();
    const rows = config.nodes.find((node) => node.kind === 'array');
    if (rows?.kind !== 'array') throw new Error('Fixture array missing');
    rows.grid = { columns: 2, span: 2 };
    const nested = rows.children.find((node) => node.kind === 'array');
    if (nested?.kind !== 'array') throw new Error('Nested fixture missing');
    nested.grid = { columns: 2, span: 2 };
    nested.children[0].grid = { span: 2 };
    config.nodes = [
      { kind: 'grid', id: 'outer-layout-fixture', grid: { columns: 2 }, children: config.nodes },
    ];
    window.__studioBench.setConfig(config);
  });
  const assertGeometry = async () => {
    const result = await page.evaluate(() => {
      const arrays = [...document.querySelectorAll('[data-array-path]')];
      const rows = [...document.querySelectorAll('[data-row-id]')];
      const nestedRow = document.querySelector('[data-row-path="sessions.0.activities.0"]')!;
      const field = nestedRow.querySelector('[data-field-path]')!;
      return {
        spans: arrays.every((array) => getComputedStyle(array).gridColumnStart === 'span 2'),
        columns: rows.every(
          (row) =>
            getComputedStyle(row).display === 'grid' &&
            getComputedStyle(row).gridTemplateColumns.split(' ').length === 2,
        ),
        fullSpan:
          field.getBoundingClientRect().width / nestedRow.getBoundingClientRect().width > 0.95,
      };
    });
    expect(result).toEqual({ spans: true, columns: true, fullSpan: true });
  };
  await expect(page.locator('[data-array-path="sessions"]')).toHaveCSS(
    'grid-column-start',
    'span 2',
  );
  await assertGeometry();
  const nested = page.locator('[data-array-path="sessions.0.activities"]');
  await nested.getByRole('button', { name: 'Add Activities', exact: true }).click();
  await nested.getByRole('button', { name: 'Move Activities 2 up', exact: true }).click();
  await assertGeometry();
  await nested.getByRole('button', { name: 'Remove Activities 2', exact: true }).click();
  await page.getByRole('button', { name: 'Move Sessions 2 up', exact: true }).click();
  await assertGeometry();
});
