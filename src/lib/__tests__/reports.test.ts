import { describe, expect, it, vi } from 'vitest';
import {
  LEAD_IP_MAX_PER_HOUR,
  LeadSubmissionSchema,
  REPORT_ID_REGEX,
  SAVE_REPORT_IP_MAX_PER_HOUR,
  buildHourlyCounterKey,
} from '../reports-schema';
import {
  LEAD_SAVED_EMAIL_NOTICE,
  executeSaveReport,
  executeSubmitLead,
} from '../reports-server';
import {
  DEFAULT_RESEND_FROM_EMAIL,
  type EmailSender,
  type SupabaseStore,
  createResendEmailSender,
  resolveResendFromEmail,
} from '../supabase-server';

function buildValidWorkloadInput() {
  return {
    lines: [
      {
        id: 'line-1',
        name: 'Support Chat',
        currentModelId: 'gpt-6.3-astra',
        requestsPerMonth: 40_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 400,
        taskType: 'chat' as const,
        qualityRequirement: 'good_enough' as const,
        repeatedPrefixPct: 60,
        batchablePct: 10,
      },
    ],
  };
}

function createInTestFakeSupabaseStore(initialCountMap: Record<string, number> = {}) {
  const counters = new Map<string, number>(Object.entries(initialCountMap));
  const reports: Array<{ id: string; input: unknown; summary: unknown }> = [];
  const leads: Array<Record<string, unknown>> = [];

  const store: SupabaseStore = {
    async incrementCounter(pKey: string) {
      const next = (counters.get(pKey) ?? 0) + 1;
      counters.set(pKey, next);
      return next;
    },
    async insertReport(record) {
      reports.push(record);
    },
    async getReportById(id) {
      return reports.find((r) => r.id === id) ?? null;
    },
    async insertLead(record) {
      leads.push(record as unknown as Record<string, unknown>);
    },
  };

  return { store, counters, reports, leads };
}

describe('lead schema validation and honeypot protection', () => {
  it('accepts a valid email and optional lead metadata, and rejects a bad email', () => {
    const validLead = LeadSubmissionSchema.safeParse({
      reportId: 'AbCdEf1234',
      email: 'team@acme.ai',
      company: 'Acme AI',
      role: 'CTO',
      spendBand: '$5,000 - $25,000 / mo',
      kind: 'report_email',
      website: '',
    });
    expect(validLead.success).toBe(true);

    const validPriceAlert = LeadSubmissionSchema.safeParse({
      email: 'alerts@acme.ai',
      kind: 'price_alert',
    });
    expect(validPriceAlert.success).toBe(true);

    const badEmail = LeadSubmissionSchema.safeParse({
      email: 'not-a-valid-email',
      company: 'Acme AI',
    });
    expect(badEmail.success).toBe(false);

    const emptyEmail = LeadSubmissionSchema.safeParse({
      email: '   ',
    });
    expect(emptyEmail.success).toBe(false);
  });

  it('rejects bots when the hidden honeypot field is filled', async () => {
    const honeypotParsed = LeadSubmissionSchema.safeParse({
      email: 'bot@spam.example',
      website: 'https://spam-link.example',
    });
    expect(honeypotParsed.success).toBe(false);

    const fake = createInTestFakeSupabaseStore();
    const insertLeadSpy = vi.spyOn(fake.store, 'insertLead');
    const sendSpy = vi.fn(async () => {});
    const emailSender: EmailSender = { sendReportEmail: sendSpy };

    const result = await executeSubmitLead({
      body: {
        reportId: 'AbCdEf1234',
        email: 'bot@spam.example',
        website: 'http://bot.example',
      },
      clientIp: '198.51.100.7',
      env: {},
      store: fake.store,
      emailSender,
    });

    expect(result.status).toBe(400);
    if (result.status !== 200) {
      expect(result.body.code).toBe('bot_detected');
    }
    expect(insertLeadSpy).not.toHaveBeenCalled();
    expect(sendSpy).not.toHaveBeenCalled();
  });
});

describe('hourly counter rate-limit logic via increment_counter', () => {
  it('blocks the 6th lead request per IP per hour with HTTP 429', async () => {
    const fixedNow = Date.UTC(2026, 11, 15, 14, 25, 0);
    const clientIp = '203.0.113.42';
    const expectedKey = buildHourlyCounterKey('lead', clientIp, fixedNow);
    expect(expectedKey).toBe('lead:203.0.113.42:2026-12-15T14');

    const fake = createInTestFakeSupabaseStore();
    const emailSender: EmailSender = {
      sendReportEmail: vi.fn(async () => {}),
    };

    for (let i = 1; i <= LEAD_IP_MAX_PER_HOUR; i += 1) {
      const res = await executeSubmitLead({
        body: {
          reportId: 'AbCdEf1234',
          email: `user${i}@example.com`,
          kind: 'report_email',
        },
        clientIp,
        env: { appUrl: 'https://tokenledger.example' },
        store: fake.store,
        emailSender,
        nowMs: fixedNow,
      });
      expect(res.status).toBe(200);
    }

    const sixth = await executeSubmitLead({
      body: {
        reportId: 'AbCdEf1234',
        email: 'user6@example.com',
        kind: 'report_email',
      },
      clientIp,
      env: { appUrl: 'https://tokenledger.example' },
      store: fake.store,
      emailSender,
      nowMs: fixedNow,
    });

    expect(sixth.status).toBe(429);
    if (sixth.status !== 200) {
      expect(sixth.body.code).toBe('rate_limit_lead');
      expect(sixth.body.error.toLowerCase()).toContain('limit');
    }
    expect(fake.leads).toHaveLength(LEAD_IP_MAX_PER_HOUR);
  });

  it('blocks the 21st saved report per IP per hour with HTTP 429', async () => {
    const fixedNow = Date.UTC(2026, 11, 15, 14, 25, 0);
    const clientIp = '203.0.113.99';
    const expectedKey = buildHourlyCounterKey('save_report', clientIp, fixedNow);
    expect(expectedKey).toBe('save_report:203.0.113.99:2026-12-15T14');

    const fake = createInTestFakeSupabaseStore({
      [expectedKey]: SAVE_REPORT_IP_MAX_PER_HOUR,
    });

    const overLimit = await executeSaveReport({
      body: { input: buildValidWorkloadInput() },
      clientIp,
      env: {},
      store: fake.store,
      nowMs: fixedNow,
    });

    expect(overLimit.status).toBe(429);
    if (overLimit.status !== 201) {
      expect(overLimit.body.code).toBe('rate_limit_save_report');
    }
    expect(fake.reports).toHaveLength(0);
  });
});

