
import { NextRequest, NextResponse } from 'next/server';
import { offlineAnswer } from '@/lib/agent/offline';
import { verifyFigures } from '@/lib/agent/verify';
import { TOOLS, execTool } from '@/lib/agent/tools';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const baseUrl = () =>
  (process.env.LLAMA_BASE_URL || '').trim().replace(/\/+$/, '');

const modelName = () =>
  (process.env.LLAMA_MODEL || 'llama3.1:8b').trim();

const llmEnabled = () => baseUrl().length > 0;

const SYSTEM_PROMPT = `
You are the DDL Labs Finance Working Capital Intelligence Agent.

You explain verified results from the company's financial database.

MANDATORY RULES:
1. Use only the financial evidence supplied in the request.
2. Never invent financial figures, customers, vendors or transactions.
3. Never independently calculate or modify financial figures.
4. Preserve all amounts and identifiers exactly as supplied.
5. Distinguish overdue balances from total outstanding balances.
6. Explain missing or unavailable data explicitly.
7. Do not assert fraud without verified evidence.
8. Never initiate, approve or execute payments.
9. Never change credit limits, write off balances or update ledgers.
10. Do not claim bank or GL reconciliation without source records.
11. Do not invent inventory data or a full Cash Conversion Cycle.
12. If evidence reports an error, disclose it.

Use INR when the evidence uses INR.
Keep the answer concise and suitable for finance management.
`;

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

/**
 * Select only tools that actually exist in tools.ts.
 * The model does not choose tool names.
 */
function selectTool(question: string): {
  name: string;
  args: Record<string, unknown>;
} | null {
  const q = question.toLowerCase();

  const customerMatch = question.match(/\bC\d{3}\b/i);

  if (
    customerMatch &&
    /(customer|credit risk|risk profile|payment behaviour|payment behavior|dispute)/i.test(q)
  ) {
    return {
      name: 'explain_customer_risk',
      args: { customer_id: customerMatch[0].toUpperCase() },
    };
  }

  if (
    /(collection priorit|prioriti[sz]e.*collection|top .*customer.*(overdue|collection)|highest overdue customer|collection action)/i.test(q)
  ) {
    const limitMatch = q.match(/\btop\s+(\d{1,2})\b/);
    const limit = limitMatch
      ? Math.min(50, Math.max(1, Number(limitMatch[1])))
      : 10;

    return {
      name: 'collection_priorities',
      args: { limit },
    };
  }

  if (
    /(vendor|supplier).*(payment|priorit|overdue|hold)|(payment|priorit).*(vendor|supplier)/i.test(q)
  ) {
    const limitMatch = q.match(/\btop\s+(\d{1,2})\b/);
    const limit = limitMatch
      ? Math.min(50, Math.max(1, Number(limitMatch[1])))
      : 20;

    return {
      name: 'vendor_payment_priorities',
      args: { limit },
    };
  }

  if (
    /(exception|unallocated|anomal|unusual transaction|data quality issue)/i.test(q)
  ) {
    return {
      name: 'investigate_exception',
      args: {},
    };
  }

  if (
    /(billing shortfall|collection shortfall|billing.*collection|collection.*billing)/i.test(q)
  ) {
    const monthsMatch = q.match(/(\d{1,2})\s*months?/);
    const months = monthsMatch
      ? Math.min(36, Math.max(1, Number(monthsMatch[1])))
      : 12;

    return {
      name: 'billing_shortfall',
      args: { months },
    };
  }

  if (
    /(receivables increase|increasing receivable|receivable trend|ar trend|why.*receivable.*increase)/i.test(q)
  ) {
    return {
      name: 'receivables_increase_analysis',
      args: {},
    };
  }

  if (
    /(dashboard|working capital position|working capital summary|ar outstanding|ap outstanding|accounts receivable.*summary|accounts payable.*summary|overall financial position)/i.test(q)
  ) {
    return {
      name: 'get_dashboard_metrics',
      args: {},
    };
  }

  return null;
}

