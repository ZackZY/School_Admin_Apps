import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { createPool, migrate } from '../src/database.js';

export async function startTestApp() {
  const schema = 'school_test_' + randomUUID().replaceAll('-', '');
  const admin = createPool();
  const pool = createPool(schema);
  await admin.query(`CREATE SCHEMA ${schema}`);
  async function cleanup() {
    await pool.end();
    try { await admin.query(`DROP SCHEMA ${schema} CASCADE`); }
    finally { await admin.end(); }
  }
  try {
    await migrate(pool);
    const server = createApp(pool).listen(0, '127.0.0.1');
    await once(server, 'listening');
    return {
      url: 'http://127.0.0.1:' + (server.address() as AddressInfo).port,
      async close() {
        await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
        await cleanup();
      },
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
}
