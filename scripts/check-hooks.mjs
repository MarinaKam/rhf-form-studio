import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import {
  mkdtemp,
  readFile,
  writeFile,
  mkdir,
  copyFile,
  symlink,
  rm,
  rename,
  lstat,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const runFile = promisify(execFile);
const source = fileURLToPath(new URL('..', import.meta.url));
const identity = execFileSync('git', ['log', '-1', '--format=%an%n%ae'], {
  cwd: source,
  encoding: 'utf8',
})
  .trim()
  .split('\n');
assert.equal(identity.length, 2, 'A real repository author is required for disposable commits');
const owned = [];
const env = {
  ...process.env,
  HUSKY: '1',
  HUSKY_SKIP_HOOKS: undefined,
  GIT_INDEX_FILE: undefined,
  GIT_DIR: undefined,
  GIT_WORK_TREE: undefined,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: identity[0],
  GIT_AUTHOR_EMAIL: identity[1],
  GIT_COMMITTER_NAME: identity[0],
  GIT_COMMITTER_EMAIL: identity[1],
};
async function run(cwd, command, args, success = true) {
  try {
    const result = await runFile(command, args, { cwd, env, maxBuffer: 2 ** 20 });
    assert.ok(success, `Expected rejection: ${command} ${args.join(' ')}`);
    return result.stdout;
  } catch (error) {
    if (success || !error.code || typeof error.code !== 'number') throw error;
    return `${error.stdout}\n${error.stderr}`;
  }
}
const git = (cwd, ...args) => run(cwd, 'git', args);
async function createFixture(label) {
  const cwd = await mkdtemp(join(tmpdir(), `rhf-hooks-${label}-`));
  owned.push(cwd);
  await mkdir(join(cwd, '.husky'));
  await copyFile(join(source, '.husky/pre-commit'), join(cwd, '.husky/pre-commit'));
  await mkdir(join(cwd, 'scripts'));
  await copyFile(join(source, 'scripts/staged-check.mjs'), join(cwd, 'scripts/staged-check.mjs'));
  await symlink(join(source, 'node_modules'), join(cwd, 'node_modules'), 'dir');
  await writeFile(
    join(cwd, 'package.json'),
    JSON.stringify({
      private: true,
      type: 'module',
      scripts: { prepare: 'husky', typecheck: 'tsc --noEmit' },
    }),
  );
  await writeFile(
    join(cwd, 'eslint.config.js'),
    'export default [{files:["**/*.js"],rules:{"no-debugger":"error","semi":["error","always"]}}];\n',
  );
  await writeFile(
    join(cwd, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { strict: true, skipLibCheck: true, types: [] },
      include: ['*.ts'],
    }),
  );
  await writeFile(join(cwd, '.gitignore'), 'node_modules\n.husky/_/\n.env\n');
  await writeFile(
    join(cwd, 'sample.js'),
    'export const value = 1;\n\n\n\n\n\nexport const untouched = 1;\n',
  );
  await writeFile(join(cwd, 'types.ts'), 'export const count: number = 1;\n');
  await writeFile(join(cwd, '.env'), 'SYNTHETIC_TEST_SENTINEL=do-not-touch\n');
  await git(cwd, 'init', '--quiet');
  await git(cwd, 'config', 'user.name', identity[0]);
  await git(cwd, 'config', 'user.email', identity[1]);
  await git(cwd, 'add', '.');
  // Seed before hook installation; all commits after installation exercise the real hook.
  await git(cwd, 'commit', '--quiet', '-m', 'Synthetic hook fixture');
  await run(cwd, 'npm', ['run', 'prepare']);
  assert.equal((await git(cwd, 'config', 'core.hooksPath')).trim(), '.husky/_');
  return cwd;
}
async function snapshot(cwd) {
  return {
    index: await git(cwd, 'diff', '--cached', '--binary'),
    worktree: await git(cwd, 'diff', '--binary'),
    sample: await readFile(join(cwd, 'sample.js'), 'utf8'),
    sentinel: await readFile(join(cwd, '.env'), 'utf8'),
  };
}
async function partial(cwd, staged) {
  await writeFile(join(cwd, 'sample.js'), `${staged}\n\n\n\n\n\nexport const untouched = 1;\n`);
  await git(cwd, 'add', 'sample.js');
  await writeFile(join(cwd, 'sample.js'), `${staged}\n\n\n\n\n\nexport const untouched = 42;\n`);
}
async function successCase() {
  const cwd = await createFixture('success');
  await partial(cwd, 'export const value=2');
  await writeFile(join(cwd, 'unrelated.txt'), 'private unrelated work\n');
  const before = await snapshot(cwd);
  await git(cwd, 'commit', '--quiet', '-m', 'Exercise partial staging');
  const committed = await git(cwd, 'show', 'HEAD:sample.js');
  assert.match(committed, /export const value = 2;/);
  assert.match(committed, /untouched = 1;/);
  assert.doesNotMatch(committed, /42/);
  assert.equal(await readFile(join(cwd, 'sample.js'), 'utf8'), before.sample);
  assert.equal(await readFile(join(cwd, 'unrelated.txt'), 'utf8'), 'private unrelated work\n');
  assert.equal(await readFile(join(cwd, '.env'), 'utf8'), before.sentinel);
  assert.equal(await git(cwd, 'diff', '--cached'), '');
  assert.equal(await git(cwd, 'stash', 'list'), '');
}
async function alternateCommitIndex() {
  const cwd = await createFixture('all');
  await writeFile(join(cwd, 'sample.js'), 'export const value=7\n');
  await git(cwd, 'commit', '--all', '--quiet', '-m', 'Exercise Git alternate index');
  assert.match(await git(cwd, 'show', 'HEAD:sample.js'), /value = 7;/);
  assert.equal(await readFile(join(cwd, 'sample.js'), 'utf8'), 'export const value=7\n');
}

