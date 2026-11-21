import { db } from './db';
import { inr } from './format';

export const AS_OF_DATE = '2025-12-31';

export async function getConfig() {
  const r = await db.query(`
    SELECT key, value
    FROM app_config
    WHERE key IN ('as_of_date', 'ageing_buckets')
  `);

  const m = Object.fromEntries(
    r.rows.map((x: any) => [x.key, x.value])
  );

  return {
    asOf: String(m.as_of_date ?? AS_OF_DATE),
    buckets: (m.ageing_buckets ?? [0, 30, 60, 90, 180]).map(Number),
  };
}

export function bucketLabels(b: number[]) {
  return [
    'Not due',
    ...b.slice(1).map((x, i) => `${b[i] + 1}-${x}`),
    `${b.at(-1)!}+`,
  ];
}

export function bucketCase(expr: string, b: number[]) {
  let s = `CASE WHEN ${expr} <= 0 THEN 'Not due'`;

  for (let i = 1; i < b.length; i++) {
    s += ` WHEN ${expr} <= ${b[i]} THEN '${b[i - 1] + 1}-${b[i]}'`;
  }

  return s + ` ELSE '${b.at(-1)}+' END`;
}

/* -------------------------------------------------------------------------- */
/* AR / AP SUMMARY                                                            */
/* -------------------------------------------------------------------------- */

export async function arSummary() {
  const r = await db.query(`
    WITH x AS (
      SELECT
        COALESCE(SUM(GREATEST(outstanding, 0)), 0) outstanding,
        COALESCE(
          SUM(GREATEST(outstanding, 0))
          FILTER (WHERE days_overdue > 0),
          0
        ) overdue,
        COUNT(*) FILTER (WHERE outstanding > 0) open_invoices
      FROM v_ar_invoice_balance
    ),
    u AS (
      SELECT
        COUNT(*) count,
        COALESCE(SUM(unallocated_amount_inr), 0) amount
      FROM v_ar_unallocated_receipts
    ),
    b AS (
      SELECT
        COALESCE(SUM(invoice_amount), 0) billed
      FROM v_ar_invoice_balance
      WHERE invoice_date >= (
        (
          SELECT (value #>> '{}')::date
          FROM app_config
          WHERE key = 'as_of_date'
        ) - INTERVAL '90 days'
      )
    ),
    c AS (
      SELECT
        COALESCE(SUM(allocated_amount_inr), 0) collected
      FROM ar_receipt_allocations a
      JOIN ar_invoices i USING (invoice_id)
      WHERE
        a.status = 'Allocated'
        AND a.allocation_date > (
          (
            SELECT (value #>> '{}')::date
            FROM app_config
            WHERE key = 'as_of_date'
          ) - INTERVAL '90 days'
        )
        AND a.allocation_date <= (
          SELECT (value #>> '{}')::date
          FROM app_config
          WHERE key = 'as_of_date'
        )
    )
    SELECT
      x.*,
      u.count AS unallocated_count,
      u.amount AS unallocated_amount,
      b.billed AS billed_90d,
      c.collected AS collected_90d,
      CASE
        WHEN b.billed > 0
        THEN ROUND(c.collected / b.billed * 100, 1)
        ELSE 0
      END AS collection_to_billing_90d_pct
    FROM x, u, b, c
  `);

  const d = r.rows[0];

  /*
   * v_ar_invoice_balance exposes invoice_amount as an alias for
   * ar_invoices.invoice_amount_inr. Use invoice_amount here.
   */
  const dso = await db.query(`
    SELECT
      CASE
        WHEN SUM(invoice_amount) > 0
        THEN ROUND(
          SUM(GREATEST(outstanding, 0))
          / SUM(invoice_amount)
          * 90,
          1
        )
        ELSE 0
      END AS dso
    FROM v_ar_invoice_balance
    WHERE invoice_date >= (
      (
        SELECT (value #>> '{}')::date
        FROM app_config
        WHERE key = 'as_of_date'
      ) - INTERVAL '90 days'
    )
  `);

  return {
    outstanding: Number(d.outstanding),
    overdue: Number(d.overdue),
    overdue_pct:
      Number(d.outstanding) > 0
        ? (Number(d.overdue) / Number(d.outstanding)) * 100
        : 0,

    open_invoices: Number(d.open_invoices),

    unallocated_receipts: {
      count: Number(d.unallocated_count),
      amount: Number(d.unallocated_amount),
    },

    billed_last_90d: Number(d.billed_90d),
    collected_last_90d: Number(d.collected_90d),
    collection_to_billing_90d_pct:
      Number(d.collection_to_billing_90d_pct),

    dso_days: Number(dso.rows[0]?.dso || 0),

    as_of: AS_OF_DATE,
    currency: 'INR',
  };
}

