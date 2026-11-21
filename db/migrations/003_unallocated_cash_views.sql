-- Unallocated AR receipts and AP payments must remain separate from invoice/bill settlement.
-- The reporting cut-off is read from app_config so historical snapshots use a consistent date.

CREATE OR REPLACE VIEW v_ar_unallocated_receipts AS
WITH cfg AS (
  SELECT (value #>> '{}')::date AS as_of_date
  FROM app_config
  WHERE key = 'as_of_date'
), allocated AS (
  SELECT
    receipt_id,
    SUM(allocated_amount_inr) AS allocated_amount
  FROM ar_receipt_allocations
  WHERE status = 'Allocated'
    AND allocation_date <= (SELECT as_of_date FROM cfg)
  GROUP BY receipt_id
)
SELECT
  r.receipt_id,
  r.receipt_reference,
  r.customer_id,
  r.receipt_date,
  r.receipt_amount_inr,
  COALESCE(a.allocated_amount, 0::numeric) AS allocated_amount_inr,
  r.receipt_amount_inr - COALESCE(a.allocated_amount, 0::numeric) AS unallocated_amount_inr,
  r.bank_reference,
  (SELECT as_of_date FROM cfg) AS as_of_date
FROM ar_receipts r
LEFT JOIN allocated a USING (receipt_id)
WHERE r.status = 'Posted'
  AND r.receipt_date <= (SELECT as_of_date FROM cfg)
  AND r.receipt_amount_inr - COALESCE(a.allocated_amount, 0::numeric) > 0.005;

CREATE OR REPLACE VIEW v_ap_unallocated_payments AS
WITH cfg AS (
  SELECT (value #>> '{}')::date AS as_of_date
  FROM app_config
  WHERE key = 'as_of_date'
), allocated AS (
  SELECT
    payment_id,
    SUM(allocated_amount_inr) AS allocated_amount
  FROM ap_payment_allocations
  WHERE status = 'Allocated'
    AND allocation_date <= (SELECT as_of_date FROM cfg)
  GROUP BY payment_id
)
SELECT
  p.payment_id,
  p.payment_reference,
  p.vendor_id,
  p.payment_date,
  p.payment_amount_inr,
  COALESCE(a.allocated_amount, 0::numeric) AS allocated_amount_inr,
  p.payment_amount_inr - COALESCE(a.allocated_amount, 0::numeric) AS unallocated_amount_inr,
  p.approval_status,
  p.bank_reference,
  (SELECT as_of_date FROM cfg) AS as_of_date
FROM ap_payments p
LEFT JOIN allocated a USING (payment_id)
WHERE p.status = 'Posted'
  AND p.payment_date <= (SELECT as_of_date FROM cfg)
  AND p.payment_amount_inr - COALESCE(a.allocated_amount, 0::numeric) > 0.005;
