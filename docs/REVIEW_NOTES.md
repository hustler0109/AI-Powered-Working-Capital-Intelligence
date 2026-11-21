# Review notes — 2026-11-19

This package is a reviewed development baseline, not a production-certified financial system.

Changes in this review:
- Standalone migration and seed scripts now load `.env.local` through `@next/env`.
- `.env.example` no longer contains the API credential that was present in the uploaded archive.
- CSV seeding now runs in a transaction and rolls back on failure.
- Build artifacts and installed dependencies are excluded from this archive.

Security action required:
- The uploaded `.env.example` contained a credential that must be treated as compromised. Revoke it in the provider dashboard and issue a replacement. Keep replacement credentials only in `.env.local`; do not commit or upload that file.

Known work still required:
- Reconcile all computed balances to independent CSV-derived controls.
- Validate status/date semantics and allocation overages.
- Correctly define DSO/DPO methodology.
- Complete monthly billing/collection trends, customer risk explanation, vendor prioritisation, duplicate candidate detection, and source evidence drill-down.
- Add automated tests for all assignment scenarios.
- Add authentication, authorization, audit logging, rate limits and deployment hardening.

Run `npm run typecheck` and `npm run build` after installing dependencies. Database setup scripts use `.env.local` after this patch.
