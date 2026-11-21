function display(value: unknown, key: string) {
  if (typeof value === 'number' && /amount|outstanding|overdue|shortfall/i.test(key)) {
    return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }
  return String(value ?? '—');
}

export function SimpleTable({
  columns,
  rows,
}: {
  columns: { key: string; label: string }[];
  rows: any[];
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => <th key={c.key}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || r.invoice_id || r.bill_id || r.customer_id || i}>
              {columns.map((c) => <td key={c.key}>{display(r[c.key], c.key)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
