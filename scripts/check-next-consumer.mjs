import { spawn } from 'node:child_process';
import { mkdtemp, cp, readFile, writeFile, lstat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
const root = process.cwd();
const owned = await mkdtemp(join(tmpdir(), 'rhf-next-consumer-'));
const app = join(owned, 'app');
const children = new Set();
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    for (const child of children) child.kill(signal);
    process.exitCode = 1;
  });
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', HUSKY: '0' };
async function run(command, args, cwd = app) {
  const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  children.add(child);
  child.once('exit', () => children.delete(child));
  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk;
    process.stdout.write(chunk);
  });
  child.stderr.on('data', (chunk) => {
    output += chunk;
    process.stderr.write(chunk);
  });
  const code = await new Promise((done) => child.once('exit', done));
  if (code !== 0) throw new Error(`${command} failed (${code})`);
  return output;
}
await cp(join(root, 'tests/next-consumer'), app, { recursive: true });
const packed = await run(
  'npm',
  ['pack', '--ignore-scripts', '--json', '--pack-destination', owned],
  root,
);
const pack = JSON.parse(packed)[0];
const illegal = pack.files.filter(
  ({ path }) => !path.startsWith('dist/') && !['README.md', 'package.json'].includes(path),
);
if (illegal.length) throw new Error(`Unexpected packed files: ${illegal.map((file) => file.path)}`);
const manifest = JSON.parse(await readFile(join(app, 'package.json'), 'utf8'));
manifest.dependencies['rhf-form-studio'] = `file:${join(owned, pack.filename)}`;
await writeFile(join(app, 'package.json'), JSON.stringify(manifest, null, 2));
await run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund']);
// Real installed package files, not a workspace symlink or source aliases.
const installed = join(app, 'node_modules/rhf-form-studio');
if ((await lstat(installed)).isSymbolicLink()) throw new Error('Consumer must install a tarball');
await run(process.execPath, [
  '--input-type=module',
  '-e',
  `
  import { compileFormPlan } from 'rhf-form-studio/schema';
  console.log('Server schema import:', compileFormPlan({ version: 1, id: 'server', nodes: [] }).config.id);
`,
]);
await run(process.execPath, [
  'node_modules/typescript/bin/tsc',
  '--noEmit',
  '--moduleResolution',
  'bundler',
  '--module',
  'esnext',
  '--target',
  'es2022',
  '--jsx',
  'react-jsx',
  'typings.ts',
]);
await run(process.execPath, ['node_modules/next/dist/bin/next', 'build', '--webpack']);
let browser;
const server = spawn(process.execPath, ['server.mjs'], {
  cwd: app,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
children.add(server);
server.once('exit', () => children.delete(server));
const stop = () => server.kill('SIGTERM');
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, stop);
try {
  const url = await new Promise((done, reject) => {
    const timer = setTimeout(() => reject(new Error('Consumer startup timed out')), 30000);
    server.stdout.on('data', (chunk) => {
      const match = String(chunk).match(/CONSUMER_URL=(http:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        done(match[1]);
      }
    });
    server.stderr.on('data', (chunk) => process.stderr.write(chunk));
    server.once('exit', () => {
      clearTimeout(timer);
      reject(new Error('Consumer exited early'));
    });
  });
  const html = await (await fetch(url)).text();
  if (!html.includes('installed-consumer') || !html.includes('Initial'))
    throw new Error('Missing SSR content');
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(url);
  await page.getByTestId('hydrated').filter({ hasText: 'true' }).waitFor();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('');
  await page.getByRole('alert').filter({ hasText: 'Required' }).waitFor();
  const bindings = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    return {
      unique: new Set(ids).size === ids.length,
      whitespace: ids.some((id) => /\s/.test(id)),
      labels: [...document.querySelectorAll('label[for]')].every(
        (label) => ids.filter((id) => id === label.getAttribute('for')).length === 1,
      ),
      descriptions: [...document.querySelectorAll('[aria-describedby]')].every((input) =>
        input
          .getAttribute('aria-describedby')
          .split(/\s+/)
          .every((token) => ids.filter((id) => id === token).length === 1),
      ),
    };
  });
  if (!bindings.unique || bindings.whitespace || !bindings.labels || !bindings.descriptions)
    throw new Error('Installed consumer DOM identity violation');
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Installed edit');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  if (!(await page.getByLabel('Saved snapshot').textContent()).includes('Installed edit'))
    throw new Error('Save snapshot mismatch');
  await page.getByRole('button', { name: 'Add text field', exact: true }).click();
  await page.getByRole('button', { name: 'Apply configuration', exact: true }).click();
  if ((await page.getByRole('textbox').count()) < 3) throw new Error('Builder subpath failed');
  if (errors.length) throw new Error(`Hydration/console errors: ${errors.join('\n')}`);
  await page.screenshot({ path: join(owned, 'consumer.png'), fullPage: true });
  await writeFile(
    join(owned, 'evidence.json'),
    JSON.stringify(
      {
        node: process.version,
        next: manifest.dependencies.next,
        tarball: pack.filename,
        files: pack.files.map((file) => file.path),
        ssr: true,
        hydration: true,
        save: true,
        builder: true,
        errors,
      },
      null,
      2,
    ),
  );
  console.log(`Installed Next consumer verified; evidence=${owned}`);
} finally {
  await browser?.close();
  stop();
}
