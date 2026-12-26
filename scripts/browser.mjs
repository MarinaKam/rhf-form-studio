import { preview } from 'vite';
import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// This process owns only this newly created HTTP server and unique test output directory.
const output = await mkdtemp(join(tmpdir(), 'rhf-browser-'));
const server = await preview({
  configFile: 'apps/playground/vite.config.ts',
  preview: { host: '127.0.0.1', port: 0, strictPort: true, open: false },
});
const address = server.httpServer.address();
if (!address || typeof address === 'string') throw new Error('Expected isolated TCP listener');
let child;
const close = () => server.httpServer.close();
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    child?.kill(signal);
    close();
  });
try {
  child = spawn(
    process.execPath,
    ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        RHF_TEST_BASE_URL: `http://127.0.0.1:${address.port}`,
        RHF_TEST_OUTPUT: output,
      },
    },
  );
  process.exitCode = await new Promise((resolve) =>
    child.once('exit', (code) => resolve(code ?? 1)),
  );
} finally {
  close();
  console.log(`Browser evidence: ${output}`);
}
