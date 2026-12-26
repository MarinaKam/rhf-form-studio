import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

const checker = resolve('scripts/check-structure.mjs');

it('enforces the rule through the production CLI, including fixture-named production paths', () => {
  // No existing config, environment, service, or output is reused or removed.
  const cwd = mkdtempSync(join(tmpdir(), 'rhf-structure-'));
  const owner = 'packages/react/src/components/FixtureExample';
  for (const directory of [owner, 'apps/playground/src', 'examples'])
    mkdirSync(join(cwd, directory), { recursive: true });
  writeFileSync(join(cwd, 'tsconfig.json'), '{}', { flag: 'wx' });
  const path = join(cwd, owner, 'FixtureExample.tsx');
  writeFileSync(join(cwd, owner, 'FixtureExample.test.tsx'), '// behavior fixture', { flag: 'wx' });
  const run = () =>
    execFileSync(process.execPath, [checker], { cwd, encoding: 'utf8', stdio: 'pipe' });
  writeFileSync(
    path,
    'export const FixtureExample = memo(function Implementation() { return <div />; });',
    { flag: 'wx' },
  );
  expect(JSON.parse(run()).components).toHaveLength(1);
  for (const sibling of [
    'function Sibling() { return null; }',
    'const Sibling = () => <span />;',
    'const Sibling = memo(function Sibling() { return null; });',
    'const Sibling = React.memo(Imported);',
    'export default () => <div />;',
    'export const Sibling = class extends React.Component { render() { return <span />; } };',
    'export default function sibling() { return <span />; }',
    'export const Sibling = true ? (() => <span />) : (() => <div />);',
  ]) {
    writeFileSync(path, `export const FixtureExample = () => <div />;\n${sibling}`);
    let failure;
    try {
      run();
    } catch (error) {
      failure = error;
    }
    expect(failure?.status).toBe(1);
    expect(String(failure?.stderr)).toContain('multiple React components');
  }
});

it('rejects missing colocated tests and runtime cycles at the CLI boundary', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'rhf-structure-boundary-'));
  const owner = 'packages/react/src/components/Example';
  for (const directory of [owner, 'apps/playground/src', 'examples'])
    mkdirSync(join(cwd, directory), { recursive: true });
  writeFileSync(join(cwd, 'tsconfig.json'), '{}', { flag: 'wx' });
  writeFileSync(join(cwd, owner, 'Example.tsx'), 'export const Example = () => null;', {
    flag: 'wx',
  });
  const run = () => {
    try {
      execFileSync(process.execPath, [checker], { cwd, encoding: 'utf8', stdio: 'pipe' });
    } catch (error) {
      return String(error.stderr);
    }
    return '';
  };
  expect(run()).toContain('focused colocated test');
  writeFileSync(join(cwd, owner, 'Example.test.tsx'), '// focused behavior fixture', {
    flag: 'wx',
  });
  writeFileSync(
    join(cwd, owner, 'first.ts'),
    'import { second } from "./second"; export const first = () => second;',
    { flag: 'wx' },
  );
  writeFileSync(
    join(cwd, owner, 'second.ts'),
    'import { first } from "./first"; export const second = () => first;',
    { flag: 'wx' },
  );
  expect(run()).toContain('Runtime import cycle');
});

it('rejects coverage suppression in production sources', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'rhf-coverage-suppression-'));
  for (const directory of ['packages/example/src/utils', 'apps/playground/src', 'examples'])
    mkdirSync(join(cwd, directory), { recursive: true });
  writeFileSync(join(cwd, 'tsconfig.json'), '{}', { flag: 'wx' });
  for (const provider of ['v8', 'istanbul', 'c8']) {
    writeFileSync(
      join(cwd, 'packages/example/src/utils/value.ts'),
      `/* ${provider} ignore next */\nexport const value = () => 1;`,
    );
    expect(() =>
      execFileSync(process.execPath, [checker], { cwd, encoding: 'utf8', stdio: 'pipe' }),
    ).toThrow('coverage-ignore pragmas are forbidden');
  }
});
