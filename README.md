# DDL Labs — Working Capital Intelligence

A Next.js application for exploring working-capital data, with a focus on accounts receivable (AR), accounts payable (AP), collection priorities, vendor payment priorities, customer risk, and financial exceptions.

The repository includes synthetic demonstration data, PostgreSQL migrations and views, a TypeScript financial logic layer, a web interface, and an AI-assisted finance agent.

> **Project status:** This is a reviewed development baseline, not a production-certified financial system. Review the implementation and security limitations below before using it with real financial data.

## Contents

- [What the application does](#what-the-application-does)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Data model and calculation rules](#data-model-and-calculation-rules)
- [Requirements](#requirements)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Available commands](#available-commands)
- [Application routes and API](#application-routes-and-api)
- [Finance agent](#finance-agent)
- [Validation and known limitations](#validation-and-known-limitations)
- [Security notes](#security-notes)
- [Suggested development entry points](#suggested-development-entry-points)

## What the application does

The project is intended to support finance teams investigating working-capital performance and operational exceptions. Its included data and application cover:

- Receivables and payables summaries and ageing.
- Customer and vendor profiles.
- Collection follow-ups and collection prioritisation.
- Vendor payment prioritisation.
- Customer risk analysis.
- Disputes, payment holds, adjustments, and exception indicators.
- Allocated and unallocated receipts and payments.
- An AI-assisted interface for asking questions about the available financial data.

The supplied dataset is synthetic demonstration data. It does not contain real customer or vendor information.

## Architecture

The main data flow is:

1. **CSV source data** in `data/` provides customer, vendor, invoice, receipt, payment, allocation, adjustment, dispute, follow-up, hold, and calendar records.
2. **PostgreSQL** stores the imported records. SQL migrations in `db/migrations/` define the schema and analytical views.
3. **Application data and finance logic** in `src/lib/` query the database and calculate financial metrics, rankings, and exceptions.
4. **Next.js pages and API routes** expose the results to the web interface.
5. **The finance agent** uses backend-defined financial tools to retrieve and explain results. It is intended to explain tool outputs rather than invent financial figures or initiate transactions.

## Repository layout

```text
.
├── data/                       # Synthetic CSV source data and data guide
├── db/
│   └── migrations/             # PostgreSQL schema and view migrations
├── docs/                       # Implementation status and review notes
├── public/                     # Static public assets
├── scripts/
│   ├── migrate.ts              # Applies database migrations
│   ├── seed.ts                 # Imports CSV data into PostgreSQL
│   └── verify-enhancements.ts  # Enhancement verification script
├── src/
│   ├── app/                    # Next.js pages and API routes
│   ├── components/             # Reusable UI components
│   ├── lib/                    # Database access and finance logic
│   └── styles/                 # Application styles
├── tests/
│   └── acceptance-checklist.md # Scenario and acceptance checklist
├── .env.example                # Environment variable template
├── package.json
├── package-lock.json
├── README_DATABASE_SETUP.md    # Additional database setup notes
└── tsconfig.json
```

Key areas:

- `data/README_Data_Guide.txt` describes the CSV files, relationships, reporting assumptions, and dataset limitations.
- `db/migrations/001_schema.sql` creates the database schema.
- `db/migrations/002_views.sql` creates the AR/AP balance views.
- `db/migrations/003_unallocated_cash_views.sql` creates views for unallocated receipts and payments.
- `src/lib/` contains database access and financial calculations.
- `src/lib/agent/` contains finance-agent tools and supporting logic.
- `scripts/` contains the database migration and seed utilities.

## Data model and calculation rules

### Dataset snapshot

The data guide specifies:

- **Dataset type:** Synthetic demonstration data.
- **Reporting as-of date:** `2025-12-31`.
- **Currency:** INR.

The CSV files include:

| File | Purpose |
|---|---|
| `customer_master.csv` | Customer profile, credit limit, terms, region, business unit, and salesperson |
| `vendor_master.csv` | Vendor profile, payment terms, MSME status, and criticality |
| `ar_invoices.csv` | Accounts receivable invoice headers and related dates/references |
| `ar_receipts.csv` | Customer receipts and bank references |
| `ar_receipt_allocations.csv` | Receipt-to-invoice allocation bridge |
| `ar_adjustments.csv` | AR credit/debit adjustments |
| `ap_invoices.csv` | Accounts payable bill headers and PO/GRN references |
| `ap_payments.csv` | Vendor payments, method, bank reference, and approval status |
| `ap_payment_allocations.csv` | Payment-to-bill allocation bridge |
| `ap_adjustments.csv` | AP adjustments |
| `disputes.csv` | Customer invoice and vendor bill disputes |
| `collection_followups.csv` | Collection promises and follow-up history |
| `payment_holds.csv` | Payment hold reason and status |
| `business_calendar.csv` | Calendar, month-end, and weekend attributes |

### Important relationships

- `customer_master.customer_id` links to AR invoice, receipt, and follow-up records.
- `vendor_master.vendor_id` links to AP invoice, payment, and hold records.
- `ar_invoices.invoice_id` links to AR receipt allocations and AR adjustments.
- `ar_receipts.receipt_id` links to AR receipt allocations.
- `ap_invoices.bill_id` links to AP payment allocations and AP adjustments.
- `ap_payments.payment_id` links to AP payment allocations.
- Disputes link through `invoice_id` or `bill_id`; `party_type` distinguishes Customer and Vendor.

### Calculation and interpretation rules

Follow the data guide's rules when changing or validating financial logic:

- Calculate settled AR from valid allocated receipt amounts and applicable settlement adjustments, applying adjustment signs/types correctly.
- Calculate outstanding AR from invoice amount less allocated receipts and applicable credits, plus applicable debits, subject to transaction status.
- Apply the equivalent allocation and adjustment logic to AP bills and payments.
- Aggregate allocation rows by invoice or bill before joining them to invoice/bill headers. Joining unaggregated allocation rows directly can multiply totals.
- Use `2025-12-31` as the fixed as-of date for the supplied snapshot. Use transaction dates for historical trends.
- Do not treat unallocated receipts or payments as settlement of a particular invoice or bill. Report them separately.
- Treat missing PO/GRN references as data-quality or exception indicators, not automatic proof of invalid spend.
- Treat repeated invoice/bill references as duplicate candidates requiring comparison of party, amount, dates, and references. A repeated reference alone is not proof of fraud.
- Customer risk-segmentation labels in the master data are test inputs. Risk logic should be transparent and should not simply copy those labels.

The unallocated-cash views are named `v_ar_unallocated_receipts` and `v_ap_unallocated_payments`. They report unmatched/on-account cash separately and do not net it against open invoices or bills.

## Requirements

- Node.js and npm.
- PostgreSQL.
- A PostgreSQL database named `working_capital_intelligence`.
- An LLM endpoint is optional. The application includes an offline/deterministic agent path; configure a compatible model endpoint only if you want model-assisted responses.

The project dependencies include Next.js 15, React 19, TypeScript, PostgreSQL's `pg` client, `decimal.js`, Recharts, Zod, and `tsx`.

## Getting started

Run these commands from the repository root.

### 1. Install dependencies

```bash
npm install
```

### 2. Create the database

Create a PostgreSQL database named:

```text
working_capital_intelligence
```

You can create it using pgAdmin or PostgreSQL command-line tools. For example:

```bash
createdb working_capital_intelligence
```

The database must exist before running the setup script.

### 3. Configure the environment

Copy `.env.example` to `.env.local` and set the connection string. See [Environment configuration](#environment-configuration).

### 4. Apply migrations and import the CSV data

```bash
npm run db:setup
```

This runs the migrations and then imports the CSV files from `data/`. The seed script runs its import in a transaction and rolls it back if a table import fails.

**Warning:** The seed script truncates/reloads the imported source tables. Do not run it against a database containing records that must be retained.

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Check database connectivity

Open [http://localhost:3000/api/health](http://localhost:3000/api/health).

A successful response includes:

```json
{
  "database": "connected"
}
```

If the connection fails, inspect the response's `detail` field. Common causes include a stopped PostgreSQL service, incorrect credentials, a missing database, or an incorrect port.

For more database setup detail, see `README_DATABASE_SETUP.md`.

## Environment configuration

The repository includes `.env.example` as a template. Create a local `.env.local` file and configure the values for your environment.

Example PostgreSQL setting:

```dotenv
DATABASE_URL=postgres://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/working_capital_intelligence
```

Optional model endpoint settings, if supported by your chosen local setup:

```dotenv
LLAMA_BASE_URL=http://localhost:11434/v1
LLAMA_MODEL=llama3.1:8b
LLAMA_API_KEY=
```

The model settings are optional. Use the exact variable names expected by the agent implementation and your selected provider.

Do not commit `.env.local`, passwords, API keys, or other credentials. Keep secrets in local environment configuration or an appropriate secrets manager.

After changing environment variables, stop and restart the Next.js development server.

## Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the application for production |
| `npm run start` | Start the production server |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run db:migrate` | Apply SQL migrations |
| `npm run db:seed` | Truncate/reload source tables from CSV data |
| `npm run db:setup` | Run migrations followed by CSV seeding |
| `npm run verify:enhancements` | Run the enhancement verification script |

Before submitting changes, run at least:

```bash
npm run typecheck
npm run build
```

Database-backed checks also require a correctly configured PostgreSQL instance.

## Application routes and API

The application includes the following pages and endpoints (refer to `src/app/` for the current implementation):

| Route | Purpose |
|---|---|
| `/` | Main application landing page |
| `/overview` | Working-capital overview |
| `/receivables` | Receivables analysis |
| `/payables` | Payables analysis |
| `/customers` | Customer listing |
| `/customers/[id]` | Customer detail |
| `/exceptions` | Financial exceptions |
| `/actions` | Action queue |
| `/methodology` | Calculation methodology and checks |
| `/agent` | Finance agent interface |
| `/api/health` | Database health check |
| `/api/dashboard` | Dashboard data |
| `/api/receivables` | Receivables data |
| `/api/payables` | Payables data |
| `/api/agent` | Finance-agent API |

## Finance agent

The agent exposes backend-defined financial tools for investigating the data. The included scenarios cover:

1. Working-capital position.
2. Increasing receivables.
3. Collection priorities.
4. Billing and collection shortfalls.
5. Customer credit risk.
6. Vendor payment priorities and financial exceptions.

The agent's intended role is to retrieve and explain results produced by application tools. It should not invent financial figures, assert fraud without evidence, modify ledger records, or initiate payments.

The repository includes agent logic under `src/lib/agent/` and an API route at `src/app/api/agent/route.ts`. Review those files for the exact supported tools and model-provider configuration.

## Validation and known limitations

The project review notes describe this repository as a development baseline, not a production-certified financial system.

The implementation status identifies remaining work including:

- Automated reconciliation tests against independently calculated CSV totals.
- Validation of transaction-status handling and source semantics.
- Agreed definitions for DSO and DPO.
- Monthly billing-versus-collection trend analysis.
- Completion and validation of vendor prioritisation scoring.
- Duplicate invoice/bill candidate matching using party, amount, dates, and references.
- Source-record drill-down and metric provenance.
- End-to-end tests for all six assignment scenarios, including failure and ambiguity cases.
- Authentication, role-based access, audit logging, rate limiting, and secure deployment configuration.

The supplied data does **not** include bank statements, a General Ledger, Trial Balance, inventory, a legal case register, budget/forecast data, or audit/change logs. Therefore, this dataset does not support claims of bank/GL reconciliation, full Cash Conversion Cycle (CCC), Days Inventory Outstanding (DIO), legal recovery analysis, or inventory days.

The acceptance scenarios are listed in `tests/acceptance-checklist.md`. That file is a checklist; it should not be mistaken for a complete automated test suite.

## Security notes

- Never commit `.env.local` or real credentials.
- The project review notes dated 2026-11-19 report that a credential was present in an earlier `.env.example` and must be treated as compromised. If that credential was ever active, revoke it with the provider and issue a replacement.
- Keep replacement credentials out of source control and uploaded archives.
- Do not expose the application to untrusted users until authentication, authorisation, audit logging, rate limiting, and deployment hardening have been implemented.
- Do not run the seed script against a database whose existing records must be preserved.

## Suggested development entry points

For a first pass through the codebase:

1. Read `data/README_Data_Guide.txt` to understand the source records and financial assumptions.
2. Read `db/migrations/001_schema.sql` to understand the database schema.
3. Read the remaining SQL migrations to understand the analytical views, including unallocated cash.
4. Inspect `src/lib/` to understand database access and financial calculations.
5. Inspect `src/lib/agent/` and `src/app/api/agent/route.ts` to understand agent tools and request handling.
6. Explore `src/app/` to trace how data is presented in the UI.
7. Review `docs/IMPLEMENTATION_STATUS.md`, `docs/REVIEW_NOTES.md`, and `tests/acceptance-checklist.md` before taking on unfinished work.

For changes to financial calculations, start with the data guide and database relationships, then trace the relevant query and calculation before changing the UI. Add independent reconciliation tests for any material calculation changes.

## Additional project documentation

- `README_DATABASE_SETUP.md` — database setup details.
- `data/README_Data_Guide.txt` — dataset definitions, relationships, and calculation guidance.
- `docs/IMPLEMENTATION_STATUS.md` — included functionality and remaining validation work.
- `docs/REVIEW_NOTES.md` — review baseline and security/validation notes.
- `tests/acceptance-checklist.md` — acceptance scenarios.
