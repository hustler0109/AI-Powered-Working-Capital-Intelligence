'use client';



import { useState } from 'react';
import Link from 'next/link';

import type { CSSProperties } from 'react';

export const dynamic = 'force-dynamic';

type Evidence = {

  name?: string;

  tool?: string;

  ok?: boolean;

  result?: unknown;

  error?: string;

  arguments?: Record<string, unknown>;

};



type AgentResponse = {

  answer?: string;

  mode?: string;

  evidence?: Evidence[];

  toolCalls?: number;

  error?: string;

  detail?: string;

};



const styles: Record<string, CSSProperties> = {

  page: {

    minHeight: '100vh',

    background: '#07110d',

    color: '#edf6ef',

    padding: '32px',

  },

  header: {

    display: 'flex',

    justifyContent: 'space-between',

    alignItems: 'center',

    flexWrap: 'wrap',

    gap: 20,

    marginBottom: 30,

  },

  title: {

    fontSize: 'clamp(27px, 4vw, 38px)',

    fontWeight: 750,

    letterSpacing: '-1.4px',

    margin: '14px 0 7px',

  },

  muted: {

    color: '#91a99a',

    fontSize: 13,

    lineHeight: 1.6,

  },

  // pill: {

  //   display: 'inline-block',

  //   color: '#80e5a6',

  //   background: 'rgba(32, 112, 68, .2)',

  //   border: '1px solid rgba(102, 210, 145, .25)',

  //   padding: '7px 13px',

  //   borderRadius: 30,

  //   fontSize: 10,

  //   fontWeight: 750,

  //   letterSpacing: 1.2,

  // },

  pill: {

  display: 'inline-block',

  color: '#9be7ba',

  background: '#0e2a1c',

  border: '1px solid #1b4a31',

  padding: '7px 13px',

  borderRadius: 30,

  fontSize: 10,

  fontWeight: 750,

  letterSpacing: 1.2,

},

  panel: {

    background: 'linear-gradient(145deg, #102219, #0a1710)',

    border: '1px solid rgba(111, 190, 139, .19)',

    borderRadius: 18,

    padding: 23,

    minWidth: 0,

    boxShadow: '0 12px 35px rgba(0,0,0,.16)',

  },

  grid: {

    display: 'grid',

    gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))',

    gap: 16,

    marginBottom: 20,

  },

  metric: {

    position: 'relative',

    overflow: 'hidden',

    background: 'linear-gradient(145deg,#142d20,#0b1912)',

    border: '1px solid rgba(111,190,139,.24)',

    borderRadius: 16,

    padding: 21,

    minHeight: 105,

    boxShadow: '0 8px 24px rgba(0,0,0,.15)',

  },

  input: {

    width: '100%',

    minHeight: 145,

    resize: 'vertical',

    background: '#07110d',

    color: '#edf6ef',

    border: '1px solid #34543e',

    borderRadius: 11,

    padding: 15,

    fontSize: 14,

    lineHeight: 1.7,

    boxSizing: 'border-box',

    outline: 'none',

  },

  button: {

    background: 'linear-gradient(120deg,#83e2a5,#54bd80)',

    color: '#06130a',

    border: 0,

    borderRadius: 10,

    padding: '13px 22px',

    fontWeight: 750,

    cursor: 'pointer',

    boxShadow: '0 5px 18px rgba(83,205,128,.16)',

  },

  tableWrap: {

    overflowX: 'auto',

    marginTop: 16,

    borderRadius: 10,

  },

  table: {

    width: '100%',

    borderCollapse: 'collapse',

    fontSize: 13,

    minWidth: 550,

  },

  th: {

    color: '#9bb9a5',

    textAlign: 'left',

    padding: '13px 11px',

    borderBottom: '1px solid #34543e',

    whiteSpace: 'nowrap',

    background: '#10251a',

  },

  td: {

    padding: '13px 11px',

    borderBottom: '1px solid #20382a',

    verticalAlign: 'top',

    color: '#d7e9dc',

  },

};



function money(value: unknown) {

  const n = Number(value);



  if (!Number.isFinite(n)) {

    return String(value ?? '—');

  }



  return new Intl.NumberFormat('en-IN', {

    style: 'currency',

    currency: 'INR',

    minimumFractionDigits: 2,

    maximumFractionDigits: 2,

  }).format(n);

}



function titleCase(value: string) {

  return value

    .replace(/\_/g, ' ')

    .replace(/\b\w/g, (letter) => letter.toUpperCase());

}



