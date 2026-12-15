export interface SavedReportRecord {
  id: string;
  input: unknown;
  summary: unknown;
}

export interface LeadInsertRecord {
  report_id: string | null;
  email: string;
  company: string | null;
  role: string | null;
  spend_band: string | null;
  kind: 'report_email' | 'price_alert';
}

export interface SupabaseStore {
  incrementCounter(pKey: string): Promise<number>;
  insertReport(record: SavedReportRecord): Promise<void>;
  getReportById(id: string): Promise<SavedReportRecord | null>;
  insertLead(record: LeadInsertRecord): Promise<void>;
}

export interface TransactionalEmailParams {
  toEmail: string;
  reportUrl: string | null;
  kind: 'report_email' | 'price_alert';
  company?: string;
}

export interface EmailSender {
  sendReportEmail(params: TransactionalEmailParams): Promise<void>;
}

export function isConfiguredSecret(value: string | undefined): value is string {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  return (
    trimmed.length > 0 &&
    !trimmed.startsWith('MY_') &&
    !trimmed.startsWith('your_')
  );
}

export function parseIncrementCounterResponse(payload: unknown): number {
  if (typeof payload === 'number' && Number.isFinite(payload)) {
    return payload;
  }
  if (Array.isArray(payload) && payload.length > 0) {
    return parseIncrementCounterResponse(payload[0]);
  }
  if (payload && typeof payload === 'object') {
    for (const val of Object.values(payload)) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        return val;
      }
    }
  }
  throw new Error('Unexpected increment_counter response shape from Supabase.');
}

export function createSupabaseStore(
  supabaseUrl: string,
  serviceRoleKey: string,
  fetchImpl: typeof fetch = fetch,
): SupabaseStore {
  const baseUrl = supabaseUrl.replace(/\/+$/, '');
  const baseHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    'Content-Type': 'application/json',
  };

  return {
    async incrementCounter(pKey: string): Promise<number> {
      const response = await fetchImpl(
        `${baseUrl}/rest/v1/rpc/increment_counter`,
        {
          method: 'POST',
          headers: baseHeaders,
          body: JSON.stringify({ p_key: pKey }),
        },
      );

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(
          `Supabase increment_counter failed (${response.status}): ${detail}`,
        );
      }

      const payload: unknown = await response.json();
      return parseIncrementCounterResponse(payload);
    },

    async insertReport(record: SavedReportRecord): Promise<void> {
      const response = await fetchImpl(`${baseUrl}/rest/v1/reports`, {
        method: 'POST',
        headers: {
          ...baseHeaders,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(record),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(
          `Supabase insert report failed (${response.status}): ${detail}`,
        );
      }
    },

    async getReportById(id: string): Promise<SavedReportRecord | null> {
      const url = `${baseUrl}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=id,input,summary&limit=1`;
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: baseHeaders,
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(
          `Supabase get report failed (${response.status}): ${detail}`,
        );
      }

      const rows = (await response.json()) as unknown;
      if (!Array.isArray(rows) || rows.length === 0) {
        return null;
      }
      const first = rows[0] as SavedReportRecord;
      return first;
    },

    async insertLead(record: LeadInsertRecord): Promise<void> {
      const response = await fetchImpl(`${baseUrl}/rest/v1/leads`, {
        method: 'POST',
        headers: {
          ...baseHeaders,
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(record),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(
          `Supabase insert lead failed (${response.status}): ${detail}`,
        );
      }
    },
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export const DEFAULT_RESEND_FROM_EMAIL = 'TokenLedger <onboarding@resend.dev>';

export function resolveResendFromEmail(rawFromEmail: string | undefined): string {
  return isConfiguredSecret(rawFromEmail)
    ? rawFromEmail.trim()
    : DEFAULT_RESEND_FROM_EMAIL;
}

export function createResendEmailSender(
  resendApiKey: string,
  fromEmail: string = DEFAULT_RESEND_FROM_EMAIL,
  fetchImpl: typeof fetch = fetch,
): EmailSender {
  const resolvedFromEmail = resolveResendFromEmail(fromEmail);
  return {
    async sendReportEmail({
      toEmail,
      reportUrl,
      kind,
      company,
    }: TransactionalEmailParams): Promise<void> {
      const isPriceAlert = kind === 'price_alert';
      const subject = isPriceAlert
        ? 'TokenLedger price-drop alerts enabled for your stack'
        : 'Your TokenLedger LLM cost optimisation report';

      const safeCompany = company ? escapeHtml(company) : null;
      const safeReportUrl = reportUrl ? escapeHtml(reportUrl) : null;

      const htmlParts = [
        `<div style="font-family: system-ui, -apple-system, sans-serif; color: #0f172a; line-height: 1.5; max-width: 560px;">`,
        `<h1 style="font-size: 20px; margin: 0 0 12px;">${
          isPriceAlert
            ? 'Price-drop alerts enabled'
            : 'Your TokenLedger report is ready'
        }</h1>`,
        safeCompany
          ? `<p style="margin: 0 0 12px;">Workspace / Company: <strong>${safeCompany}</strong></p>`
          : '',
        `<p style="margin: 0 0 16px;">${
          isPriceAlert
            ? 'We saved your watched model stack and will notify you when verified list prices change.'
            : 'Your LLM workload cost optimisation report has been saved and can be reopened any time.'
        }</p>`,
        safeReportUrl
          ? `<p style="margin: 0 0 16px;"><a href="${safeReportUrl}" style="display: inline-block; background: #1d4ed8; color: #ffffff; text-decoration: none; font-weight: 600; padding: 10px 18px; border-radius: 8px;">View saved report</a></p><p style="font-size: 13px; color: #475569; margin: 0;">Direct link: <a href="${safeReportUrl}">${safeReportUrl}</a></p>`
          : '',
        `</div>`,
      ].filter(Boolean);

      const textParts = [
        isPriceAlert
          ? 'Price-drop alerts enabled for your TokenLedger stack.'
          : 'Your TokenLedger LLM cost optimisation report is ready.',
        company ? `Company: ${company}` : '',
        reportUrl ? `View your saved report: ${reportUrl}` : '',
      ].filter(Boolean);

      const response = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resolvedFromEmail,
          to: [toEmail],
          subject,
          html: htmlParts.join('\n'),
          text: textParts.join('\n\n'),
        }),
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw new Error(`Resend API error (${response.status}): ${detail}`);
      }
    },
  };
}
