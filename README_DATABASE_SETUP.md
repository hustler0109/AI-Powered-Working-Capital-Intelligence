# Database connection and setup

## 1. Configure the local environment

From the project root, copy `.env.example` to `.env.local`. Edit `.env.local` and set the PostgreSQL connection string for your local installation. Do not commit `.env.local` and do not put credentials in `.env.example`.

Example format:

`DATABASE_URL=postgres://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/working_capital_intelligence`

The database named `working_capital_intelligence` must already exist. Create it in pgAdmin or with `createdb`/`psql` if necessary.

## 2. Install dependencies

`npm install`

The migration and seed scripts use `@next/env` to load `.env.local`; this package is provided by the installed Next.js dependency.

## 3. Run migrations and import the CSV data

`npm run db:setup`

This applies the SQL files in `db/migrations` and imports the CSVs from `data`. The seed script runs in a transaction and rolls back the import if a table fails.

## 4. Check the connection

Start the app with `npm run dev`, then open `http://localhost:3000/api/health`.

A successful response includes `"database":"connected"`. If it fails, read the `detail` field. Common causes are a stopped PostgreSQL service, an incorrect username/password, a missing database, or a wrong port.

## 5. Restart after changing environment variables

Stop Next.js with Ctrl+C and start it again with `npm run dev` after editing `.env.local`.
