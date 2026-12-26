import { expect, test, type Page } from '@playwright/test';
import {
  measureOperation,
  assertOperationBudget,
  type OperationInterval,
} from './utils/measureOperation';
const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
const stats = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    samples: values,
    median: sorted[Math.floor(sorted.length / 2)],
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
  };
};
test('566 fields: isolated edit classes, nested operations, snapshots and acknowledgement', async ({
  page,
}, testInfo) => {
  test.setTimeout(180000);
  await page.goto('/?profile=stress');
  await page.waitForFunction(() => window.__studioBench?.fieldCount >= 566);
  await page.evaluate(() => {
    const record = () => {
      const start = performance.now();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => window.__operationPaints.push(performance.now() - start)),
      );
    };
    window.__operationPaints = [];
    window.__operationIntervals = [];
    document.addEventListener('input', record, true);
    document.addEventListener('click', record, true);
  });
  const title = page.getByRole('textbox', { name: 'Workshop title', exact: true });
  const activities = page.locator('[data-array-path="sessions.0.activities"]');
  const cases: { name: string; action(index: number): Promise<unknown>; isolated: boolean }[] = [
    { name: 'text', action: (i) => title.fill(`Title ${i}`), isolated: true },
    {
      name: 'date',
      action: (i) =>
        page
          .getByLabel('Start date', { exact: true })
          .fill(`2027-04-${String(i + 1).padStart(2, '0')}`),
      isolated: true,
    },
    {
      name: 'checkbox',
      action: (i) =>
        page.getByLabel('Include arrival details', { exact: true }).setChecked(i % 2 === 0),
      isolated: true,
    },
    {
      name: 'dependent-options',
      action: (i) =>
        page.getByLabel('Format', { exact: true }).selectOption(i % 2 === 0 ? 'onsite' : 'remote'),
      isolated: true,
    },
    {
      name: 'row-checkbox',
      action: (i) =>
        page
          .getByLabel('Require session notes', { exact: true })
          .first()
          .setChecked(i % 2 === 0),
      isolated: true,
    },
    {
      name: 'nested-leaf',
      action: (i) =>
        activities
          .getByRole('textbox', { name: 'Activity name', exact: true })
          .first()
          .fill(`Activity ${i}`),
      isolated: true,
    },
    {
      name: 'nested-add-remove',
      action: async () => {
        await activities.getByRole('button', { name: 'Add Activities', exact: true }).click();
        await activities.getByRole('button', { name: 'Remove Activities 4', exact: true }).click();
      },
      isolated: true,
    },
    {
      name: 'nested-reorder',
      action: () =>
        activities.getByRole('button', { name: 'Move Activities 2 up', exact: true }).click(),
      isolated: true,
    },
    {
      name: 'semantic-parent',
      action: () => measureOperation(page, 'semantic-parent'),
      isolated: true,
    },
    {
      name: 'snapshot-dirty',
      action: () => measureOperation(page, 'snapshot-dirty'),
      isolated: true,
    },
    {
      name: 'save-acknowledgement',
      action: () => measureOperation(page, 'save-acknowledgement'),
      isolated: false,
    },
    {
      name: 'validation',
      action: () => measureOperation(page, 'validation'),
      isolated: false,
    },
  ];
  const report: Record<string, unknown> = {};
  for (const scenario of cases) {
    const samples: number[] = [];
    const transportSamples: number[] = [];
    const intervals: OperationInterval[] = [];
    const renders: { top: number; array: number; total: number }[] = [];
    for (let i = 0; i < 24; i++) {
      await settle(page);
      await page.evaluate(() => {
        window.__studioBench.resetCounts();
        window.__operationPaints = [];
        window.__operationIntervals = [];
      });
      const start = await page.evaluate(() => performance.now());
      await scenario.action(i);
      await settle(page);
      const result = await page.evaluate(() => ({
        end: performance.now(),
        counts: window.__studioBench.counts,
        paints: window.__operationPaints,
        intervals: window.__operationIntervals,
      }));
      if (i >= 4) {
        expect(result.paints.length, `${scenario.name} timing evidence`).toBeGreaterThan(0);
        samples.push(Math.max(...result.paints));
        transportSamples.push(result.end - start);
        intervals.push(...result.intervals);
        for (const interval of result.intervals) {
          expect(interval.actionComplete).toBeGreaterThanOrEqual(interval.start);
          expect(interval.firstFrame).toBeGreaterThanOrEqual(interval.actionComplete);
          expect(interval.secondFrame).toBeGreaterThan(interval.firstFrame);
        }
        const count = {
          top: result.counts.capacity ?? 0,
          array: result.counts['sessions.3.name'] ?? 0,
          total: Object.values(result.counts).reduce((a, b) => a + b, 0),
        };
        renders.push(count);
        if (scenario.isolated) {
          expect(count.top, scenario.name).toBe(0);
          expect(count.array, scenario.name).toBe(0);
        }
        if (scenario.name === 'semantic-parent' || scenario.name === 'save-acknowledgement')
          expect(count.total, scenario.name).toBe(0);
      }
    }
    const timing = stats(samples);
    report[scenario.name] = {
      ...timing,
      renders,
      intervals,
      transportDiagnostic: stats(transportSamples),
    };
    assertOperationBudget(scenario.name, timing.p95, true);
  }
  const result = {
    environment: {
      browser: page.context().browser()?.version(),
      node: process.version,
      platform: process.platform,
    },
    fields: 566,
    warmupsPerClass: 4,
    measuredSamplesPerClass: 20,
    timing:
      'DOM input capture or exact programmatic action start through completed action and second animation frame; maximum add/remove event latency. All timestamps use browser performance.now. Transport-inclusive samples are retained as non-gating diagnostics.',
    report,
  };
  console.log(JSON.stringify(result));
  await testInfo.attach('operation-performance', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  });
});
