import { createApp } from './app.js';
import { createPool, migrate } from './database.js';

const pool = createPool();
try {
  await migrate(pool);
  const port = Number(process.env.PORT ?? 3001);
  const server = createApp(pool).listen(port, () => console.log(`School Portal listening on port ${port}`));
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () => server.close(() => { void pool.end(); }));
  }
} catch (error) {
  console.error('School Portal startup failed', error);
  await pool.end();
  process.exitCode = 1;
}
