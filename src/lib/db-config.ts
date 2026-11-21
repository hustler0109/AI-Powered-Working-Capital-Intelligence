export type DatabaseConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

export type DatabaseConfigResult =
  | { ok: true; config: DatabaseConfig }
  | { ok: false; error: string };

/** Parse and validate DATABASE_URL without ever returning/logging the password. */
export function readDatabaseConfig(
  raw = process.env.DATABASE_URL,
): DatabaseConfigResult {
  if (!raw || !raw.trim()) {
    return {
      ok: false,
      error:
        'DATABASE_URL is not set. Create .env.local in the project root; .env.example is only a template and is not loaded automatically.',
    };
  }

  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return {
      ok: false,
      error:
        'DATABASE_URL is not a valid URL. Expected postgresql://USERNAME:PASSWORD@HOST:5432/DATABASE.',
    };
  }

  if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') {
    return {
      ok: false,
      error: 'DATABASE_URL must start with postgres:// or postgresql://.',
    };
  }

  let user = '';
  let password = '';
  let database = '';
  try {
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
    database = decodeURIComponent(url.pathname.replace(/^\//, ''));
  } catch {
    return {
      ok: false,
      error:
        'DATABASE_URL contains invalid percent-encoding. URL-encode special characters in the username or password.',
    };
  }

  if (!user) {
    return { ok: false, error: 'DATABASE_URL is missing the PostgreSQL username.' };
  }
  if (!url.password || !password) {
    return {
      ok: false,
      error:
        'DATABASE_URL has no password. Set it in .env.local as postgres://USERNAME:YOUR_ACTUAL_PASSWORD@localhost:5432/DATABASE. Do not leave the password blank or use the example placeholder.',
    };
  }
  if (!url.hostname) {
    return { ok: false, error: 'DATABASE_URL is missing the PostgreSQL host.' };
  }
  if (!database) {
    return { ok: false, error: 'DATABASE_URL is missing the database name.' };
  }

  const port = url.port ? Number(url.port) : 5432;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, error: 'DATABASE_URL contains an invalid PostgreSQL port.' };
  }

  return {
    ok: true,
    config: {
      host: url.hostname,
      port,
      user,
      password,
      database,
    },
  };
}