export async function apSummary() {
  const r = await db.query(`
    WITH x AS (
      SELECT
        COALESCE(SUM(GREATEST(outstanding, 0)), 0) outstanding,
        COALESCE(
          SUM(GREATEST(outstanding, 0))
          FILTER (WHERE days_overdue > 0),
          0
        ) overdue,
        COUNT(*) FILTER (WHERE outstanding > 0) open_bills
      FROM v_ap_bill_balance
    ),
    u AS (
      SELECT
        COUNT(*) count,
        COALESCE(SUM(unallocated_amount_inr), 0) amount
      FROM v_ap_unallocated_payments
    )
    SELECT
      x.*,
      u.count AS unallocated_count,
      u.amount AS unallocated_amount
    FROM x, u
  `);

  const d = r.rows[0];

  return {
    outstanding: Number(d.outstanding),
    overdue: Number(d.overdue),
    overdue_pct:
      Number(d.outstanding) > 0
        ? (Number(d.overdue) / Number(d.outstanding)) * 100
        : 0,

    open_bills: Number(d.open_bills),

    unallocated_payments: {
      count: Number(d.unallocated_count),
      amount: Number(d.unallocated_amount),
    },

    as_of: AS_OF_DATE,
    currency: 'INR',
  };
}

export async function workingCapital() {
  const [ar, ap] = await Promise.all([
    arSummary(),
    apSummary(),
  ]);

  return {
    net_trade_working_capital:
      ar.outstanding - ap.outstanding,

    ar,
    ap,
  };
}

export async function dashboardMetrics() {
  const w = await workingCapital();

  return {
    ar_total: w.ar.outstanding,
    ar_overdue: w.ar.overdue,
    ar_overdue_pct: w.ar.overdue_pct,

    ap_total: w.ap.outstanding,
    ap_overdue: w.ap.overdue,
    ap_overdue_pct: w.ap.overdue_pct,

    unallocated_receipts:
      w.ar.unallocated_receipts.amount,

    net_trade_working_capital:
      w.net_trade_working_capital,

    as_of_date: AS_OF_DATE,
    currency: 'INR',
  };
}

/* -------------------------------------------------------------------------- */
/* AGEING                                                                    */
/* -------------------------------------------------------------------------- */

export async function arAgeing(
  basis: 'due' | 'invoice' = 'due'
) {
  const cfg = await getConfig();

  const expr =
    basis === 'due'
      ? 'days_overdue'
      : 'days_from_invoice';

  const labels = bucketLabels(cfg.buckets);

  const groups = labels
    .map(
      (l) =>
        `SUM(GREATEST(outstanding, 0))
         FILTER (
           WHERE ${bucketCase(expr, cfg.buckets)} = '${l}'
         ) ${JSON.stringify(l)}`
    )
    .join(',');

  const q = await db.query(`
    SELECT
      ${groups},
      COALESCE(
        SUM(GREATEST(outstanding, 0)),
        0
      ) total
    FROM v_ar_invoice_balance
  `);

  const r = q.rows[0];
  const total = Number(r.total);

  return {
    total,

    buckets: labels.map((l) => ({
      bucket: l,
      amount: Number(r[l] || 0),
      pct:
        total
          ? (Number(r[l] || 0) / total) * 100
          : 0,
    })),
  };
}

export async function apAgeing() {
  const cfg = await getConfig();
  const labels = bucketLabels(cfg.buckets);

  const groups = labels
    .map(
      (l) =>
        `SUM(GREATEST(outstanding, 0))
         FILTER (
           WHERE ${bucketCase(
             'days_overdue',
             cfg.buckets
           )} = '${l}'
         ) ${JSON.stringify(l)}`
    )
    .join(',');

  const q = await db.query(`
    SELECT
      ${groups},
      COALESCE(
        SUM(GREATEST(outstanding, 0)),
        0
      ) total
    FROM v_ap_bill_balance
  `);

  const r = q.rows[0];
  const total = Number(r.total);

  return {
    total,

    buckets: labels.map((l) => ({
      bucket: l,
      amount: Number(r[l] || 0),
      pct:
        total
          ? (Number(r[l] || 0) / total) * 100
          : 0,
    })),
  };
}

/* -------------------------------------------------------------------------- */
/* MONTHLY TRENDS                                                            */
/* -------------------------------------------------------------------------- */

export async function arMonthlyTrend() {
  const r = await db.query(`
    WITH months AS (
      SELECT
        date_trunc('month', d)::date AS month
      FROM generate_series(
        '2025-01-01'::date,
        '2025-12-01'::date,
        '1 month'
      ) d
    ),

    inv AS (
      SELECT
        date_trunc('month', invoice_date)::date AS month,
        SUM(invoice_amount_inr) AS billed
      FROM ar_invoices
      WHERE status NOT IN ('Cancelled', 'Reversed')
      GROUP BY 1
    ),

    rec AS (
      SELECT
        date_trunc('month', allocation_date)::date AS month,
        SUM(allocated_amount_inr) AS collected
      FROM ar_receipt_allocations
      WHERE status = 'Allocated'
      GROUP BY 1
    ),

    bal AS (
      SELECT
        m.month,
        COALESCE(i.billed, 0) billed,
        COALESCE(r.collected, 0) collected
      FROM months m
      LEFT JOIN inv i USING (month)
      LEFT JOIN rec r USING (month)
    )

    SELECT
      *,
      SUM(billed - collected)
        OVER (ORDER BY month) AS movement
    FROM bal
    ORDER BY month
  `);

  return r.rows.map((x: any) => ({
    month: x.month,
    billed: Number(x.billed),
    collected: Number(x.collected),
    movement: Number(x.movement),
  }));
}

