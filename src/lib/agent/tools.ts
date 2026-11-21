
import {
  dashboardMetrics,
  receivablesIncrease,
  collectionPriorities,
  billingShortfall,
  explainCustomerRisk,
  vendorPaymentPriorities,
  detectExceptions,
} from '../finance';

export const TOOLS = [
  {
    name: 'get_dashboard_metrics',
    description: 'Retrieve authoritative AR, AP and working capital dashboard metrics.',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'receivables_increase_analysis',
    description: 'Analyse increasing receivables, billing, collections and major customer drivers.',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'collection_priorities',
    description: 'Retrieve ranked collection priorities and invoice-level collection actions.',
    parameters: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
          description: 'Maximum number of collection actions.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'billing_shortfall',
    description: 'Compare customer billing and collections to identify collection shortfalls.',
    parameters: {
      type: 'object',
      properties: {
        months: {
          type: 'integer',
          minimum: 1,
          maximum: 36,
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'explain_customer_risk',
    description: 'Investigate a customer using profile, outstanding invoices, payment behaviour and disputes.',
    parameters: {
      type: 'object',
      properties: {
        customer_id: {
          type: 'string',
          pattern: '^C[0-9]{3}$',
        },
      },
      required: ['customer_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'vendor_payment_priorities',
    description: 'Retrieve vendor bill priorities, overdue amounts, holds and payment-related risks. Read-only.',
    parameters: {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 50,
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'investigate_exception',
    description: 'Retrieve financial exception records including unallocated cash and unusual transactions.',
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
] as const;

export type ToolName = (typeof TOOLS)[number]['name'];

function safeLimit(value: unknown, fallback: number): number {
  const n = Number(value);

  if (!Number.isFinite(n)) return fallback;

  return Math.min(50, Math.max(1, Math.floor(n)));
}

function safeMonths(value: unknown): number {
  const n = Number(value);

  if (!Number.isFinite(n)) return 12;

  return Math.min(36, Math.max(1, Math.floor(n)));
}

export async function execTool(
  name: string,
  args: Record<string, unknown> = {},
) {
  try {
    let result: unknown;

    switch (name) {
      case 'get_dashboard_metrics':
        result = await dashboardMetrics();
        break;

      case 'receivables_increase_analysis':
        result = await receivablesIncrease();
        break;

      case 'collection_priorities':
        result = await collectionPriorities(
          safeLimit(args.limit, 10),
        );
        break;

      case 'billing_shortfall':
        result = await billingShortfall(
          safeMonths(args.months),
        );
        break;

      case 'explain_customer_risk': {
        const customerId = String(args.customer_id ?? '')
          .trim()
          .toUpperCase();

        if (!/^C\d{3}$/.test(customerId)) {
          return {
            ok: false,
            error: 'Invalid customer ID. Expected format C001.',
          };
        }

        result = await explainCustomerRisk(customerId);
        break;
      }

      case 'vendor_payment_priorities':
        result = await vendorPaymentPriorities(
          safeLimit(args.limit, 20),
        );
        break;

      case 'investigate_exception':
        result = await detectExceptions();
        break;

      default:
        return {
          ok: false,
          error: `Unknown tool: ${name}`,
        };
    }

    return {
      ok: true,
      tool: name,
      result,
    };
  } catch (error) {
    return {
      ok: false,
      tool: name,
      error:
        error instanceof Error
          ? error.message
          : 'Financial tool execution failed.',
    };
  }
}
