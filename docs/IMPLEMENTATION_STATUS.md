# Implementation status

## Included in this bundle
- PostgreSQL source schema and migrations for all 14 CSV datasets.
- CSV loader with empty strings converted to NULL (not zero).
- AR/AP balance views with allocation aggregation and fixed as-of date.
- Dashboard KPI query, AR/AP invoice/bill queries, collection ranking and exception queue.
- Next.js dashboard and AR/AP/exception pages.
- Llama (OpenAI-compatible) function-calling API with backend financial tools and safety constraints.

## Remaining validation work
1. Add automated reconciliation tests against independently computed CSV totals.
2. Review status handling for every transaction type against source semantics.
3. Add monthly billing-versus-collection trend analysis and DSO/DPO definitions agreed with business owners.
4. Complete vendor prioritisation scoring using due amount, criticality, MSME status, holds and approval status.
5. Add duplicate reference candidate matching using party, amount, dates and references; do not infer fraud.
6. Add source-record drill-down and provenance for each displayed metric.
7. Add authentication, role-based access, audit logs, rate limits and secure deployment configuration.
8. Add end-to-end tests for all six assignment scenarios and failure/ambiguity handling.
9. Prepare screenshots, 5–8 slide PPTX and final repository documentation.

## Known data limitations
No bank statement, GL, trial balance, inventory, legal case register or audit/change log is supplied. Full CCC, DIO and bank/GL reconciliation are unsupported by this dataset.