export async function apMonthlyTrend() {
  const r = await db.query(`
    SELECT
      date_trunc('month', bill_date)::date AS month,
      SUM(bill_amount_inr) AS billed
    FROM ap_invoices
    WHERE status NOT IN ('Cancelled', 'Reversed')
    GROUP BY 1
    ORDER BY 1
  `);

  return r.rows.map((x: any) => ({
    month: x.month,
    billed: Number(x.billed),
  }));
}

/* -------------------------------------------------------------------------- */
/* AR CONCENTRATION                                                           */
/* -------------------------------------------------------------------------- */

export async function arConcentration(
  limit = 10
) {
  const r = await db.query(
    `
      WITH c AS (
        SELECT
          customer_id,
          customer_name,
          SUM(GREATEST(outstanding, 0))
            outstanding,
          SUM(GREATEST(outstanding, 0))
            FILTER (WHERE days_overdue > 0)
            overdue
        FROM v_ar_invoice_balance
        GROUP BY 1, 2
        HAVING SUM(GREATEST(outstanding, 0)) > 0
      ),

      t AS (
        SELECT SUM(outstanding) total
        FROM c
      ),

      s AS (
        SELECT
          c.*,

          c.outstanding
            / NULLIF(t.total, 0)
            * 100 AS share_pct,

          SUM(c.outstanding)
            OVER (
              ORDER BY c.outstanding DESC
            )
            / NULLIF(t.total, 0)
            * 100 AS cumulative_share_pct

        FROM c, t
      )

      SELECT *
      FROM s
      ORDER BY outstanding DESC
      LIMIT $1
    `,
    [limit]
  );

  const total = Number(
    (
      await db.query(`
        SELECT
          COALESCE(
            SUM(GREATEST(outstanding, 0)),
            0
          ) t
        FROM v_ar_invoice_balance
      `)
    ).rows[0].t
  );

  const customersWithBalance = Number(
    (
      await db.query(`
        SELECT
          COUNT(DISTINCT customer_id) c
        FROM v_ar_invoice_balance
        WHERE outstanding > 0
      `)
    ).rows[0].c
  );

  const hhi = Number(
    (
      await db.query(
        `
          SELECT
            COALESCE(
              SUM(
                POWER(
                  (x.outstanding / NULLIF($1, 0) * 100),
                  2
                )
              ),
              0
            ) h
          FROM (
            SELECT
              customer_id,
              SUM(
                GREATEST(outstanding, 0)
              ) outstanding
            FROM v_ar_invoice_balance
            GROUP BY 1
          ) x
        `,
        [total]
      )
    ).rows[0].h
  );

  return {
    top: r.rows.map((x: any) => ({
      ...x,
      outstanding: Number(x.outstanding),
      overdue: Number(x.overdue),
      share_pct: Number(x.share_pct),
      cumulative_share_pct:
        Number(x.cumulative_share_pct),
    })),

    customers_with_balance:
      customersWithBalance,

    hhi,
  };
}

/* -------------------------------------------------------------------------- */
/* RECEIVABLES                                                                */
/* -------------------------------------------------------------------------- */

export async function receivables(
  limit = 100
) {
  const r = await db.query(
    `
      SELECT
        b.*,
        c.credit_limit_inr,
        c.credit_period_days,
        c.region,
        c.salesperson_id,
        COALESCE(
          d.open_dispute_amount,
          0
        ) open_dispute_amount

      FROM v_ar_invoice_balance b

      JOIN customer_master c
        USING (customer_id)

      LEFT JOIN (
        SELECT
          invoice_id,
          SUM(disputed_amount_inr)
            FILTER (
              WHERE status IN ('Open', 'Under Review')
            ) open_dispute_amount

        FROM disputes

        WHERE party_type = 'Customer'

        GROUP BY 1
      ) d USING (invoice_id)

      WHERE b.outstanding > 0

      ORDER BY
        b.days_overdue DESC,
        b.outstanding DESC

      LIMIT $1
    `,
    [limit]
  );

  return r.rows;
}

/* -------------------------------------------------------------------------- */
/* PAYABLES                                                                   */
/* -------------------------------------------------------------------------- */

