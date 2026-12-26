import next from 'next';
import { createServer } from 'node:http';
const app = next({ dev: false, hostname: '127.0.0.1' });
await app.prepare();
const server = createServer(app.getRequestHandler());
server.listen(0, '127.0.0.1', () =>
  console.log(`CONSUMER_URL=http://127.0.0.1:${server.address().port}`),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    server.close(() => process.exit(0));
  });