async function pathSpecificCommit() {
  for (const withOther of [false, true]) {
    const cwd = await createFixture(withOther ? 'path-specific-other' : 'path-specific');
    if (withOther) {
      await writeFile(join(cwd, 'types.ts'), 'export const count: number = 17;\n');
      await git(cwd, 'add', 'types.ts');
      await writeFile(join(cwd, 'types.ts'), 'export const count: number = 99;\n');
    }
    await writeFile(join(cwd, 'sample.js'), 'export const value=8\n');
    const before = await snapshot(cwd);
    const head = await git(cwd, 'rev-parse', 'HEAD');
    const result = await run(
      cwd,
      'git',
      ['commit', '--quiet', '-m', 'Only selected path', '--', 'sample.js'],
      false,
    );
    assert.match(result, /Path-only\/--only commits and custom indexes are unsupported/);
    assert.equal(await git(cwd, 'rev-parse', 'HEAD'), head);
    assert.deepEqual(await snapshot(cwd), before);
    if (withOther)
      assert.equal(
        await readFile(join(cwd, 'types.ts'), 'utf8'),
        'export const count: number = 99;\n',
      );
  }
}
async function typedModuleExtensions() {
  const cwd = await createFixture('typed-modules');
  await writeFile(
    join(cwd, 'eslint.config.js'),
    'export default [{files:["**/*.{js,mts,cts}"],rules:{"no-debugger":"error","semi":["error","always"]}}];\n',
  );
  for (const ext of ['mts', 'cts'])
    await writeFile(join(cwd, `module.${ext}`), 'export const value=9\n');
  await git(cwd, 'add', 'eslint.config.js', 'module.mts', 'module.cts');
  await git(cwd, 'commit', '--quiet', '-m', 'Format typed module variants');
  for (const ext of ['mts', 'cts']) {
    assert.match(await git(cwd, 'show', `HEAD:module.${ext}`), /value = 9;/);
    assert.equal(await readFile(join(cwd, `module.${ext}`), 'utf8'), 'export const value=9\n');
  }
  await writeFile(join(cwd, 'module.mts'), 'debugger; export const value=10\n');
  await git(cwd, 'add', 'module.mts');
  const before = await snapshot(cwd);
  const result = await run(
    cwd,
    'git',
    ['commit', '--quiet', '-m', 'Reject typed module lint'],
    false,
  );
  assert.match(result, /Commit blocked/);
  assert.deepEqual(await snapshot(cwd), before);
}

async function renameDeleteAndOddNames() {
  const cwd = await createFixture('names');
  const names = ['space name.js', '-leading.js', 'bracket[1].js', 'line\nbreak.js'];
  await git(cwd, 'mv', 'sample.js', names[0]);
  for (const name of names) await writeFile(join(cwd, name), 'export const value=9\n');
  await writeFile(join(cwd, 'removed.txt'), 'delete me');
  await git(cwd, 'add', '--', ...names, 'removed.txt');
  await git(cwd, 'commit', '--quiet', '-m', 'Renames and literal filenames');
  for (const name of names) {
    assert.match(await git(cwd, 'show', `HEAD:${name}`), /value = 9;/);
    assert.equal(await readFile(join(cwd, name), 'utf8'), 'export const value=9\n');
  }
  await git(cwd, 'rm', '--', 'removed.txt');
  await writeFile(
    join(cwd, names[0]),
    'debugger; // unstaged error must not enter deletion commit\n',
  );
  await git(cwd, 'commit', '--quiet', '-m', 'Deletion without unrelated edits');
  assert.equal(
    await readFile(join(cwd, names[0]), 'utf8'),
    'debugger; // unstaged error must not enter deletion commit\n',
  );
  assert.equal(await git(cwd, 'ls-tree', 'HEAD', '--', 'removed.txt'), '');
}