export async function payables(
  limit = 100
) {
  const r = await db.query(
    `
      SELECT
        b.*,
        h.hold_status,
        h.hold_reason,
        p.approval_status

      FROM v_ap_bill_balance b

      LEFT JOIN payment_holds h
        ON h.bill_id = b.bill_id
        AND h.hold_status = 'Active'

      LEFT JOIN LATERAL (
        SELECT
          p.approval_status
        FROM ap_payments p
        JOIN ap_payment_allocations a
          USING (payment_id)
        WHERE a.bill_id = b.bill_id
        ORDER BY p.payment_date DESC
        LIMIT 1
      ) p ON true

      WHERE b.outstanding > 0

      ORDER BY
        (h.hold_status = 'Active') DESC,
        b.days_overdue DESC,
        b.outstanding DESC

      LIMIT $1
    `,
    [limit]
  );

  return r.rows;
}

/* -------------------------------------------------------------------------- */
/* CUSTOMER RISK                                                              */
/* -------------------------------------------------------------------------- */

export async function scoredCustomers() {
  const r = await db.query(`
    WITH x AS (
      SELECT
        b.customer_id,
        b.customer_name,

        SUM(
          GREATEST(b.outstanding, 0)
        ) outstanding,

        SUM(
          GREATEST(b.outstanding, 0)
        ) FILTER (
          WHERE b.days_overdue > 0
        ) overdue,

        MAX(b.days_overdue)
          max_days_overdue,

        COUNT(*) open_invoices

      FROM v_ar_invoice_balance b
      GROUP BY 1, 2
    ),

    d AS (
      SELECT
        party_id customer_id,
        SUM(disputed_amount_inr) disputed

      FROM disputes

      WHERE
        party_type = 'Customer'
        AND status IN ('Open', 'Under Review')

      GROUP BY 1
    ),

    f AS (
      SELECT
        customer_id,

        COUNT(*)
          FILTER (
            WHERE followup_status = 'Promise Broken'
          ) broken_promises,

        COUNT(*)
          FILTER (
            WHERE followup_status = 'No Response'
          ) no_response

      FROM collection_followups
      GROUP BY 1
    )

    SELECT
      x.*,

      COALESCE(d.disputed, 0) disputed,
      COALESCE(f.broken_promises, 0)
        broken_promises,
      COALESCE(f.no_response, 0)
        no_response,

      c.credit_limit_inr,

      ROUND(
        LEAST(
          100,

          CASE
            WHEN x.max_days_overdue >= 90 THEN 40
            WHEN x.max_days_overdue >= 60 THEN 30
            WHEN x.max_days_overdue >= 30 THEN 20
            WHEN x.max_days_overdue > 0 THEN 10
            ELSE 0
          END

          +

          CASE
            WHEN x.outstanding > c.credit_limit_inr
              THEN 25
            WHEN x.outstanding >
              c.credit_limit_inr * 0.75
              THEN 15
            WHEN x.outstanding >
              c.credit_limit_inr * 0.5
              THEN 10
            ELSE 0
          END

          +

          LEAST(
            COALESCE(d.disputed, 0)
              / NULLIF(x.outstanding, 0)
              * 15,
            15
          )

          +

          LEAST(
            COALESCE(
              f.broken_promises,
              0
            ) * 10,
            20
          )
        )
      ) score

    FROM x

    JOIN customer_master c
      USING (customer_id)

    LEFT JOIN d
      USING (customer_id)

    LEFT JOIN f
      USING (customer_id)

    ORDER BY
      score DESC,
      outstanding DESC
  `);

  return r.rows.map((x: any) => {
    const score = Number(x.score);

    return {
      ...x,
      score,

      tier:
        score >= 70
          ? 'Critical'
          : score >= 50
            ? 'High'
            : score >= 30
              ? 'Medium'
              : 'Low',
    };
  });
}

/* -------------------------------------------------------------------------- */
/* COLLECTION PRIORITIES                                                      */
/* -------------------------------------------------------------------------- */

export async function collectionPriorities(
  limit = 25
) {
  const customers =
    await scoredCustomers();

  const invoices = await db.query(
    `
      SELECT
        b.customer_id,
        b.customer_name,
        b.invoice_id,
        b.invoice_number,
        b.outstanding,
        b.days_overdue,
        COALESCE(
          d.dispute_amount,
          0
        ) dispute_amount

      FROM v_ar_invoice_balance b

      LEFT JOIN (
        SELECT
          invoice_id,
          SUM(disputed_amount_inr)
            dispute_amount

        FROM disputes

        WHERE
          party_type = 'Customer'
          AND status IN (
            'Open',
            'Under Review'
          )

        GROUP BY 1
      ) d USING (invoice_id)

      WHERE
        b.outstanding > 0
        AND b.days_overdue > 0

      ORDER BY
        b.days_overdue DESC,
        b.outstanding DESC

      LIMIT $1
    `,
    [limit]
  );

  const actions =
    invoices.rows.map((x: any) => ({
      ...x,

      action:
        Number(x.dispute_amount) > 0
          ? 'Resolve dispute before collection'
          : 'Chase payment against oldest exposure',
    }));

  return {
    customers:
      customers.slice(0, limit),

    invoice_actions:
      actions,
  };
}

