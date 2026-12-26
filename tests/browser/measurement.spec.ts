import { expect, test } from '@playwright/test';
import { assertOperationBudget, measureOperation } from './utils/measureOperation';
test('acknowledgement timing includes real work and rendered state, and rejects a slow control', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__studioBench?.fieldCount > 0);
  await page.evaluate(() => {
    window.__operationPaints = [];
    window.__operationIntervals = [];
    const original = window.__studioBench.acknowledge;
    window.__studioBench.acknowledge = (receipt) => {
      const result = original(receipt);
      window.__studioBench.setReadOnly(true);
      const until = performance.now() + 180;
      while (performance.now() < until) {
        /* Controlled real synchronous work inside acknowledgement. */
      }
      return result;
    };
  });
  const interval = await measureOperation(page, 'save-acknowledgement');
  console.log(
    JSON.stringify({ measurementControl: interval, injectedWorkMs: 180, thresholdMs: 150 }),
  );
  await testInfo.attach('slow-acknowledgement-control', {
    body: JSON.stringify(interval, null, 2),
    contentType: 'application/json',
  });
  expect(interval.actionComplete - interval.start).toBeGreaterThanOrEqual(180);
  expect(interval.firstFrame).toBeGreaterThanOrEqual(interval.actionComplete);
  expect(interval.secondFrame).toBeGreaterThan(interval.firstFrame);
  expect(() =>
    assertOperationBudget('save-acknowledgement', interval.secondFrame - interval.start),
  ).toThrow();
  expect(interval.titleReadOnlyAtSecondFrame).toBe(true);
  expect(await page.evaluate(() => window.__studioBench.isDirty())).toBe(false);
});
