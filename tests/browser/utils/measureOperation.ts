import { expect, type Page } from '@playwright/test';
export type ProgrammaticOperation =
  'semantic-parent' | 'snapshot-dirty' | 'save-acknowledgement' | 'validation';
export interface OperationInterval {
  operation: ProgrammaticOperation;
  start: number;
  actionComplete: number;
  firstFrame: number;
  secondFrame: number;
  titleReadOnlyAtSecondFrame: boolean;
}
declare global {
  interface Window {
    __operationPaints: number[];
    __operationIntervals: OperationInterval[];
  }
}
export function assertOperationBudget(name: string, p95: number, soft = false) {
  (soft ? expect.soft(p95, name) : expect(p95, name)).toBeLessThan(
    name === 'validation' ? 1500 : 150,
  );
}
/** The action, its completion and both frames use one browser performance clock. */
export function measureOperation(page: Page, operation: ProgrammaticOperation) {
  return page.evaluate(async (operation) => {
    const bench = window.__studioBench;
    const start = performance.now();
    switch (operation) {
      case 'semantic-parent':
        bench.setConfig(bench.config());
        break;
      case 'snapshot-dirty':
        bench.snapshot();
        bench.isDirty();
        break;
      case 'save-acknowledgement':
        bench.acknowledge(bench.beginSave());
        break;
      case 'validation':
        await bench.validate();
        break;
    }
    const actionComplete = performance.now();
    const firstFrame = await new Promise<number>((resolve) =>
      requestAnimationFrame(() => resolve(performance.now())),
    );
    const painted = await new Promise<{ secondFrame: number; titleReadOnlyAtSecondFrame: boolean }>(
      (resolve) =>
        requestAnimationFrame(() =>
          resolve({
            secondFrame: performance.now(),
            titleReadOnlyAtSecondFrame: Boolean(
              document.querySelector<HTMLInputElement>('[data-field-path="title"] input')?.readOnly,
            ),
          }),
        ),
    );
    const { secondFrame } = painted;
    const interval = { operation, start, actionComplete, firstFrame, ...painted };
    window.__operationIntervals.push(interval);
    window.__operationPaints.push(secondFrame - start);
    return interval;
  }, operation);
}
