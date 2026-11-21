'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

type Customer = {
  customer_id: string;
  customer_name: string;
  outstanding: number | string;
  overdue: number | string;
  max_days_overdue: number | string;
  open_invoices: number | string;
  disputed: number | string;
  broken_promises: number | string;
  no_response: number | string;
  credit_limit_inr: number | string;
  score: number;
  tier: string;
};

const money = (value: number | string) =>
  Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });

export default function CustomerDirectory({
  customers,
}: {
  customers: Customer[];
}) {
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('All');

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim();

    return customers.filter((customer) => {
      const matchesSearch =
        customer.customer_name.toLowerCase().includes(term) ||
        customer.customer_id.toLowerCase().includes(term);

      const matchesTier =
        tier === 'All' || customer.tier === tier;

      return matchesSearch && matchesTier;
    });
  }, [customers, search, tier]);

  const totalOutstanding = customers.reduce(
    (sum, customer) => sum + Number(customer.outstanding || 0),
    0
  );

  const totalOverdue = customers.reduce(
    (sum, customer) => sum + Number(customer.overdue || 0),
    0
  );

  const critical = customers.filter(
    (customer) => customer.tier === 'Critical'
  ).length;

  const highRisk = customers.filter(
    (customer) => customer.tier === 'High'
  ).length;

  return (
    <>
      <section className="grid4" style={{ marginTop: 24 }}>
        <div className="panel">
          <div className="muted">Total customers</div>
          <div className="metric">{customers.length}</div>
        </div>

        <div className="panel">
          <div className="muted">Total outstanding</div>
          <div className="metric">₹{money(totalOutstanding)}</div>
        </div>

        <div className="panel">
          <div className="muted">Overdue exposure</div>
          <div className="metric">₹{money(totalOverdue)}</div>
        </div>

        <div className="panel">
          <div className="muted">Critical / High risk</div>
          <div className="metric">
            {critical + highRisk}
          </div>
          <div className="muted">
            {critical} critical · {highRisk} high
          </div>
        </div>
      </section>

      <section className="panel" style={{ marginTop: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <h2>Customer directory</h2>
            <p className="muted">
              Search customers and filter by calculated risk tier.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or customer ID..."
              aria-label="Search customers"
              style={{
                minWidth: 230,
                padding: '11px 14px',
                borderRadius: 9,
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                color: 'var(--text)',
              }}
            />

            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              aria-label="Filter by risk tier"
              style={{
                padding: '11px 14px',
                borderRadius: 9,
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                color: 'var(--text)',
              }}
            >
              <option value="All">All risk levels</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Risk score</th>
                <th>Outstanding</th>
                <th>Overdue</th>
                <th>Oldest overdue</th>
                <th>Open invoices</th>
                <th>Disputed</th>
                <th>Follow-ups</th>
                <th>Profile</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((customer) => (
                <tr key={customer.customer_id}>
                  <td>
                    <strong>{customer.customer_name}</strong>
                    <div className="muted">
                      <code>{customer.customer_id}</code>
                    </div>
                  </td>

                  <td>
                    <strong>{customer.score}/100</strong>
                    <div>
                      <span
                        className={`status ${customer.tier.toLowerCase()}`}
                      >
                        {customer.tier}
                      </span>
                    </div>
                  </td>

                  <td>₹{money(customer.outstanding)}</td>

                  <td>₹{money(customer.overdue)}</td>

                  <td>
                    {Number(customer.max_days_overdue || 0)} days
                  </td>

                  <td>{customer.open_invoices}</td>

                  <td>₹{money(customer.disputed)}</td>

                  <td>
                    <span className="muted">
                      {customer.broken_promises} broken
                      <br />
                      {customer.no_response} no response
                    </span>
                  </td>

                  <td>
                    <Link href={`/customers/${customer.customer_id}`}>
                      View profile →
                    </Link>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9}>
                    <p className="muted">
                      No customers match your search.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <p className="muted" style={{ marginTop: 16 }}>
          Showing {filtered.length} of {customers.length} customers.
        </p>
      </section>

      <section className="panel" style={{ marginTop: 20 }}>
        <h2>Risk scoring methodology</h2>
        <p className="muted">
          Risk scores are calculated from overdue ageing, credit-limit
          utilisation, disputed exposure and broken collection promises.
          Missing documentation alone is not treated as proof of fraud.
        </p>
      </section>
    </>
  );
}