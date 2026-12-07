import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Pool } from 'pg';

export const apiRoot = path.dirname(fileURLToPath(import.meta.resolve('@school/api/package.json')));

export function createPool(schema?: string) {
  return new Pool({
    connectionString: process.env.DATABASE_URL ?? 'postgres://school:school@127.0.0.1:5433/school',
    options: schema ? `-c search_path=${schema}` : undefined,
    connectionTimeoutMillis: 8000,
  });
}

export async function migrate(pool: Pool) {
  const directory = path.join(apiRoot, 'migrations');
  const files = (await readdir(directory)).filter(file => /^\d+_.*\.sql$/.test(file)).sort();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext(current_database()), hashtext(current_schema()))');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (filename text PRIMARY KEY)');
    const applied = await client.query<{ filename: string }>('SELECT filename FROM schema_migrations');
    const existing = new Set(applied.rows.map(row => row.filename));
    for (const file of files) {
      if (existing.has(file)) continue;
      await client.query(await readFile(path.join(directory, file), 'utf8'));
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
