import { randomInt } from 'node:crypto';
import {
  LEAD_IP_MAX_PER_HOUR,
  LeadSubmissionSchema,
  REPORT_ID_LENGTH,
  REPORT_ID_REGEX,
  type RateLimitScope,
  SAVE_REPORT_IP_MAX_PER_HOUR,
  SaveReportRequestSchema,
  buildHourlyCounterKey,
} from './reports-schema.ts';
import {
  type EmailSender,
  type SupabaseStore,
  createResendEmailSender,
  createSupabaseStore,
  isConfiguredSecret,
} from './supabase-server.ts';
import { calculateWorkloadSavings, type WorkloadSavingsReport } from './workload-savings.ts';
import type { ValidatedMultiLineWorkload } from './workload-schema-core.ts';

const REPORT_ID_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

export function generateReportId(length: number = REPORT_ID_LENGTH): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += REPORT_ID_ALPHABET[randomInt(0, REPORT_ID_ALPHABET.length)];
  }
  return out;
}

export function resolvePublicAppUrl(
  rawAppUrl: string | undefined,
  rawVercelUrl?: string | undefined,
): string {
  const candidates = [
    rawAppUrl,
    rawVercelUrl ? `https://${rawVercelUrl}` : undefined,
  ];
  for (const candidate of candidates) {
    if (!candidate || candidate === 'MY_APP_URL') {
      continue;
    }
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Try next candidate.
    }
  }
  return 'http://localhost:3000';
}

export interface RateLimitCheckResult {
  allowed: boolean;
  count: number;
  limit: number;
  message?: string;
}

export async function checkHourlyCounterLimit(params: {
  store: Pick<SupabaseStore, 'incrementCounter'>;
  scope: RateLimitScope;
  clientIp: string;
  maxPerHour: number;
  nowMs?: number;
}): Promise<RateLimitCheckResult> {
  const key = buildHourlyCounterKey(params.scope, params.clientIp, params.nowMs);
  const count = await params.store.incrementCounter(key);

  if (count > params.maxPerHour) {
    return {
      allowed: false,
      count,
      limit: params.maxPerHour,
      message:
        params.scope === 'lead'
          ? `Too many submissions from your connection (limit ${params.maxPerHour} per hour). Please wait a little while before trying again.`
          : `Too many saved reports from your connection (limit ${params.maxPerHour} per hour). Please wait a little while before trying again.`,
    };
  }

  return {
    allowed: true,
    count,
    limit: params.maxPerHour,
  };
}

export interface ServerStorageEnv {
  supabaseUrl?: string;
  supabaseServiceRoleKey?: string;
  resendApiKey?: string;
  resendFromEmail?: string;
  appUrl?: string;
  vercelUrl?: string;
}

export type SaveReportHttpResult =
  | {
      status: 201;
      body: {
        id: string;
        reportPath: string;
      };
    }
  | {
      status: 400 | 429 | 502 | 503;
      body: {
        error: string;
        code: string;
      };
    };

export async function executeSaveReport(params: {
  body: unknown;
  clientIp: string;
  env: ServerStorageEnv;
  store?: SupabaseStore;
  computeSummary?: (input: ValidatedMultiLineWorkload) => WorkloadSavingsReport;
  idGenerator?: () => string;
  nowMs?: number;
}): Promise<SaveReportHttpResult> {
  const parsed = SaveReportRequestSchema.safeParse(params.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      status: 400,
      body: {
        error: firstIssue?.message ?? 'Invalid workload input.',
        code: 'invalid_workload',
      },
    };
  }

  let store = params.store;
  if (!store) {
    if (
      !isConfiguredSecret(params.env.supabaseUrl) ||
      !isConfiguredSecret(params.env.supabaseServiceRoleKey)
    ) {
      return {
        status: 503,
        body: {
          error:
            'Saving reports is unavailable because Supabase credentials are not configured on the server.',
          code: 'storage_unconfigured',
        },
      };
    }
    store = createSupabaseStore(
      params.env.supabaseUrl,
      params.env.supabaseServiceRoleKey,
    );
  }

  try {
    const limitResult = await checkHourlyCounterLimit({
      store,
      scope: 'save_report',
      clientIp: params.clientIp,
      maxPerHour: SAVE_REPORT_IP_MAX_PER_HOUR,
      nowMs: params.nowMs,
    });
    if (!limitResult.allowed) {
      return {
        status: 429,
        body: {
          error:
            limitResult.message ??
            'Too many saved reports this hour. Please try again later.',
          code: 'rate_limit_save_report',
        },
      };
    }

    const compute = params.computeSummary ?? calculateWorkloadSavings;
    const recomputedReport = compute(parsed.data.input);
    const id = (params.idGenerator ?? generateReportId)();

    // Store strictly workload input + engine summary (never store any email on reports).
    await store.insertReport({
      id,
      input: recomputedReport.input,
      summary: {
        totals: recomputedReport.totals,
        lineResults: recomputedReport.lineResults,
      },
    });

    return {
      status: 201,
      body: {
        id,
        reportPath: `/r/${id}`,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        error: 'Could not save your report right now. Please try again shortly.',
        code: 'storage_error',
      },
    };
  }
}

export type GetReportHttpResult =
  | {
      status: 200;
      body: {
        id: string;
        report: WorkloadSavingsReport;
      };
    }
  | {
      status: 400 | 404 | 502 | 503;
      body: {
        error: string;
        code: string;
      };
    };

