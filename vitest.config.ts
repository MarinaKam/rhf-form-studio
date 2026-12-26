import { sourceAliases } from './config/sourceAliases.ts';
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      ...sourceAliases,
      ...Object.fromEntries(
        ['schema', 'react', 'ui', 'builder'].map((n) => [
          `rhf-form-studio/${n}`,
          fileURLToPath(
            new URL(
              mode === 'consumer' ? `./dist/${n}.js` : `./packages/${n}/src/index.ts`,
              import.meta.url,
            ),
          ),
        ]),
      ),
    },
  },
  test: {
    ...(mode === 'consumer' ? { include: ['tests/acceptance.test.tsx'] } : {}),
    coverage: {
      provider: 'v8',
      include: [
        'packages/*/src/**/*.{ts,tsx}',
        'apps/playground/src/**/*.{ts,tsx}',
        'examples/**/*.{ts,tsx}',
      ],
      exclude: ['**/*.test.{ts,tsx}', '**/*.d.ts'],
      reporter: ['text', 'json', 'json-summary'],
      thresholds: { perFile: true, statements: 100, branches: 100, functions: 100, lines: 100 },
    },
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/browser/**'],
  },
}));