function displayValue(key: string, value: unknown) {

  if (value === null || value === undefined) return '—';



  if (

    typeof value === 'number' ||

    (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value))

  ) {

    if (/(pct|percent|percentage)/i.test(key)) {

      return `${Number(value).toFixed(2)}%`;

    }



    if (

      /(amount|outstanding|overdue|capital|receipt|payment|risk|disputed|exposure|total|balance|at_risk)/i.test(key)

    ) {

      return money(value);

    }

  }



  if (typeof value === 'boolean') {

    return value ? 'Yes' : 'No';

  }



  if (typeof value === 'object') {

    return JSON.stringify(value);

  }



  return String(value);

}



function DataTable({

  rows,

}: {

  rows: Record<string, unknown>[];

}) {

  if (!rows.length) return null;



  const keys = Array.from(

    new Set(rows.flatMap((row) => Object.keys(row))),

  );



  return (

    <div style={styles.tableWrap}>

      <table style={styles.table}>

        <thead>

          <tr>

            {keys.map((key) => (

              <th key={key} style={styles.th}>

                {titleCase(key)}

              </th>

            ))}

          </tr>

        </thead>



        <tbody>

          {rows.map((row, index) => (

            <tr key={index}>

              {keys.map((key) => (

                <td key={key} style={styles.td}>

                  {displayValue(key, row[key])}

                </td>

              ))}

            </tr>

          ))}

        </tbody>

      </table>

    </div>

  );

}



function EvidenceView({

  evidence,

}: {

  evidence: Evidence[];

}) {

  if (!evidence.length) return null;



  return (

    <section style={{ marginTop: 24 }}>

      <div style={{ marginBottom: 15 }}>

        <span style={styles.pill}>SOURCE RECORDS</span>

        <h2 style={{ marginBottom: 5 }}>Financial evidence</h2>

        <p style={styles.muted}>

          Results returned by registered backend finance tools.

        </p>

      </div>



      {evidence.map((item, index) => {

        const data: any = item.result;



        const rows = Array.isArray(data)

          ? data

          : Array.isArray(data?.customers)

            ? data.customers

            : Array.isArray(data?.queue)

              ? data.queue

              : Array.isArray(data?.items)

                ? data.items

                : null;



        return (

          <div

            key={index}

            className="finance-card"

            style={{ marginBottom: 16 }}

          >

            <div className="evidence-heading">

              <div>

                <div className="finance-card-label">

                  Backend source

                </div>

                <h3 style={{ margin: '7px 0' }}>

                  {titleCase(item.name || item.tool || 'Finance tool')}

                </h3>

              </div>



              <span className={`evidence-status ${item.ok === false ? 'failed' : 'success'}`}>

                {item.ok === false ? 'Execution failed' : 'Result returned'}

              </span>

            </div>



            <p style={styles.muted}>

              Source tool: {item.name || item.tool || 'Backend finance tool'}

            </p>



            {item.error && (

              <p style={{ color: '#ff9b9b' }}>{item.error}</p>

            )}



            {rows && <DataTable rows={rows} />}



            {data && !rows && typeof data === 'object' && (

              <div style={styles.grid}>

                {Object.entries(data).map(([key, value]) => (

                  <div className="finance-card" key={key}>

                    <div className="finance-card-label">

                      {titleCase(key)}

                    </div>



                    <div className="finance-card-value">

                      {Array.isArray(value) || (value && typeof value === 'object')

                        ? JSON.stringify(value)

                        : displayValue(key, value)}

                    </div>

                  </div>

                ))}

              </div>

            )}



            {data === null || data === undefined ? (

              <p style={styles.muted}>No structured result was returned.</p>

            ) : null}

          </div>

        );

      })}

    </section>

  );

}



const suggestions = [

  {

    icon: '◈',

    label: 'Working capital position',

    question: 'Explain our current working capital position.',

  },

  {

    icon: '↗',

    label: 'Collections priorities',

    question: 'Show the top 5 customers to prioritize for collections.',

  },

  {

    icon: '◇',

    label: 'Vendor payments',

    question: 'Show the top 5 vendors to prioritize for payment.',

  },

  {

    icon: '◎',

    label: 'Working capital exceptions',

    question: 'Identify all working capital exceptions.',

  },

];