describe('save-report recomputation and lead email resilience', () => {
  it('recomputes summary server-side with a 10-char id and stores no email', async () => {
    const fake = createInTestFakeSupabaseStore();

    const saved = await executeSaveReport({
      body: {
        input: buildValidWorkloadInput(),
        summary: { totals: { totalMonthlySavingUsd: 999_999 } },
      },
      clientIp: '198.51.100.12',
      env: {},
      store: fake.store,
    });

    expect(saved.status).toBe(201);
    if (saved.status !== 201) {
      throw new Error('Expected save-report to succeed');
    }
    expect(saved.body.id).toMatch(REPORT_ID_REGEX);
    expect(fake.reports).toHaveLength(1);
    const stored = fake.reports[0];
    const totals = (stored.summary as { totals: { totalMonthlySavingUsd: number } }).totals;
    expect(totals.totalMonthlySavingUsd).not.toBe(999_999);
    expect(totals.totalMonthlySavingUsd).toBeCloseTo(1449.976, 3);
    expect('email' in stored).toBe(false);
  });

  it('keeps the lead in Supabase and returns the report link and demo notice without error when email sending fails', async () => {
    const fake = createInTestFakeSupabaseStore();
    const failingEmailSender: EmailSender = {
      async sendReportEmail() {
        throw new Error('Resend rejected recipient address in test mode');
      },
    };

    const res = await executeSubmitLead({
      body: {
        reportId: 'ZxYwVu1234',
        email: 'founder@startup.io',
        kind: 'price_alert',
      },
      clientIp: '198.51.100.20',
      env: { appUrl: 'https://tokenledger.example' },
      store: fake.store,
      emailSender: failingEmailSender,
    });

    expect(res.status).toBe(200);
    if (res.status !== 200) {
      throw new Error('Expected lead to stay saved when email fails');
    }
    expect(res.body.saved).toBe(true);
    expect(res.body.emailSent).toBe(false);
    expect(res.body.reportPath).toBe('/r/ZxYwVu1234');
    expect(res.body.message).toBe(LEAD_SAVED_EMAIL_NOTICE);
    expect(fake.leads).toHaveLength(1);
    expect(fake.leads[0]).toMatchObject({
      report_id: 'ZxYwVu1234',
      email: 'founder@startup.io',
      kind: 'price_alert',
    });
  });

  it('defaults Resend sender to TokenLedger <onboarding@resend.dev> and honors RESEND_FROM_EMAIL when set', async () => {
    expect(resolveResendFromEmail(undefined)).toBe(DEFAULT_RESEND_FROM_EMAIL);
    expect(resolveResendFromEmail('')).toBe(DEFAULT_RESEND_FROM_EMAIL);
    expect(resolveResendFromEmail('TokenLedger Alerts <alerts@custom.dev>')).toBe(
      'TokenLedger Alerts <alerts@custom.dev>',
    );

    const capturedPayloads: Array<Record<string, unknown>> = [];
    const mockFetch: typeof fetch = (async (_url, init) => {
      capturedPayloads.push(JSON.parse(String(init?.body ?? '{}')));
      return new Response(JSON.stringify({ id: 'email_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const defaultSender = createResendEmailSender(
      're_test_key_placeholder',
      resolveResendFromEmail(undefined),
      mockFetch,
    );
    await defaultSender.sendReportEmail({
      toEmail: 'owner@example.com',
      reportUrl: 'https://tokenledger.example/r/AbCdEf1234',
      kind: 'report_email',
    });
    expect(capturedPayloads[0]?.from).toBe('TokenLedger <onboarding@resend.dev>');

    const customSender = createResendEmailSender(
      're_test_key_placeholder',
      resolveResendFromEmail('Custom <reports@example.com>'),
      mockFetch,
    );
    await customSender.sendReportEmail({
      toEmail: 'owner@example.com',
      reportUrl: 'https://tokenledger.example/r/AbCdEf1234',
      kind: 'report_email',
    });
    expect(capturedPayloads[1]?.from).toBe('Custom <reports@example.com>');
  });
});
