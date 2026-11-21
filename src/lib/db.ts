import { loadEnvConfig } from '@next/env';
import { Pool } from 'pg';
import { readDatabaseConfig } from './db-config';

loadEnvConfig(process.cwd());

const globalForPg = globalThis as unknown as { pgPool?: Pool };
const parsed = readDatabaseConfig();

// Always pass a string password to pg. If config is invalid, db.query rejects
// with the actionable validation message before attempting a network request.
const pool =
  globalForPg.pgPool ??
  new Pool({
    ...(parsed.ok
      ? parsed.config
      : {
          host: '127.0.0.1',
          port: 5432,
          user: '',
          password: '',
          database: '',
        }),
    max: 10,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    ssl:
      process.env.DATABASE_SSL === 'true'
        ? { rejectUnauthorized: false }
        : undefined,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPg.pgPool = pool;
}

export const db = {
  async query(text: string, values?: unknown[]) {
    if (!parsed.ok) {
      throw new Error(parsed.error);
    }

    return pool.query(text, values as any[] | undefined);
  },
};

export function getDatabaseConfigError(): string | null {
  return parsed.ok ? null : parsed.error;
}