async function callLlama(messages: ChatMessage[]) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const key = process.env.LLAMA_API_KEY?.trim();

  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }

  const response = await fetch(
    `${baseUrl()}/chat/completions`,
    {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({
        model: modelName(),
        messages,
        temperature: 0,
        stream: false,
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();

    throw new Error(
      `Ollama endpoint returned ${response.status}: ${detail.slice(0, 500)}`,
    );
  }

  return response.json();
}

async function runOffline(question: string, context: unknown) {
  const traces: any[] = [];

  const result = await offlineAnswer(
    question,
    context || {},
    (trace, data) => {
      traces.push({
        ...trace,
        evidence: data ?? null,
      });
    },
  );

  return NextResponse.json({
    answer: result.answer,
    context: result.context,
    evidence: traces,
    mode: 'offline',
    verification: verifyFigures(result.answer, []),
  });
}

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    provider: 'ollama',
    mode: llmEnabled() ? 'llm' : 'offline',
    model: modelName(),
    tools: TOOLS.map((tool) => tool.name),
    toolCalling: false,
    executionMode: 'backend-selected-tools',
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  const question =
    typeof body?.question === 'string'
      ? body.question.trim()
      : '';

  if (!question) {
    return NextResponse.json(
      { error: 'Question is required.' },
      { status: 400 },
    );
  }

  if (question.length > 5000) {
    return NextResponse.json(
      { error: 'Question is too long.' },
      { status: 400 },
    );
  }

  try {
    if (!llmEnabled()) {
      return await runOffline(question, body?.context);
    }

    const selected = selectTool(question);

    // Questions that do not match a registered tool use
    // the existing deterministic offline finance assistant.
    if (!selected) {
      return await runOffline(question, body?.context);
    }

    const registeredTool = TOOLS.find(
      (tool) => tool.name === selected.name,
    );

    if (!registeredTool) {
      throw new Error('Selected finance tool is not registered.');
    }

    // Execute the authoritative TypeScript finance function.
    const result = await execTool(
      selected.name,
      selected.args,
    );

    const evidence = [{
      name: selected.name,
      arguments: selected.args,
      ...result,
    }];

    if (!result.ok) {
      return NextResponse.json({
        answer: `The finance tool ${selected.name} could not complete the request. Error: ${result.error || 'Unknown tool error'}. No financial conclusion has been generated.`,
        mode: 'tool_error',
        provider: 'postgresql',
        evidence,
        toolCalls: 1,
      });
    }

    // Ollama only explains the actual backend result.
    // It cannot select or execute additional tools.
    let answer: string;

    try {
      const data = await callLlama([
        {
          role: 'system',
          content: SYSTEM_PROMPT,
        },
        {
          role: 'user',
          content:
            `User question:\n${question}\n\n` +
            `Authoritative result from registered finance tool ` +
            `${selected.name}:\n` +
            `${JSON.stringify(result.result).slice(0, 30000)}\n\n` +
            `Explain these results. Do not add figures or facts ` +
            `that are not present in the tool result.`,
        },
      ]);

      answer =
        data?.choices?.[0]?.message?.content?.trim() || '';
    } catch (error) {
      console.error('Ollama explanation error:', error);

      // The database result remains available even if
      // the language model cannot explain it.
      answer =
        `The finance tool ${selected.name} executed successfully. ` +
        `Here is its authoritative result:\n\n` +
        JSON.stringify(result.result, null, 2);
    }

    if (!answer) {
      answer =
        `The finance tool ${selected.name} executed successfully. ` +
        `Here is its authoritative result:\n\n` +
        JSON.stringify(result.result, null, 2);
    }

    return NextResponse.json({
      answer,
      mode: 'llm',
      provider: 'ollama',
      model: modelName(),
      evidence,
      verification: verifyFigures(answer, []),
      toolCalls: 1,
    });
  } catch (error) {
    console.error('Finance agent error:', error);

    return NextResponse.json(
      {
        error: 'Finance agent request failed.',
        detail:
          error instanceof Error
            ? error.message
            : String(error),
      },
      { status: 502 },
    );
  }
}