async function typedExtensionLintFailure(extension) {
  const cwd = await createFixture(`extension-${extension}`);
  await writeFile(
    join(cwd, 'eslint.config.js'),
    'export default [{files:["**/*.{js,mts,cts}"],rules:{"no-debugger":"error"}}];\n',
  );
  await git(cwd, 'add', 'eslint.config.js');
  const name = `blocked.${extension}`;
  await writeFile(join(cwd, name), 'debugger; export const value=1;\n');
  await git(cwd, 'add', '--', name);
  const before = await snapshot(cwd);
  const result = await run(
    cwd,
    'git',
    ['commit', '--quiet', '-m', 'Must lint typed extension'],
    false,
  );
  assert.match(result, /Commit blocked/);
  assert.deepEqual(await snapshot(cwd), before);
}

async function lintFailure() {
  const cwd = await createFixture('lint-failure');
  await partial(cwd, 'debugger; export const value=2');
  const before = await snapshot(cwd);
  const result = await run(cwd, 'git', ['commit', '--quiet', '-m', 'Must reject lint'], false);
  assert.match(result, /Commit blocked/);
  assert.deepEqual(
    await snapshot(cwd),
    before,
    'Lint failure restores index and partial unstaged edits',
  );
  assert.equal(await git(cwd, 'stash', 'list'), '');
}
async function typeFailure() {
  const cwd = await createFixture('type-failure');
  await partial(cwd, 'export const value=2');
  await writeFile(join(cwd, 'types.ts'), 'export const count: number = "bad";\n');
  await git(cwd, 'add', 'types.ts');
  const head = await git(cwd, 'rev-parse', 'HEAD');
  const before = await snapshot(cwd);
  const result = await run(cwd, 'git', ['commit', '--quiet', '-m', 'Must reject type'], false);
  assert.match(result, /Commit blocked: staged checks failed/);
  assert.equal(await git(cwd, 'rev-parse', 'HEAD'), head);
  assert.deepEqual(await snapshot(cwd), before);
  assert.match(await git(cwd, 'show', ':sample.js'), /untouched = 1;/);
  assert.equal(await readFile(join(cwd, 'sample.js'), 'utf8'), before.sample);
  assert.equal(await readFile(join(cwd, '.env'), 'utf8'), before.sentinel);
}
async function symlinkFailure() {
  const cwd = await createFixture('symlink');
  const target = join(cwd, 'private.txt');
  await writeFile(target, 'preserve raw bytes   \n');
  await symlink(target, join(cwd, 'linked.js'));
  await git(cwd, 'add', 'linked.js');
  const result = await run(cwd, 'git', ['commit', '--quiet', '-m', 'Must reject link'], false);
  assert.match(result, /Symlink/);
  assert.equal(await readFile(target, 'utf8'), 'preserve raw bytes   \n');
}
async function indexSymlinkFailure() {
  const cwd = await createFixture('index-symlink');
  await partial(cwd, 'export const value=2');
  const index = join(cwd, '.git/index');
  const target = join(cwd, '.git/index-owned');
  await rename(index, target);
  const original = await readFile(target);
  await symlink(target, index);
  const before = await readFile(join(cwd, 'sample.js'));
  const result = await run(cwd, 'node', ['scripts/staged-check.mjs'], false);
  assert.match(result, /Index must be a regular file/);
  assert.ok((await lstat(index)).isSymbolicLink());
  assert.ok((await readFile(target)).equals(original));
  assert.ok((await readFile(join(cwd, 'sample.js'))).equals(before));
}
async function gated(cwd) {
  const ready = join(cwd, 'ready');
  const release = join(cwd, 'release');
  await writeFile(
    join(cwd, 'gate.mjs'),
    `import {writeFile,access} from "node:fs/promises";
await writeFile(${JSON.stringify(ready)}, "ready");
const until=Date.now()+15000;
while(true){try{await access(${JSON.stringify(release)});break;}catch{if(Date.now()>until)throw Error("Gate timeout");await new Promise(r=>setTimeout(r,25));}}
`,
  );
  const manifest = JSON.parse(await readFile(join(cwd, 'package.json'), 'utf8'));
  manifest.scripts.typecheck = 'node gate.mjs && tsc --noEmit';
  await writeFile(join(cwd, 'package.json'), JSON.stringify(manifest));
  await git(cwd, 'add', 'gate.mjs', 'package.json');
  await partial(cwd, 'export const value=3');
  const child = spawn('git', ['commit', '--quiet', '-m', 'Gated commit'], {
    cwd,
    env,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (data) => {
    output += data;
  });
  child.stderr.on('data', (data) => {
    output += data;
  });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code, signal) => resolve({ code, signal, output }));
  });
  for (let attempt = 0; attempt < 400; attempt++) {
    try {
      await readFile(ready);
      return { child, done, release };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }
  process.kill(-child.pid, 'SIGTERM');
  await done;
  throw new Error('Isolated hook gate did not start');
}
async function concurrentEditor() {
  const cwd = await createFixture('editor');
  const gate = await gated(cwd);
  const replacement = 'export const value = 999; // Concurrent editor owns these bytes\n';
  await writeFile(join(cwd, 'sample.js'), replacement);
  await writeFile(gate.release, 'continue');
  const result = await gate.done;
  assert.equal(result.code, 0, result.output);
  assert.equal(await readFile(join(cwd, 'sample.js'), 'utf8'), replacement);
  assert.match(await git(cwd, 'show', 'HEAD:sample.js'), /value = 3;/);
}
async function concurrentIndex() {
  const cwd = await createFixture('index');
  const gate = await gated(cwd);
  await writeFile(join(cwd, 'other.txt'), 'another actor staged this\n');
  await git(cwd, 'add', 'other.txt');
  const before = await snapshot(cwd);
  await writeFile(gate.release, 'continue');
  const result = await gate.done;
  assert.notEqual(result.code, 0);
  assert.match(result.output, /Index changed during checks/);
  assert.deepEqual(await snapshot(cwd), before);
}
async function interruptionRetry() {
  const cwd = await createFixture('interrupt');
  const gate = await gated(cwd);
  const before = await snapshot(cwd);
  process.kill(-gate.child.pid, 'SIGTERM');
  const result = await gate.done;
  assert.ok(result.code !== 0 || result.signal);
  assert.deepEqual(await snapshot(cwd), before);
  await writeFile(gate.release, 'continue');
  await git(cwd, 'commit', '--quiet', '-m', 'Retry interrupted staged checks');
  assert.match(await git(cwd, 'show', 'HEAD:sample.js'), /value = 3;/);
  assert.equal(await readFile(join(cwd, 'sample.js'), 'utf8'), before.sample);
}
async function existingLock() {
  const cwd = await createFixture('lock');
  await partial(cwd, 'export const value=2');
  const before = await snapshot(cwd);
  const lockPath = join(cwd, '.git/index.lock');
  await writeFile(lockPath, 'owned by another index writer', { flag: 'wx' });
  const result = await run(cwd, 'node', ['scripts/staged-check.mjs'], false);
  assert.match(result, /EEXIST/);
  assert.equal(await readFile(lockPath, 'utf8'), 'owned by another index writer');
  assert.deepEqual(await snapshot(cwd), before);
}
try {
  // Separate private git directories prove parallel runs do not share an index or stash.
  const results = await Promise.allSettled([
    successCase(),
    successCase(),
    lintFailure(),
    typeFailure(),
    symlinkFailure(),
    indexSymlinkFailure(),
    alternateCommitIndex(),
    pathSpecificCommit(),
    typedModuleExtensions(),
    renameDeleteAndOddNames(),
    typedExtensionLintFailure('mts'),
    typedExtensionLintFailure('cts'),
    concurrentEditor(),
    concurrentIndex(),
    interruptionRetry(),
    existingLock(),
  ]);
  const failures = results
    .filter((result) => result.status === 'rejected')
    .map((result) => result.reason);
  if (failures.length) throw new AggregateError(failures, 'Hook preservation matrix failed');
  console.log(
    'Hook integration: partial staging, unrelated/config preservation, lint and type rejection, symlink guard, concurrent editor/index preservation, interruption/retry, existing index lock and concurrent private repositories verified.',
  );
} finally {
  for (const cwd of owned) {
    assert.equal(resolve(cwd), cwd);
    assert.ok(cwd.startsWith(join(tmpdir(), 'rhf-hooks-')));
    await rm(cwd, { recursive: true, force: true });
  }
}
