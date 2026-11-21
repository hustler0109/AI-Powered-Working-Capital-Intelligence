# PostgreSQL password / SCRAM fix

The error `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string` means node-postgres is trying to authenticate without receiving a string password. A common cause is that `.env.local` is missing, `DATABASE_URL` has no `:password@` section, or the user edited `.env.example` instead of `.env.local`.

## 1. Create the real local environment file

In the project root (the same directory as package.json), run:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` (not `.env.example`) and set:

```env
DATABASE_URL=postgresql://postgres:YOUR_ACTUAL_POSTGRES_PASSWORD@localhost:5432/working_capital_intelligence
LLAMA_BASE_URL=http://localhost:11434/v1
LLAMA_MODEL=llama3.1:8b
LLAMA_API_KEY=
```

Replace `YOUR_ACTUAL_POSTGRES_PASSWORD` with the password configured for your local PostgreSQL `postgres` role. Do not paste it into chat or screenshots.

If the password contains URL-reserved characters such as `@`, `:`, `/`, `#`, or `%`, percent-encode those characters in the URL password. For example, `@` becomes `%40` and `#` becomes `%23`.

## 2. Check the connection without displaying the password

```powershell
npx tsx scripts/check-db.ts
```

## 3. Apply migrations and import CSV data

```powershell
npm run db:setup
```

The seed script truncates and reloads the source data tables. Run it only when you intend to reset those imported tables.

## 4. Restart Next.js

Stop the dev server with Ctrl+C, then:

```powershell
npm run dev
```

Open `http://localhost:3000/api/health`. A healthy result has `"database":"connected"`.

Keep `.env.local` private and never commit it. `.env.example` must contain placeholders only.
