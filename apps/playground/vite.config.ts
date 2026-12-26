import { sourceAliases } from '../../config/sourceAliases.ts';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root,
  resolve: { alias: sourceAliases },
  build: { outDir: 'dist', emptyOutDir: true },
});
