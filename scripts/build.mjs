import { build } from 'tsup';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';

await build({
  entry: Object.fromEntries(
    ['schema', 'react', 'ui', 'builder'].map((name) => [name, `packages/${name}/src/index.ts`]),
  ),
  outDir: 'dist',
  format: ['esm'],
  dts: true,
  splitting: true,
  clean: true,
  metafile: true,
  external: ['react', 'react-dom', 'react-hook-form'],
});

// Client boundaries apply only to interactive entries; schema remains usable on a server.
for (const name of ['react', 'ui', 'builder']) {
  const file = `dist/${name}.js`;
  await writeFile(file, `"use client";\n${await readFile(file, 'utf8')}`);
}

for (const args of [
  ['node_modules/vite/bin/vite.js', 'build', '--config', 'apps/playground/vite.config.ts'],
  ['scripts/check-exports.mjs'],
]) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
