// import {actionQueue} from '@/lib/finance';
// export default async function Actions(){const rows=await actionQueue();return <main className="shell"><header className="top"><div><div className="pill">DECISION QUEUE</div><h1>Actions</h1><p className="muted">A read-only worklist assembled from receivable, payable and exception evidence.</p></div></header><div className="panel"><div className="metric">{rows.length}</div><p className="muted">items requiring review</p></div><div className="panel" style={{marginTop:18}}><table><thead><tr><th>Priority</th><th>Area</th><th>Item</th><th>Owner</th><th>Amount</th><th>Next step</th><th>Records</th></tr></thead><tbody>{rows.map((x:any)=><tr key={x.id}><td><span className={`status ${x.priority.toLowerCase()}`}>{x.priority}</span></td><td>{x.domain}</td><td><strong>{x.title}</strong><div className="muted">{x.why}</div></td><td>{x.owner}</td><td>₹{x.amount.toLocaleString('en-IN',{maximumFractionDigits:0})}</td><td>{x.action}</td><td><code>{x.refs.join(', ')}</code></td></tr>)}</tbody></table></div></main>}

import { actionQueue } from '@/lib/finance';

export default async function Actions() {
  const rows = await actionQueue();

  return (
    <main className="shell">
      <header className="top">
        <div>
          <div className="pill">DECISION QUEUE</div>
          <h1>Actions</h1>
          <p className="muted">
            A read-only worklist assembled from receivable, payable and
            exception evidence.
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="metric">{rows.length}</div>
        <p className="muted">items requiring review</p>
      </section>

      <section className="panel" style={{ marginTop: 18 }}>
        <table>
          <thead>
            <tr>
              <th>Priority</th>
              <th>Area</th>
              <th>Item</th>
              <th>Owner</th>
              <th>Amount</th>
              <th>Next step</th>
              <th>Records</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((x: any, index: number) => (
              <tr
                key={`${x.domain ?? 'item'}-${x.id ?? 'missing'}-${index}`}
              >
                <td>
                  <span className={`status ${String(x.priority).toLowerCase()}`}>
                    {x.priority}
                  </span>
                </td>

                <td>{x.domain}</td>

                <td>
                  <strong>{x.title}</strong>
                  <div className="muted">{x.why}</div>
                </td>

                <td>{x.owner}</td>

                <td>
                  ₹
                  {Number(x.amount).toLocaleString('en-IN', {
                    maximumFractionDigits: 0,
                  })}
                </td>

                <td>{x.action}</td>

                <td>
                  <code>{Array.isArray(x.refs) ? x.refs.join(', ') : ''}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}