/* -------------------------------------------------------------------------- */
/* BILLING SHORTFALL                                                          */
/* -------------------------------------------------------------------------- */

// export async function billingShortfall(
//   months = 12
// ) {
//   const r = await db.query(`
//     WITH monthly AS (
//       SELECT
//         customer_id,
//         date_trunc(
//           'month',
//           invoice_date
//         )::date month,

//         SUM(invoice_amount_inr)
//           billed

//       FROM ar_invoices

//       WHERE status NOT IN (
//         'Cancelled',
//         'Reversed'
//       )

//       GROUP BY 1, 2
//     ),

//     coll AS (
//       SELECT
//         i.customer_id,
//         date_trunc(
//           'month',
//           a.allocation_date
//         )::date month,

//         SUM(
//           a.allocated_amount_inr
//         ) collected

//       FROM ar_receipt_allocations a

//       JOIN ar_invoices i
//         USING (invoice_id)

//       WHERE a.status = 'Allocated'

//       GROUP BY 1, 2
//     ),

//     x AS (
//       SELECT
//         m.customer_id,
//         m.month,
//         m.billed,
//         COALESCE(
//           c.collected,
//           0
//         ) collected

//       FROM monthly m

//       LEFT JOIN coll c
//         USING (
//           customer_id,
//           month
//         )
//     )

//     SELECT
//       customer_id,
//       SUM(billed) billed,
//       SUM(collected) collected,
//       SUM(billed - collected)
//         shortfall,
//       COUNT(*) months

//     FROM x

//     WHERE month >=
//       date_trunc(
//         'month',
//         (
//           SELECT
//             (value #>> '{}')::date
//           FROM app_config
//           WHERE key = 'as_of_date'
//         )
//       )
//       - INTERVAL '${Math.max(
//         3,
//         months - 1
//       )} months'

//     GROUP BY 1

//     ORDER BY shortfall DESC
//   `);

//   return r.rows.map((x: any) => ({
//     ...x,

//     billed: Number(x.billed),
//     collected: Number(x.collected),
//     shortfall: Number(x.shortfall),

//     projection: {
//       available:
//         Number(x.months) >= 6,

//       reason:
//         Number(x.months) >= 6
//           ? 'Six or more months of history'
//           : 'Projection withheld: fewer than six months of history',
//     },
//   }));
// }


export async function billingShortfall(months = 12) {
  const lookbackMonths = Math.max(
    3,
    Math.trunc(Number(months) || 12) - 1
  );

  const r = await db.query(
    `
    WITH monthly AS (
      SELECT
        customer_id,
        date_trunc('month', invoice_date)::date AS month_start,
        SUM(invoice_amount_inr) AS billed
      FROM ar_invoices
      WHERE status NOT IN ('Cancelled', 'Reversed')
      GROUP BY 1, 2
    ),

    coll AS (
      SELECT
        i.customer_id,
        date_trunc('month', a.allocation_date)::date AS month_start,
        SUM(a.allocated_amount_inr) AS collected
      FROM ar_receipt_allocations a
      JOIN ar_invoices i
        USING (invoice_id)
      WHERE a.status = 'Allocated'
      GROUP BY 1, 2
    ),

    x AS (
      SELECT
        m.customer_id,
        m.month_start,
        m.billed,
        COALESCE(c.collected, 0) AS collected
      FROM monthly m
      LEFT JOIN coll c
        USING (customer_id, month_start)
    )

    SELECT
      customer_id,
      SUM(billed) AS billed,
      SUM(collected) AS collected,
      SUM(billed - collected) AS shortfall,
      COUNT(*) AS months
    FROM x
    WHERE month_start >= (
      date_trunc(
        'month',
        (
          SELECT (value #>> '{}')::date
          FROM app_config
          WHERE key = 'as_of_date'
        )
      ) - ($1::int * INTERVAL '1 month')
    )
    GROUP BY customer_id
    ORDER BY shortfall DESC
    `,
    [lookbackMonths]
  );

  return r.rows.map((x: any) => ({
    ...x,
    billed: Number(x.billed),
    collected: Number(x.collected),
    shortfall: Number(x.shortfall),
    projection: {
      available: Number(x.months) >= 6,
      reason:
        Number(x.months) >= 6
          ? 'Six or more months of history'
          : 'Projection withheld: fewer than six months of history',
    },
  }));
}

/* -------------------------------------------------------------------------- */
/* RECEIVABLES INCREASE                                                       */
/* -------------------------------------------------------------------------- */

