Apply the files in this patch over the same relative paths in your wc-intelligence-agent project.
Files included:
- .env.example (sanitized; no credentials)
- scripts/migrate.ts
- scripts/seed.ts
- src/lib/db.ts
- src/app/api/health/route.ts
- src/app/page.tsx (shows actual development error detail)
- README_DATABASE_SETUP.md

Do not overwrite your .env.local. Create or edit that file locally and keep it private.
