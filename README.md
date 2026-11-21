# Add missing unallocated-cash views

The current migration set creates `v_ar_invoice_balance` and `v_ap_bill_balance`, but the supplied verification query also expects `v_ar_unallocated_receipts`. This patch adds that view and its AP counterpart.

## Apply

1. Extract this ZIP into the project root (`wc-intelligence-agent`), merging the `db` folder. Do not replace `.env.local`.
2. From PowerShell in the project root, run:

   ```powershell
   npm run db:migrate
   ```

   The migration runner applies SQL files in sorted order. `CREATE OR REPLACE VIEW` is safe to re-run.
3. Reconnect to PostgreSQL and run the verification query below.

## Verify AR unallocated receipts

```sql
SELECT
  COUNT(*) AS unallocated_receipts,
  ROUND(COALESCE(SUM(unallocated_amount_inr), 0), 2) AS unallocated_amount_inr
FROM v_ar_unallocated_receipts;
```

For this supplied dataset as of 2025-12-31, the expected result is 3 receipts and INR 85,000.00.

## Verify AP unallocated payments

```sql
SELECT
  COUNT(*) AS unallocated_payments,
  ROUND(COALESCE(SUM(unallocated_amount_inr), 0), 2) AS unallocated_amount_inr
FROM v_ap_unallocated_payments;
```

These views report unmatched/on-account cash separately. They do not net it against open invoices or bills.