export async function receivablesIncrease() {
  const r = await db.query(`
    WITH inv AS (
      SELECT
        COALESCE(
          SUM(invoice_amount_inr),
          0
        ) b
      FROM ar_invoices
      WHERE
        invoice_date
          BETWEEN '2025-11-01'
          AND '2025-12-31'

        AND status NOT IN (
          'Cancelled',
          'Reversed'
        )
    ),

    rec AS (
      SELECT
        COALESCE(
          SUM(allocated_amount_inr),
          0
        ) c
      FROM ar_receipt_allocations
      WHERE
        allocation_date
          BETWEEN '2025-11-01'
          AND '2025-12-31'

        AND status = 'Allocated'
    ),

    open AS (
      SELECT
        COALESCE(
          SUM(outstanding),
          0
        ) o
      FROM v_ar_invoice_balance
      WHERE outstanding > 0
    )

    SELECT *
    FROM inv, rec, open
  `);

  const d = r.rows[0];

  const change =
    Number(d.b) - Number(d.c);

  const topDrivers =
    await db.query(`
      SELECT
        customer_id,
        customer_name,

        SUM(invoice_amount_inr)
        -

        COALESCE(
          (
            SELECT
              SUM(
                a.allocated_amount_inr
              )

            FROM ar_receipt_allocations a

            JOIN ar_invoices i2
              USING (invoice_id)

            WHERE
              i2.customer_id =
                i.customer_id

              AND a.allocation_date
                BETWEEN '2025-11-01'
                AND '2025-12-31'

              AND a.status =
                'Allocated'
          ),
          0
        ) change

      FROM ar_invoices i

      WHERE
        invoice_date
          BETWEEN '2025-11-01'
          AND '2025-12-31'

        AND status NOT IN (
          'Cancelled',
          'Reversed'
        )

      GROUP BY
        1, 2

      ORDER BY change DESC

      LIMIT 10
    `);

  return {
    opening_ar:
      Number(d.o) - change,

    billed:
      Number(d.b),

    collected:
      Number(d.c),

    closing_ar:
      Number(d.o),

    change,

    top_driver_customers:
      topDrivers.rows,
  };
}

/* -------------------------------------------------------------------------- */
/* VENDOR PAYMENT PRIORITIES                                                  */
/* -------------------------------------------------------------------------- */

export async function vendorPaymentPriorities(
  limit = 50
) {
  const r = await db.query(
    `
      SELECT
        b.bill_id,
        b.bill_number,
        b.vendor_id,
        b.vendor_name,
        b.outstanding,
        b.due_date,
        b.days_overdue,
        b.criticality,
        b.msme_flag,

        h.hold_status,
        h.hold_reason,

        CASE
          WHEN h.hold_status = 'Active'
            THEN 'Hold'

          WHEN EXISTS (
            SELECT 1
            FROM disputes d
            WHERE
              d.bill_id = b.bill_id
              AND d.status IN (
                'Open',
                'Under Review'
              )
          )
            THEN 'Dispute'

          WHEN
            b.purchase_order_id IS NULL
            OR b.grn_reference IS NULL
            THEN 'Verify'

          ELSE 'Pay'
        END status

      FROM v_ap_bill_balance b

      LEFT JOIN payment_holds h
        ON h.bill_id = b.bill_id
        AND h.hold_status = 'Active'

      WHERE b.outstanding > 0

      ORDER BY
        CASE
          WHEN h.hold_status = 'Active'
            THEN 1
          WHEN b.days_overdue > 0
            THEN 2
          ELSE 3
        END,

        b.outstanding DESC

      LIMIT $1
    `,
    [limit]
  );

  return {
    queue: r.rows.map((x: any) => ({
      ...x,

      outstanding:
        Number(x.outstanding),

      active_hold:
        x.hold_status === 'Active',

      open_dispute:
        x.status === 'Dispute',
    })),

    disclaimer:
      'No payment is initiated, approved or written back by this system.',
  };
}

/* -------------------------------------------------------------------------- */
/* EXCEPTIONS                                                                 */
/* -------------------------------------------------------------------------- */

export async function detectExceptions() {
  const r = await db.query(`
    SELECT
      'AR' domain,
      'Unallocated receipt' issue,
      r.receipt_id record_id,
      r.customer_id party_id,

      (
        r.receipt_amount_inr
        - COALESCE(a.allocated, 0)
      ) amount_at_risk,

      'Apply against an invoice after remittance validation.'
        recommended_action

    FROM ar_receipts r

    LEFT JOIN (
      SELECT
        receipt_id,
        SUM(
          allocated_amount_inr
        ) allocated

      FROM ar_receipt_allocations

      WHERE status = 'Allocated'

      GROUP BY 1
    ) a USING (receipt_id)

    WHERE
      r.status = 'Posted'
      AND (
        r.receipt_amount_inr
        - COALESCE(a.allocated, 0)
      ) > 0.005


    UNION ALL


    SELECT
      'AP',
      'Missing PO or GRN',
      bill_id,
      vendor_id,
      bill_amount_inr,
      'Validate procurement support; missing reference is not proof of fraud.'

    FROM ap_invoices

    WHERE
      purchase_order_id IS NULL
      OR grn_reference IS NULL


    UNION ALL


    SELECT
      'AP',
      'Active payment hold',
      h.bill_id,
      h.vendor_id,
      b.outstanding,
      'Resolve hold before payment consideration.'

    FROM payment_holds h

    JOIN v_ap_bill_balance b
      USING (bill_id)

    WHERE
      h.hold_status = 'Active'


    UNION ALL


    SELECT
      'AR',
      'Open customer dispute',
      invoice_id,
      party_id,
      disputed_amount_inr,
      'Review dispute evidence and separate disputed exposure from collectible balance.'

    FROM disputes

    WHERE
      party_type = 'Customer'
      AND status IN (
        'Open',
        'Under Review'
      )

    ORDER BY
      amount_at_risk DESC
  `);

  return r.rows;
}

