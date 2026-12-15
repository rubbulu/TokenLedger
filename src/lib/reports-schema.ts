import { z } from 'zod';
import { MultiLineWorkloadSchema } from './workload-schema-core.ts';

export const REPORT_ID_LENGTH = 10;
export const REPORT_ID_REGEX = /^[A-Za-z0-9]{10}$/;

export const SAVE_REPORT_IP_MAX_PER_HOUR = 20;
export const LEAD_IP_MAX_PER_HOUR = 5;

export const MONTHLY_SPEND_BAND_OPTIONS = [
  'Under $1,000 / mo',
  '$1,000 - $5,000 / mo',
  '$5,000 - $25,000 / mo',
  '$25,000 - $100,000 / mo',
  '$100,000+ / mo',
] as const;

export const LeadKindSchema = z.enum(['report_email', 'price_alert']);
export type LeadKind = z.infer<typeof LeadKindSchema>;

export const SaveReportRequestSchema = z.object({
  input: MultiLineWorkloadSchema,
});

export const LeadEmailSchema = z
  .string({ message: 'Enter an email address.' })
  .trim()
  .min(1, 'Enter an email address.')
  .max(254, 'Email address must be 254 characters or fewer.')
  .email('Enter a valid email address.');

export const LeadSubmissionSchema = z
  .object({
    reportId: z
      .string()
      .trim()
      .regex(REPORT_ID_REGEX, 'Report ID must be a 10-character code.')
      .optional()
      .nullable(),
    email: LeadEmailSchema,
    company: z
      .string()
      .trim()
      .max(120, 'Company name must be 120 characters or fewer.')
      .optional()
      .default(''),
    role: z
      .string()
      .trim()
      .max(120, 'Role must be 120 characters or fewer.')
      .optional()
      .default(''),
    spendBand: z
      .string()
      .trim()
      .max(60, 'Spend band must be 60 characters or fewer.')
      .optional()
      .default(''),
    kind: LeadKindSchema.default('report_email'),
    // Hidden honeypot field; must remain empty for legitimate human users.
    website: z.string().max(200).optional().default(''),
  })
  .refine((data) => data.website.trim().length === 0, {
    message: 'Submission could not be verified.',
    path: ['website'],
  });

export type SaveReportRequest = z.infer<typeof SaveReportRequestSchema>;
export type LeadSubmission = z.infer<typeof LeadSubmissionSchema>;

export type RateLimitScope = 'save_report' | 'lead';

export function formatUtcHourKey(nowMs: number = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 13);
}

export function normalizeRateLimitIp(rawIp: string): string {
  const cleaned = rawIp.trim().replace(/[^a-zA-Z0-9.:_-]/g, '_');
  return cleaned.length > 0 ? cleaned.slice(0, 64) : 'unknown';
}

export function buildHourlyCounterKey(
  scope: RateLimitScope,
  clientIp: string,
  nowMs: number = Date.now(),
): string {
  const ipPart = normalizeRateLimitIp(clientIp);
  const hourPart = formatUtcHourKey(nowMs);
  return `${scope}:${ipPart}:${hourPart}`;
}
