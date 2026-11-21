import { loadEnvConfig } from '@next/env';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';

// Next.js loads .env.local for the app; standalone tsx scripts must load it explicitly.
loadEnvConfig(process.cwd());

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is missing. Create .env.local in the project root.');
}

const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });

async function main() {
  const client = await pool.connect();
  try {
    const dir = path.join(process.cwd(), 'db', 'migrations');
    const files = (await readdir(dir)).filter((file) => file.endsWith('.sql')).sort();

    if (files.length === 0) {
      throw new Error(`No SQL migrations found in ${dir}`);
    }

    for (const file of files) {
      await client.query('BEGIN');
      try {
        const sql = await readFile(path.join(dir, file), 'utf8');
        await client.query(sql);
        await client.query('COMMIT');
        console.log(`Applied ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${String(error)}`);
      }
    }
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
