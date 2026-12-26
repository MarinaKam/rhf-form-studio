import { expect, test } from '@playwright/test';

interface ProbeWindow extends Window {
  __inputPaints: number[];
}
const budget = { mountMs: 2500, inputPaintP95Ms: 150, validationMs: 1500, heapMiB: 150 };

test('production 500+ fields: mount, local edits, parent isolation, validation and heap', async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const mounts: number[] = [];
  for (let i = 0; i < 3; i++) {
    await page.goto('/?profile=stress');
    await page.waitForFunction(
      () => (window as unknown as ProbeWindow).__studioBench?.fieldCount >= 500,
    );
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    mounts.push(
      await page.evaluate(() => (window as unknown as ProbeWindow).__studioBench.mountMs),
    );
  }
  const fieldCount = await page.evaluate(
    () => (window as unknown as ProbeWindow).__studioBench.fieldCount,
  );
  await page.evaluate(() => (window as unknown as ProbeWindow).__studioBench.resetCounts());
  await page.getByRole('button', { name: 'Rerender parent' }).click();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const parentRenders = await page.evaluate(() =>
    Object.values((window as unknown as ProbeWindow).__studioBench.counts).reduce(
      (a, b) => a + b,
      0,
    ),
  );
  expect(parentRenders).toBe(0);
  await page.evaluate(() => {
    const w = window as unknown as ProbeWindow;
    w.__studioBench.resetCounts();
    w.__inputPaints = [];
    document.addEventListener('input', () => {
      const start = performance.now();
      requestAnimationFrame(() =>
        requestAnimationFrame(() => w.__inputPaints.push(performance.now() - start)),
      );
    });
  });
  const title = page.getByRole('textbox', { name: 'Workshop title', exact: true });
  await title.fill('');
  await title.pressSequentially('Synthetic title', { delay: 40 });
  await page.getByLabel('Start date', { exact: true }).fill('2027-04-10');
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const counts = await page.evaluate(() => (window as unknown as ProbeWindow).__studioBench.counts);
  // Stress fields are unrelated to title/date, but legitimately depend on the section toggle.
  const unrelated = Object.entries(counts).filter(([path]) => path.startsWith('profile'));
  expect(unrelated.every(([, count]) => count === 0)).toBe(true);
  await page.getByLabel('Include arrival details', { exact: true }).check();
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const paints = await page.evaluate(() => (window as unknown as ProbeWindow).__inputPaints);
  expect(paints.length).toBeGreaterThanOrEqual(15);
  const sorted = [...paints].sort((a, b) => a - b);
  const p95 = sorted[Math.ceil(sorted.length * 0.95) - 1];
  const validation = await page.evaluate(async () => {
    const start = performance.now();
    const valid = await (window as unknown as ProbeWindow).__studioBench.validate();
    return { ms: performance.now() - start, valid };
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = await cdp.send('Runtime.getHeapUsage');
  const report = {
    profile: 'stress',
    fieldCount,
    mountSamplesMs: mounts,
    inputToSecondPaintSamplesMs: paints,
    inputPaintP95Ms: p95,
    validation,
    parentRenders,
    changedFieldRenders: counts,
    heapUsedMiB: heap.usedSize / 1024 / 1024,
    budget,
    browser: page.context().browser()?.version(),
  };
  console.log(JSON.stringify(report));
  await testInfo.attach('production-baseline', {
    body: JSON.stringify(report, null, 2),
    contentType: 'application/json',
  });
  expect(Math.max(...mounts)).toBeLessThan(budget.mountMs);
  expect(p95).toBeLessThan(budget.inputPaintP95Ms);
  expect(validation.ms).toBeLessThan(budget.validationMs);
  expect(report.heapUsedMiB).toBeLessThan(budget.heapMiB);
  expect(errors).toEqual([]);
});
