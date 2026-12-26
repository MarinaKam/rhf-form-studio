// Format a private index snapshot. The user's working tree is never written.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, open, rename, rm, symlink, lstat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const execute = promisify(execFile);
const root = process.cwd();
let temp;
let lock;
let lockHandle;
let interrupted = false;
const children = new Set();
const stop = () => {
  interrupted = true;
  for (const child of children) child.kill('SIGTERM');
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
async function run(command, args, cwd = root, env = process.env) {
  if (interrupted) throw new Error('Interrupted before publishing the staged snapshot');
  const task = execute(command, args, { cwd, env, maxBuffer: 8 * 1024 * 1024 });
  children.add(task.child);
  try {
    return (await task).stdout;
  } finally {
    children.delete(task.child);
  }
}
try {
  const index = resolve(root, (await run('git', ['rev-parse', '--git-path', 'index'])).trim());
  const canonical = resolve(
    root,
    (
      await run('git', ['rev-parse', '--git-path', 'index'], root, {
        ...process.env,
        GIT_INDEX_FILE: undefined,
      })
    ).trim(),
  );
  if (index !== canonical && index !== `${canonical}.lock`) {
    throw new Error(
      'Path-only/--only commits and custom indexes are unsupported. Stage selected files with git add, then run git commit without path arguments. No changes were published.',
    );
  }

  const indexState = await lstat(index);
  if (!indexState.isFile() || indexState.isSymbolicLink())
    throw new Error('Index must be a regular file, not a symlink');
  const original = await readFile(index);
  temp = await mkdtemp(join(tmpdir(), 'rhf-staged-'));
  const snapshotIndex = join(temp, 'index');
  await writeFile(snapshotIndex, original, { mode: 0o600, flag: 'wx' });
  const env = { ...process.env, GIT_INDEX_FILE: snapshotIndex };
  const entries = (await run('git', ['ls-files', '--stage', '-z'], root, env))
    .split('\0')
    .filter(Boolean);
  for (const entry of entries) {
    if (!/^100(?:644|755) [a-f0-9]+ 0\t/.test(entry)) {
      throw new Error(
        'Symlink, submodule or unresolved index entry: staged snapshot cannot be checked safely',
      );
    }
  }
  const changed = (
    await run('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'], root, env)
  )
    .split('\0')
    .filter(Boolean);
  // Also reject a working-tree link substituted for a regular staged file.
  for (const file of changed) {
    try {
      if ((await lstat(join(root, file))).isSymbolicLink())
        throw new Error(`Working-tree symlink: ${file}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const checkout = join(temp, 'checkout');
  await run('git', ['checkout-index', '--all', `--prefix=${checkout}/`], root, env);
  await symlink(join(root, 'node_modules'), join(checkout, 'node_modules'), 'dir');
  const scripts = changed.filter((file) => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(file));
  const formatted = changed.filter((file) =>
    /\.(?:[cm]?[jt]s|[jt]sx|jsonc?|md|css|html|ya?ml)$/.test(file),
  );
  if (scripts.length)
    await run(join(root, 'node_modules/.bin/eslint'), ['--fix', '--', ...scripts], checkout);
  if (formatted.length)
    await run(join(root, 'node_modules/.bin/prettier'), ['--write', '--', ...formatted], checkout);
  await run('npm', ['run', 'typecheck'], checkout, {
    ...process.env,
    GIT_INDEX_FILE: undefined,
    GIT_DIR: undefined,
    GIT_WORK_TREE: undefined,
  });
  for (const file of formatted) {
    const hash = (await run('git', ['hash-object', '-w', '--', join(checkout, file)])).trim();
    const entry = entries.find((value) => value.slice(value.indexOf('\t') + 1) === file);
    await run(
      'git',
      ['update-index', '--add', '--cacheinfo', entry.slice(0, 6), hash, file],
      root,
      env,
    );
  }
  if (interrupted) throw new Error('Interrupted before publishing the staged snapshot');
  const lockPath = `${index}.lock`;
  lockHandle = await open(lockPath, 'wx', 0o600);
  lock = lockPath;
  const currentIndexState = await lstat(index);
  if (
    !currentIndexState.isFile() ||
    currentIndexState.isSymbolicLink() ||
    currentIndexState.ino !== indexState.ino ||
    currentIndexState.dev !== indexState.dev ||
    !(await readFile(index)).equals(original)
  )
    throw new Error(
      'Index changed during checks; retry your commit. No staged changes were published',
    );
  await lockHandle.writeFile(await readFile(snapshotIndex));
  await lockHandle.close();
  lockHandle = undefined;
  if (interrupted) throw new Error('Interrupted before publishing the staged snapshot');
  await rename(lock, index);
  lock = undefined;
  console.log(
    'Staged lint/format and typecheck succeeded. Working-tree bytes were preserved; formatting applies to the commit snapshot.',
  );
} catch (error) {
  console.error(
    'Commit blocked: staged checks failed. Working-tree content and staged snapshot were not changed by the checks.',
  );
  if (error.stdout) console.error(error.stdout);
  if (error.stderr) console.error(error.stderr);
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (lockHandle) await lockHandle.close();
  if (lock) await rm(lock, { force: true });
  if (temp) await rm(temp, { recursive: true, force: true });
}
