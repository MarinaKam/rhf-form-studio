import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

it('enforces all four metrics per file and reports an otherwise unimported runtime module', () => {
  const root = mkdtempSync(join(tmpdir(), 'rhf-coverage-policy-'));
  mkdirSync(join(root, 'packages/example/src'), { recursive: true });
  symlinkSync(resolve('node_modules'), join(root, 'node_modules'), 'dir');
  writeFileSync(join(root, 'package.json'), '{"type":"module","private":true}', { flag: 'wx' });
  writeFileSync(
    join(root, 'vitest.config.mjs'),
    `import original from ${JSON.stringify(pathToFileURL(resolve('vitest.config.ts')).href)};
import { writeFileSync } from 'node:fs';
const base = original({ mode: 'test' });
writeFileSync('coverage-policy.json', JSON.stringify(base.test.coverage));
export default { ...base, test: { ...base.test, environment: 'node', setupFiles: [], include: ['fixture.test.ts'], coverage: { ...base.test.coverage, reporter: ['json-summary'] } } };`,
    { flag: 'wx' },
  );
  writeFileSync(
    join(root, 'fixture.test.ts'),
    'import { expect, it } from "vitest"; it("control", () => expect(2 + 2).toBe(4));',
    { flag: 'wx' },
  );
  const unimported = join(root, 'packages/example/src/Unimported.ts');
  writeFileSync(
    unimported,
    'export function calculate(value: number) { return value > 0 ? value * 2 : 0; }',
    { flag: 'wx' },
  );
  let failure;
  try {
    execFileSync(
      process.execPath,
      [resolve('node_modules/vitest/vitest.mjs'), 'run', '--coverage'],
      { cwd: root, encoding: 'utf8', stdio: 'pipe', timeout: 30000 },
    );
  } catch (error) {
    failure = error;
  }
  const policy = JSON.parse(readFileSync(join(root, 'coverage-policy.json'), 'utf8'));
  expect(policy.thresholds).toEqual({
    perFile: true,
    statements: 100,
    branches: 100,
    functions: 100,
    lines: 100,
  });
  expect(policy.exclude).toEqual(['**/*.test.{ts,tsx}', '**/*.d.ts']);
  expect(failure?.status).toBe(1);
  expect(String(failure?.stderr)).toContain('Unimported.ts');
  const report = JSON.parse(readFileSync(join(root, 'coverage/coverage-summary.json'), 'utf8'));
  for (const metric of ['statements', 'branches', 'functions', 'lines']) {
    expect(report[realpathSync(unimported)][metric].total).toBeGreaterThan(0);
    expect(report[realpathSync(unimported)][metric].pct).toBe(0);
  }
});
