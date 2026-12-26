import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  outputDir: process.env.RHF_TEST_OUTPUT ?? 'test-results',
  reporter: 'list',
  use: {
    baseURL: process.env.RHF_TEST_BASE_URL,
    headless: true,
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
