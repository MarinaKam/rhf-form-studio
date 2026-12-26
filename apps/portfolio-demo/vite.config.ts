import { sourceAliases } from '../../config/sourceAliases.ts';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

// Static, self-contained build for embedding in another site: relative asset
// paths, no source maps.
export default defineConfig({
  root,
  base: './',
  resolve: { alias: sourceAliases },
  build: { outDir: 'dist', emptyOutDir: true, sourcemap: false },
});