/* -------------------------------------------------------------------------- */
/* CUSTOMER RISK EXPLANATION                                                  */
/* -------------------------------------------------------------------------- */

export async function explainCustomerRisk(
  customerId: string
) {
  if (!/^C\d{3}$/i.test(customerId)) {
    return {
      error: 'Invalid customer id.',
    };
  }

  const normalizedId =
    customerId.toUpperCase();

  const c = await db.query(
    `
      SELECT *
      FROM customer_master
      WHERE customer_id = $1
    `,
    [normalizedId]
  );

  if (!c.rows[0]) {
    return {
      error:
        `Customer ${normalizedId} not found.`,
    };
  }

  const [inv, disp, fu] =
    await Promise.all([
      db.query(
        `
          SELECT
            invoice_id,
            invoice_number,
            outstanding,
            due_date,
            days_overdue

          FROM v_ar_invoice_balance

          WHERE
            customer_id = $1
            AND outstanding > 0

          ORDER BY
            outstanding DESC
        `,
        [normalizedId]
      ),

      db.query(
        `
          SELECT
            dispute_id,
            invoice_id,
            disputed_amount_inr,
            status,
            dispute_reason

          FROM disputes

          WHERE party_id = $1

          ORDER BY
            raised_date DESC
        `,
        [normalizedId]
      ),

      db.query(
        `
          SELECT
            followup_id,
            invoice_id,
            followup_date,
            followup_status,
            promised_amount_inr,
            owner_id

          FROM collection_followups

          WHERE customer_id = $1

          ORDER BY
            followup_date DESC
        `,
        [normalizedId]
      ),
    ]);

  const score =
    (await scoredCustomers()).find(
      (x: any) =>
        x.customer_id === normalizedId
    );

  return {
    customer: c.rows[0],

    risk: score,

    evidence: {
      open_invoices:
        inv.rows,

      disputes:
        disp.rows,

      followups:
        fu.rows,
    },

    label_comparison:
      'The source risk_segment is shown for context but is not used as an input to the calculated score.',
  };
}

/* -------------------------------------------------------------------------- */
/* RECORD LOOKUP                                                              */
/* -------------------------------------------------------------------------- */

export async function getRecord(
  id: string
) {
  if (
    !/^(ARI|API|ARR|APP|DSP|FUP|HLD)\d+$/i.test(
      id
    )
  ) {
    return [];
  }

  const map: Record<string, string> = {
    ARI: 'ar_invoices',
    API: 'ap_invoices',
    ARR: 'ar_receipts',
    APP: 'ap_payments',
    DSP: 'disputes',
    FUP: 'collection_followups',
    HLD: 'payment_holds',
  };

  const prefix =
    id.slice(0, 3).toUpperCase();

  const table = map[prefix];

  if (!table) {
    return [];
  }

  const key =
    table === 'ar_invoices'
      ? 'invoice_id'
      : table === 'ap_invoices'
        ? 'bill_id'
        : table === 'ar_receipts'
          ? 'receipt_id'
          : table === 'ap_payments'
            ? 'payment_id'
            : table === 'disputes'
              ? 'dispute_id'
              : table === 'collection_followups'
                ? 'followup_id'
                : 'hold_id';

  return (
    await db.query(
      `
        SELECT *
        FROM ${table}
        WHERE ${key} = $1
      `,
      [id]
    )
  ).rows;
}

/* -------------------------------------------------------------------------- */
/* ACTION QUEUE                                                               */
/* -------------------------------------------------------------------------- */

