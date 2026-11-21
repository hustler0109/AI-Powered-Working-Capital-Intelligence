// import {explainCustomerRisk} from '@/lib/finance';
// export default async function Customer({params}:{params:Promise<{id:string}>}){const {id}=await params;const d=await explainCustomerRisk(id);if(d.error)return <main className="shell"><div className="panel"><h1>Customer not found</h1><p className="muted">{d.error}</p></div></main>;const r:any=d.risk;return <main className="shell"><header className="top"><div><div className="pill">CUSTOMER RISK</div><h1>{d.customer.customer_name}</h1><p className="muted">{d.customer.customer_id} · {d.customer.region||'Region not supplied'}</p></div></header><div className="grid3"><div className="panel"><div className="muted">Calculated score</div><div className="metric">{r?.score ?? '—'}/100</div><span className={`status ${(r?.tier||'Low').toLowerCase()}`}>{r?.tier}</span></div><div className="panel"><div className="muted">Outstanding</div><div className="metric">₹{Number(r?.outstanding||0).toLocaleString('en-IN',{maximumFractionDigits:0})}</div><div className="muted">{r?.open_invoices} open invoices</div></div><div className="panel"><div className="muted">Oldest overdue</div><div className="metric">{r?.max_days_overdue||0}</div><div className="muted">days past due</div></div></div><section className="panel" style={{marginTop:18}}><h2>Why this score</h2><p className="muted">The calculated score uses overdue age, credit utilisation, disputed exposure and broken/no-response follow-ups. The source risk label is not an input.</p><div className="grid2"><div><h3>Open invoices</h3><table><thead><tr><th>Invoice</th><th>Due</th><th>Days overdue</th><th>Outstanding</th></tr></thead><tbody>{d.evidence!.open_invoices.map((x:any)=><tr key={x.invoice_id}><td><code>{x.invoice_id}</code></td><td>{x.due_date}</td><td>{x.days_overdue}</td><td>₹{Number(x.outstanding).toLocaleString('en-IN',{maximumFractionDigits:0})}</td></tr>)}</tbody></table></div><div><h3>Disputes & follow-ups</h3><p><strong>{d.evidence!.disputes.length}</strong> dispute records</p><p><strong>{d.evidence!.followups.length}</strong> collection follow-ups</p><div className="muted">Source records are retained for drill-down and audit context.</div></div></div></section></main>}

import { scoredCustomers } from '@/lib/finance';
import CustomerDirectory from './CustomerDirectory';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  const customers = await scoredCustomers();

  return (
    <main className="shell">
      <header className="top">
        <div>
          <div className="pill">CUSTOMER INTELLIGENCE</div>
          <h1>Customer portfolio</h1>
          <p className="muted">
            Monitor customer exposure, overdue receivables and collection risk.
            All figures are sourced from PostgreSQL.
          </p>
        </div>
      </header>

      <CustomerDirectory customers={customers} />
    </main>
  );
}