export async function executeGetReport(params: {
  id: string;
  env: ServerStorageEnv;
  store?: SupabaseStore;
}): Promise<GetReportHttpResult> {
  if (!REPORT_ID_REGEX.test(params.id)) {
    return {
      status: 400,
      body: {
        error: 'Invalid report link format.',
        code: 'invalid_report_id',
      },
    };
  }

  let store = params.store;
  if (!store) {
    if (
      !isConfiguredSecret(params.env.supabaseUrl) ||
      !isConfiguredSecret(params.env.supabaseServiceRoleKey)
    ) {
      return {
        status: 503,
        body: {
          error: 'Saved reports are unavailable because database credentials are not configured.',
          code: 'storage_unconfigured',
        },
      };
    }
    store = createSupabaseStore(
      params.env.supabaseUrl,
      params.env.supabaseServiceRoleKey,
    );
  }

  try {
    const row = await store.getReportById(params.id);
    if (!row) {
      return {
        status: 404,
        body: {
          error: 'That saved report was not found.',
          code: 'report_not_found',
        },
      };
    }

    const parsedInput = SaveReportRequestSchema.shape.input.safeParse(row.input);
    if (!parsedInput.success) {
      return {
        status: 404,
        body: {
          error: 'Saved report data is invalid.',
          code: 'report_corrupt',
        },
      };
    }

    const report = calculateWorkloadSavings(parsedInput.data);
    return {
      status: 200,
      body: {
        id: row.id,
        report,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        error: 'Could not load the saved report right now.',
        code: 'storage_error',
      },
    };
  }
}

export type SubmitLeadHttpResult =
  | {
      status: 200;
      body: {
        saved: true;
        emailSent: boolean;
        reportId: string | null;
        reportPath: string | null;
        message: string;
      };
    }
  | {
      status: 400 | 429 | 502 | 503;
      body: {
        error: string;
        code: string;
      };
    };

export async function executeSubmitLead(params: {
  body: unknown;
  clientIp: string;
  env: ServerStorageEnv;
  store?: SupabaseStore;
  emailSender?: EmailSender;
  nowMs?: number;
}): Promise<SubmitLeadHttpResult> {
  const parsed = LeadSubmissionSchema.safeParse(params.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const isHoneypot = firstIssue?.path[0] === 'website';
    return {
      status: 400,
      body: {
        error: firstIssue?.message ?? 'Please check your submission details.',
        code: isHoneypot ? 'bot_detected' : 'invalid_lead',
      },
    };
  }

  let store = params.store;
  if (!store) {
    if (
      !isConfiguredSecret(params.env.supabaseUrl) ||
      !isConfiguredSecret(params.env.supabaseServiceRoleKey)
    ) {
      return {
        status: 503,
        body: {
          error:
            'Saving requests is unavailable because Supabase credentials are not configured on the server.',
          code: 'storage_unconfigured',
        },
      };
    }
    store = createSupabaseStore(
      params.env.supabaseUrl,
      params.env.supabaseServiceRoleKey,
    );
  }

  try {
    const limitResult = await checkHourlyCounterLimit({
      store,
      scope: 'lead',
      clientIp: params.clientIp,
      maxPerHour: LEAD_IP_MAX_PER_HOUR,
      nowMs: params.nowMs,
    });
    if (!limitResult.allowed) {
      return {
        status: 429,
        body: {
          error:
            limitResult.message ??
            'Too many submissions this hour. Please wait and try again.',
          code: 'rate_limit_lead',
        },
      };
    }

    const data = parsed.data;
    const reportId = data.reportId ?? null;
    const reportPath = reportId ? `/r/${reportId}` : null;

    await store.insertLead({
      report_id: reportId,
      email: data.email,
      company: data.company || null,
      role: data.role || null,
      spend_band: data.spendBand || null,
      kind: data.kind,
    });

    // Attempt email delivery after persisting the lead; if email fails, keep the lead
    // and return a clear message so the UI still shows the saved status & report link.
    let emailSender = params.emailSender;
    if (!emailSender && isConfiguredSecret(params.env.resendApiKey)) {
      emailSender = createResendEmailSender(
        params.env.resendApiKey,
        isConfiguredSecret(params.env.resendFromEmail)
          ? params.env.resendFromEmail
          : undefined,
      );
    }

    if (!emailSender) {
      return {
        status: 200,
        body: {
          saved: true,
          emailSent: false,
          reportId,
          reportPath,
          message: reportPath
            ? `Your details were saved, but email delivery is not configured right now. Use your direct report link ${reportPath}.`
            : 'Your details were saved, but email delivery is not configured right now.',
        },
      };
    }

    const appOrigin = resolvePublicAppUrl(
      params.env.appUrl,
      params.env.vercelUrl,
    );
    const reportUrl = reportPath ? `${appOrigin}${reportPath}` : null;

    try {
      await emailSender.sendReportEmail({
        toEmail: data.email,
        reportUrl,
        kind: data.kind,
        company: data.company || undefined,
      });

      return {
        status: 200,
        body: {
          saved: true,
          emailSent: true,
          reportId,
          reportPath,
          message:
            data.kind === 'price_alert'
              ? `Saved! We sent a confirmation email with your stack report link to ${data.email}.`
              : `Saved and sent your report link to ${data.email}.`,
        },
      };
    } catch {
      return {
        status: 200,
        body: {
          saved: true,
          emailSent: false,
          reportId,
          reportPath,
          message: reportPath
            ? `Your request was saved, but the email could not be sent right now. Copy your direct report link ${reportPath} below.`
            : 'Your request was saved, but the email could not be sent right now.',
        },
      };
    }
  } catch {
    return {
      status: 502,
      body: {
        error: 'Could not save your request right now. Please try again shortly.',
        code: 'storage_error',
      },
    };
  }
}