export async function actionQueue() {
  const [
    c,
    v,
    e,
  ] = await Promise.all([
    collectionPriorities(10),
    vendorPaymentPriorities(20),
    detectExceptions(),
  ]);

  const rows: any[] = [];

  for (
    const x of c.invoice_actions
  ) {
    rows.push({
      id: x.invoice_id,

      priority:
        x.days_overdue >= 90
          ? 'P1'
          : x.days_overdue >= 30
            ? 'P2'
            : 'P3',

      domain: 'AR',

      title:
        `${x.customer_name} · ${x.invoice_number}`,

      owner: 'Collections',

      amount:
        Number(x.outstanding),

      action:
        x.action,

      why:
        `${x.days_overdue} days overdue`,

      refs: [
        x.invoice_id,
      ],
    });
  }

  for (
    const x of v.queue
  ) {
    rows.push({
      id: x.bill_id,

      priority:
        x.status === 'Hold' ||
        x.status === 'Dispute'
          ? 'P3'
          : x.days_overdue > 0
            ? 'P2'
            : 'P3',

      domain: 'AP',

      title:
        `${x.vendor_name} · ${x.bill_number}`,

      owner: 'AP',

      amount:
        Number(x.outstanding),

      action:
        x.status === 'Pay'
          ? 'Review payment run'
          : 'Resolve blocker first',

      why:
        x.status,

      refs: [
        x.bill_id,
      ],
    });
  }

  for (
    const x of e.slice(0, 20)
  ) {
    rows.push({
      id: x.record_id,

      priority: 'P3',

      domain:
        x.domain,

      title:
        x.issue,

      owner: 'Finance',

      amount:
        Number(x.amount_at_risk),

      action:
        x.recommended_action,

      why:
        'Exception queue',

      refs: [
        x.record_id,
      ],
    });
  }

  return rows;
}

/* -------------------------------------------------------------------------- */
/* INTEGRITY CHECKS                                                           */
/* -------------------------------------------------------------------------- */

export async function integrityChecks() {
  const r = await db.query(`
    SELECT
      'AR balance rows' name,
      COUNT(*)::text value,
      'pass' status,
      'Invoice-level balances are available.' detail
    FROM v_ar_invoice_balance

    UNION ALL

    SELECT
      'AP balance rows',
      COUNT(*)::text,
      'pass',
      'Bill-level balances are available.'
    FROM v_ap_bill_balance

    UNION ALL

    SELECT
      'Unallocated AR receipts',
      COUNT(*)::text,
      'pass',
      COALESCE(
        'Unapplied cash: '
        ||
        to_char(
          SUM(unallocated_amount_inr),
          'FM999,999,999.00'
        ),
        ''
      )
    FROM v_ar_unallocated_receipts
  `);

  return r.rows;
}

/* -------------------------------------------------------------------------- */
/* DAILY MOVEMENT                                                             */
/* -------------------------------------------------------------------------- */

export async function dailyMovement(
  from = '2025-12-01',
  to = AS_OF_DATE
) {
  const r = await db.query(
    `
      WITH days AS (
        SELECT
          d::date date
        FROM generate_series(
          $1::date,
          $2::date,
          '1 day'
        ) d
      ),

      ar AS (
        SELECT
          invoice_date date,
          COALESCE(
            SUM(invoice_amount_inr),
            0
          ) billed

        FROM ar_invoices

        WHERE
          invoice_date
            BETWEEN $1 AND $2

          AND status NOT IN (
            'Cancelled',
            'Reversed'
          )

        GROUP BY 1
      ),

      rc AS (
        SELECT
          allocation_date date,
          COALESCE(
            SUM(allocated_amount_inr),
            0
          ) collected

        FROM ar_receipt_allocations

        WHERE
          allocation_date
            BETWEEN $1 AND $2

          AND status = 'Allocated'

        GROUP BY 1
      ),

      ap AS (
        SELECT
          bill_date date,
          COALESCE(
            SUM(bill_amount_inr),
            0
          ) billed

        FROM ap_invoices

        WHERE
          bill_date
            BETWEEN $1 AND $2

          AND status NOT IN (
            'Cancelled',
            'Reversed'
          )

        GROUP BY 1
      ),

      pp AS (
        SELECT
          allocation_date date,
          COALESCE(
            SUM(allocated_amount_inr),
            0
          ) paid

        FROM ap_payment_allocations

        WHERE
          allocation_date
            BETWEEN $1 AND $2

          AND status = 'Allocated'

        GROUP BY 1
      )

      SELECT
        days.date,

        COALESCE(
          ar.billed,
          0
        ) ar_billed,

        COALESCE(
          rc.collected,
          0
        ) ar_collected,

        COALESCE(
          ap.billed,
          0
        ) ap_billed,

        COALESCE(
          pp.paid,
          0
        ) ap_paid

      FROM days

      LEFT JOIN ar
        USING (date)

      LEFT JOIN rc
        USING (date)

      LEFT JOIN ap
        USING (date)

      LEFT JOIN pp
        USING (date)

      ORDER BY date
    `,
    [from, to]
  );

  let ar = 0;
  let ap = 0;

  return r.rows.map((x: any) => {
    const arOpening = ar;
    const apOpening = ap;

    ar +=
      Number(x.ar_billed) -
      Number(x.ar_collected);

    ap +=
      Number(x.ap_billed) -
      Number(x.ap_paid);

    return {
      date: x.date,

      ar: {
        opening: arOpening,
        billed:
          Number(x.ar_billed),
        collected:
          Number(x.ar_collected),
        closing: ar,
      },

      ap: {
        opening: apOpening,
        billed:
          Number(x.ap_billed),
        paid:
          Number(x.ap_paid),
        closing: ap,
      },
    };
  });
}