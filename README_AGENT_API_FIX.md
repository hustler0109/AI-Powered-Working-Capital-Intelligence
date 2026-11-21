# Finance Agent API diagnostic fix

This patch replaces two files:

- `src/app/api/agent/route.ts`
- `src/app/agent/page.tsx`

It adds:

- `GET /api/agent` database/key-presence diagnostic without exposing credentials.
- A PostgreSQL preflight query before any Llama request.
- Specific, safe messages for missing/invalid API keys, API quota/rate limits, and rejected requests.
- Server-side diagnostic logging for other failures without printing environment variables or headers.
- Safer validation of question/history inputs and tool limits.
- Structured evidence counts and source record IDs.
- The agent UI now displays the actual safe error returned by the API rather than replacing every failure with `Agent request failed`.

## Install

1. Stop Next.js with `Ctrl+C` in its terminal.
2. Extract this ZIP into the project root (`C:\Users\HOME\Downloads\wc-intelligence-agent`), preserving folders and allowing the two files to be replaced.
3. Confirm `.env.local` contains the `LLAMA_BASE_URL`/`LLAMA_MODEL` values (plus `LLAMA_API_KEY` for hosted providers) and the working PostgreSQL connection string. Do not share `.env.local` or screenshots of it.
4. Restart with `npm run dev`.
5. Open `http://localhost:3000/api/agent` in the browser. It should return `database: connected` and `mode: llm` when configured.
6. Test at `/agent` with: `Summarise our working capital position.`

If it still fails, copy the `[agent-api]` error line from the VS Code terminal, removing any credentials or personal data before sharing.
