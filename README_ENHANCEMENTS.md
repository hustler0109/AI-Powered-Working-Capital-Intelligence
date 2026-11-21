# Document 13 enhancements port

This working copy incorporates the enhancements described in **Document 13** into the supplied `wc-intelligence-agent` baseline.

## Included

- Evidence-first finance engine for AR/AP balances, ageing, concentration, collection priorities, billing shortfall, vendor priorities and exception queues.
- Customer risk detail page with source invoice/dispute/follow-up evidence.
- Read-only action queue. No payment initiation, approval, write-off or ledger mutation is exposed.
- Methodology page with live database checks, definitions and explicit unsupported metrics.
- Deterministic offline finance agent when `LLAMA_BASE_URL` is not set. This keeps the app usable without an LLM server and uses PostgreSQL calculations as the source of figures.
- Optional Llama path (Ollama or any OpenAI-compatible host) is configured through `LLAMA_BASE_URL`, `LLAMA_MODEL` and `LLAMA_API_KEY`.
- Figure-verification helper and an executable reconciliation smoke check.
- Separate treatment of unallocated AR receipts and AP payments; they are never netted into invoice/bill settlement.
- Responsive ledger-style UI with overview, receivables, payables, actions, exceptions, customer risk and methodology screens.

## Validation

`npm run typecheck` passes in the supplied environment.

Run the database-backed enhancement check from the project root after PostgreSQL is running and `.env.local` points to the working-capital database:

```powershell
npm run verify:enhancements
```

Then start the app as usual:

```powershell
npm run dev
```

The agent page will automatically use deterministic offline answers if `LLAMA_BASE_URL` is not configured.