export default function Agent() {

  const [q, setQ] = useState('');

  const [a, setA] = useState('');

  const [busy, setBusy] = useState(false);

  const [mode, setMode] = useState('');

  const [evidence, setEvidence] = useState<Evidence[]>([]);

  const [error, setError] = useState('');



  async function ask() {

    if (!q.trim() || busy) return;



    setBusy(true);

    setA('');

    setEvidence([]);

    setError('');



    try {

      const response = await fetch('/api/agent', {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

        },

        body: JSON.stringify({ question: q }),

      });



      const data: AgentResponse = await response.json();



      setMode(data.mode || '');

      setEvidence(Array.isArray(data.evidence) ? data.evidence : []);

      setA(data.answer || '');



      if (!response.ok) {

        setError(data.detail || data.error || 'Request failed.');

      }



      if (!data.answer && !data.evidence?.length && !data.error) {

        setError('The finance agent returned no answer or evidence.');

      }

    } catch (err) {

      setError(

        err instanceof Error

          ? err.message

          : 'Unable to contact finance agent.',

      );

    } finally {

      setBusy(false);

    }

  }



  return (

    <main className="finance-page" style={styles.page}>

      <header style={styles.header}>

        <div>

          <span style={styles.pill}>

            DDL LABS · FINANCE INTELLIGENCE

          </span>



          <h1 style={styles.title}>

            Working Capital Intelligence

          </h1>



          <p style={styles.muted}>

            Evidence-backed financial analysis powered by PostgreSQL and Ollama.

          </p>

        </div>





      </header>



      <section className="finance-card">

        <div className="section-heading">

          <div>

            <span className="finance-card-label">AI FINANCE ASSISTANT</span>

            <h2 style={{ margin: '8px 0' }}>

              Ask the finance agent

            </h2>

            <p style={styles.muted}>

              Ask questions about receivables, collections, vendor payments and exceptions.

            </p>

          </div>



          <div className="agent-orb">✦</div>

        </div>



        <textarea

          value={q}

          onChange={(event) => setQ(event.target.value)}

          onKeyDown={(event) => {

            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {

              ask();

            }

          }}

          placeholder="Example: Which customers should our collections team prioritize?"

          style={styles.input}

        />



        <div className="agent-controls">

          <button

            onClick={ask}

            disabled={busy || !q.trim()}

            style={{

              ...styles.button,

              opacity: busy ? 0.6 : 1,

            }}

          >

            {busy ? 'Analysing...' : 'Ask finance agent'}

          </button>



          <span style={styles.muted}>Ctrl + Enter to submit</span>



          {mode && (

            <span style={styles.pill}>

              {mode.toUpperCase()} MODE

            </span>

          )}

        </div>



        <div style={{ marginTop: 25 }}>

          <div className="finance-card-label" style={{ marginBottom: 12 }}>

            QUICK ANALYSIS

          </div>



          <div className="suggestion-grid">

            {suggestions.map((item) => (

              <button

                key={item.label}

                className="finance-suggestion"

                onClick={() => setQ(item.question)}

              >

                <span className="suggestion-icon">{item.icon}</span>

                <span>{item.label}</span>

                <span className="suggestion-arrow">↗</span>

              </button>

            ))}

          </div>

        </div>

      </section>



      {error && (

        <section className="finance-card error-card" style={{ marginTop: 20 }}>

          <strong>Request issue</strong>

          <p>{error}</p>

        </section>

      )}



      {busy && (

        <section className="finance-card loading-card" style={{ marginTop: 20 }}>

          <div className="loading-indicator" />

          <div>

            <strong>Analysing financial data</strong>

            <p style={styles.muted}>

              Waiting for the finance agent to return its result.

            </p>

          </div>

        </section>

      )}



      {a && (

        <section className="finance-card answer-card" style={{ marginTop: 22 }}>

          <div className="finance-card-label">AGENT RESPONSE</div>

          <h2 style={{ marginTop: 8 }}>Analysis</h2>



          <div className="answer-text">

            {a}

          </div>

        </section>

      )}



      <EvidenceView evidence={evidence} />



      <section style={{ marginTop: 28 }}>

        <div style={{ marginBottom: 15 }}>

          <span className="finance-card-label">CONTROL FRAMEWORK</span>

          <h2 style={{ margin: '8px 0' }}>Financial controls</h2>

          <p style={styles.muted}>

            Built-in safeguards for financial decision support.

          </p>

        </div>



        <div className="control-grid">
          {[
            {
              icon: '◈',
              title: 'Verified figures',
              text: 'Financial figures are sourced from backend finance tools.',
              href: '/methodology',
            },
            {
              icon: '◇',
              title: 'Fraud safeguards',
              text: 'Missing documentation is not proof of fraud.',
              href: '/exceptions',
            },
            {
              icon: '↗',
              title: 'Read-only controls',
              text: 'No payment approval or ledger mutation is available.',
              href: '/actions',
            },
            {
              icon: '◎',
              title: 'Data limitations',
              text: 'CCC, DIO and bank/GL reconciliation require additional source data.',
              href: '/methodology',
            },
          ].map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="finance-control-card"
              aria-label={`Open ${item.title}`}
              style={{ color: 'inherit', textDecoration: 'none' }}
            >
              <div className="finance-control-icon">{item.icon}</div>
              <strong>{item.title}</strong>
              <p>{item.text}</p>
            </Link>
          ))}
        </div>

      </section>



      <footer className="finance-footer">

        DDL Labs · Working Capital Intelligence · Read-only financial decision support

      </footer>

    </main>

  );

}
