import Link from 'next/link';
import { dashboardMetrics } from '@/lib/finance';
import { inrCompact } from '@/lib/format';

export const dynamic = 'force-dynamic';

const capabilities = [
  {
    number: '01',
    eyebrow: 'RECEIVABLES INTELLIGENCE',
    title: 'Turn outstanding invoices into a clear collection plan.',
    body: 'Understand overdue exposure, ageing, customer concentration and collection priorities from transaction-level AR data.',
    href: '/receivables',
    action: 'Explore receivables',
  },
  {
    number: '02',
    eyebrow: 'PAYABLES INTELLIGENCE',
    title: 'See what is due, what is overdue and what needs review.',
    body: 'Review payable exposure, vendor payment priorities, payment holds and the timing of cash commitments.',
    href: '/payables',
    action: 'Explore payables',
  },
  {
    number: '03',
    eyebrow: 'CUSTOMER RISK',
    title: 'Prioritise attention using evidence, not guesswork.',
    body: 'Bring customer behaviour, invoice history, disputes and follow-up context into one decision-support view.',
    href: '/customers',
    action: 'Review customers',
  },
  {
    number: '04',
    eyebrow: 'AI FINANCE AGENT',
    title: 'Ask finance questions and inspect the supporting evidence.',
    body: 'Use the agent to investigate working-capital movements, collection pressure, vendor priorities and exceptions.',
    href: '/agent',
    action: 'Open finance agent',
  },
];

const principles = [
  ['Evidence-linked answers', 'Financial outputs are grounded in backend finance functions and ledger records.'],
  ['Read-only by design', 'The application supports analysis and prioritisation; it does not approve payments or mutate ledgers.'],
  ['Transparent limitations', 'Metrics are only presented when the required source data is available.'],
];

export default async function HomePage() {
  const metrics = await dashboardMetrics();

  return (
    <main className="landing-page">
      <section className="landing-hero">
        <div className="landing-grid-glow" aria-hidden="true" />
        <div className="landing-hero-inner">
          <div className="landing-eyebrow"><span className="live-dot" /> DDL LABS <i /> WORKING CAPITAL INTELLIGENCE</div>
          <h1>
            Make working capital<br />
            <span className="landing-gradient">work smarter.</span>
          </h1>
          <p className="landing-lede">
            Evidence-backed receivables and payables intelligence for sharper
            cash-flow decisions. See the exposure, understand the drivers and
            know where to focus next.
          </p>
          <div className="landing-actions">
            <Link href="/overview" className="landing-primary">Open overview <span>↗</span></Link>
            <Link href="/agent" className="landing-secondary">Ask the finance agent <span>→</span></Link>
          </div>
          <div className="landing-proofline">
            <span>TRANSACTION-LEVEL DATA</span><b /> <span>READ-ONLY DECISION SUPPORT</span><b /> <span>TRACEABLE EVIDENCE</span>
          </div>
        </div>
        <div className="landing-orbit orbit-one" aria-hidden="true" />
        <div className="landing-orbit orbit-two" aria-hidden="true" />
        <div className="landing-scroll-note"><span /> EXPLORE THE PLATFORM</div>
      </section>

      <section className="landing-metrics" aria-label="Live working capital metrics">
        <div className="landing-section-kicker">LIVE FINANCIAL SNAPSHOT <span>AS OF {metrics.as_of_date}</span></div>
        <div className="landing-metric-grid">
          <article className="landing-metric">
            <span>AR OUTSTANDING</span>
            <strong>{inrCompact(metrics.ar_total)}</strong>
            <small>Open receivables</small>
          </article>
          <article className="landing-metric">
            <span>AP OUTSTANDING</span>
            <strong>{inrCompact(metrics.ap_total)}</strong>
            <small>Open payables</small>
          </article>
          <article className="landing-metric">
            <span>OVERDUE RECEIVABLES</span>
            <strong>{inrCompact(metrics.ar_overdue)}</strong>
            <small>{metrics.ar_overdue_pct.toFixed(1)}% of AR outstanding</small>
          </article>
          <article className="landing-metric">
            <span>NET TRADE WORKING CAPITAL</span>
            <strong>{inrCompact(metrics.net_trade_working_capital)}</strong>
            <small>Receivables less payables</small>
          </article>
        </div>
        <p className="landing-footnote">Figures are retrieved from the configured finance database. Open the Overview for detailed trends and ageing.</p>
      </section>

      <section className="landing-capabilities">
        <div className="landing-section-intro">
          <div className="landing-section-kicker">ONE CONNECTED FINANCE WORKSPACE</div>
          <h2>From financial data<br />to <span className="landing-gradient">decisive action.</span></h2>
          <p>Explore the core capabilities behind a more informed working-capital operating rhythm.</p>
        </div>
        <div className="landing-capability-grid">
          {capabilities.map((item) => (
            <Link href={item.href} className="landing-capability-card" key={item.number}>
              <div className="landing-card-top"><span>{item.number}</span><span className="landing-card-arrow">↗</span></div>
              <div className="landing-card-eyebrow">{item.eyebrow}</div>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <div className="landing-card-link">{item.action} <span>→</span></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="landing-method">
        <div className="landing-method-copy">
          <div className="landing-section-kicker">BUILT FOR FINANCIAL CONTROL</div>
          <h2>Clarity you can<br /><span className="landing-gradient">trace back to source.</span></h2>
          <p>Working Capital Intelligence connects decision-support experiences to finance functions that query your underlying transaction records. The agent explains; the backend remains the source of truth.</p>
          <Link href="/methodology" className="landing-text-link">Explore methodology <span>↗</span></Link>
        </div>
        <div className="landing-principles">
          {principles.map(([title, body], index) => (
            <article className="landing-principle" key={title}>
              <span className="landing-principle-index">0{index + 1}</span>
              <div><h3>{title}</h3><p>{body}</p></div>
              <span className="landing-principle-mark">+</span>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div className="landing-cta-orb" aria-hidden="true" />
        <div className="landing-section-kicker">YOUR NEXT FINANCE DECISION STARTS HERE</div>
        <h2>See the whole picture.<br /><span className="landing-gradient">Act on what matters.</span></h2>
        <p>Move from a portfolio-level view to the invoices, customers, vendors and exceptions behind it.</p>
        <div className="landing-actions">
          <Link href="/overview" className="landing-primary">Go to overview <span>↗</span></Link>
          <Link href="/receivables" className="landing-secondary">Explore receivables <span>→</span></Link>
        </div>
      </section>

      <footer className="landing-footer">
        <Link href="/" className="landing-footer-brand">DDL<span> / </span>WORKING CAPITAL INTELLIGENCE</Link>
        <span>Evidence-backed finance decision support</span>
        <Link href="/methodology">Methodology ↗</Link>
      </footer>
    </main>
  );
}
