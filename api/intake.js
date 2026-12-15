// src/lib/intake-server.ts
import { GoogleGenAI } from "@google/genai";

// src/data/pricing.ts
var PRICING_CHECKED_ON = "2026-12-12";
var PRICING_CATALOG = [
  // OpenAI
  {
    provider: "OpenAI",
    id: "gpt-6.2-astra",
    name: "gpt-6.2-astra",
    tier: "flagship",
    input: 8,
    output: 40,
    cacheRead: 0.4,
    cacheWrite: 10,
    cacheWriteExtended: { label: "12h", price: 20 },
    batchInput: 4,
    batchOutput: 20,
    batchCacheRead: 0.2,
    notes: "Cache write $10.00 (30 min) or $20.00 (12 h).",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "OpenAI",
    id: "gpt-6.3-astra",
    name: "gpt-6.3-astra",
    tier: "flagship",
    input: 8,
    output: 40,
    cacheRead: 0.4,
    cacheWrite: 10,
    cacheWriteExtended: { label: "12h", price: 20 },
    batchInput: null,
    batchOutput: null,
    batchCacheRead: null,
    longContext: {
      thresholdInputTokens: 272e3,
      input: 16,
      output: 60,
      cacheRead: 0.8,
      cacheWrite: 20,
      cacheWriteExtended: { label: "12h", price: 40 },
      batchInput: null,
      batchOutput: null
    },
    unverifiedNotes: [
      "UNVERIFIED: batch pricing for gpt-6.3-astra."
    ],
    notes: "Replaced gpt-6.2-astra as OpenAI default Astra model. Standard rates apply up to 272,000 input tokens; above 272,000 input tokens, long-context rates ($16 input, $0.80 cache read, $60 output, $20 30m / $40 12h cache write) apply to the whole request.",
    sourceUrl: "https://developers.openai.com/api/docs/models/gpt-6.3-astra",
    checkedOn: "2026-12-13"
  },
  {
    provider: "OpenAI",
    id: "gpt-6.2-sol",
    name: "gpt-6.2-sol",
    tier: "mid",
    input: 2,
    output: 10,
    cacheRead: 0.1,
    cacheWrite: 2.5,
    cacheWriteExtended: { label: "12h", price: 5 },
    batchInput: 1,
    batchOutput: 5,
    batchCacheRead: 0.05,
    notes: "Cache write $2.50 (30 min) or $5.00 (12 h).",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "OpenAI",
    id: "gpt-6-luna",
    name: "gpt-6-luna",
    tier: "smallest",
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    cacheWriteExtended: null,
    batchInput: 0.05,
    batchOutput: 0.25,
    batchCacheRead: 5e-3,
    notes: "Cache write $0.125 (30 min).",
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  // Anthropic
  {
    provider: "Anthropic",
    id: "claude-fable-5.2",
    name: "Claude Fable 5.2",
    tier: "unclassified",
    input: 8,
    output: 40,
    cacheRead: 0.2,
    cacheWrite: 10,
    cacheWriteExtended: { label: "1h", price: 16 },
    batchInput: 4,
    batchOutput: 20,
    notes: "Cache write $10 (5m) or $16 (1h). Batch API = 50% off input and output; not available with fast mode.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Anthropic",
    id: "claude-opus-5.5",
    name: "Claude Opus 5.5",
    tier: "flagship",
    input: 4,
    output: 20,
    cacheRead: 0.2,
    cacheWrite: 5,
    cacheWriteExtended: { label: "1h", price: 8 },
    batchInput: 2,
    batchOutput: 10,
    notes: "Cache write $5 (5m) or $8 (1h). Batch API = 50% off input and output; not available with fast mode.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Anthropic",
    id: "claude-sonnet-5.5",
    name: "Claude Sonnet 5.5",
    tier: "mid",
    input: 2,
    output: 10,
    cacheRead: 0.1,
    cacheWrite: 2.5,
    cacheWriteExtended: { label: "1h", price: 4 },
    batchInput: 1,
    batchOutput: 5,
    unverifiedNotes: [
      "UNVERIFIED conflict: Sonnet 5.5 model page shows cache read $0.20; main pricing table shows $0.10. Using $0.10."
    ],
    notes: "Cache write $2.50 (5m) or $4 (1h). Batch API = 50% off input and output; not available with fast mode.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Anthropic",
    id: "claude-haiku-5.5",
    name: "Claude Haiku 5.5",
    tier: "smallest",
    input: 0.1,
    output: 0.5,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    cacheWriteExtended: { label: "1h", price: 0.2 },
    batchInput: 0.05,
    batchOutput: 0.25,
    longContext: {
      thresholdInputTokens: 1e5,
      input: 0.5,
      output: 2.5,
      cacheRead: 0.05,
      cacheWrite: 0.625,
      cacheWriteExtended: { label: "1h", price: 1 },
      batchInput: 0.25,
      batchOutput: 1.25
    },
    notes: "Listed rates apply to prompts up to 100k tokens; prompts over 100k tokens are billed at $0.50 input / $2.50 output. Batch API not available with fast mode.",
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  // Google
  {
    provider: "Google",
    id: "gemini-4-carbon",
    name: "gemini-4-carbon",
    tier: "flagship",
    input: 4,
    output: 20,
    cacheRead: 0.2,
    cacheWrite: null,
    batchInput: 2,
    batchOutput: 10,
    batchCacheRead: 0.1,
    notes: "Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Google",
    id: "gemini-4-neon",
    name: "gemini-4-neon",
    tier: "mid",
    input: 3,
    output: 15,
    cacheRead: 0.15,
    cacheWrite: null,
    batchInput: 1.5,
    batchOutput: 7.5,
    batchCacheRead: 0.075,
    notes: "Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Google",
    id: "gemini-4-hydrogen",
    name: "gemini-4-hydrogen",
    tier: "unclassified",
    input: 1.5,
    output: 7.5,
    cacheRead: 0.075,
    cacheWrite: null,
    batchInput: 0.75,
    batchOutput: 3.75,
    batchCacheRead: 0.0375,
    notes: "Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Google",
    id: "gemini-3.5-flash-lite",
    name: "gemini-3.5-flash-lite",
    tier: "smallest",
    input: 0.3,
    output: 2.5,
    cacheRead: 0.03,
    cacheWrite: null,
    cacheStoragePer1MPerHour: 1,
    batchInput: 0.15,
    batchOutput: 1.25,
    notes: "Cache storage costs $1.00 per 1M tokens per hour.",
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  // Mistral
  {
    provider: "Mistral",
    id: "mistral-large-4",
    name: "Mistral Large 4",
    tier: "flagship",
    input: 0.7,
    output: 2.1,
    cacheRead: 0.07,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    unverifiedNotes: [
      "UNVERIFIED: batch pricing (page has a Batch tab; figures not captured).",
      "UNVERIFIED: Large 4 price ($0.70/$2.10) may have been a promo price; confirm on page."
    ],
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Mistral",
    id: "mistral-small-4",
    name: "Mistral Small 4",
    tier: "unclassified",
    input: 0.15,
    output: 0.6,
    cacheRead: null,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    unverifiedNotes: [
      "UNVERIFIED: batch pricing (page has a Batch tab; figures not captured)."
    ],
    notes: "No cached-input price listed.",
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Mistral",
    id: "ministral-3-3b",
    name: "Ministral 3 (3B)",
    tier: "smallest",
    input: 0.1,
    output: 0.1,
    cacheRead: null,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    unverifiedNotes: [
      "UNVERIFIED: batch pricing (page has a Batch tab; figures not captured)."
    ],
    notes: "No cached price listed.",
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  // DeepSeek
  {
    provider: "DeepSeek",
    id: "deepseek-flash",
    name: "deepseek-flash (V4.1-Flash)",
    tier: "smallest",
    input: 0.3,
    output: 1.2,
    cacheRead: 6e-3,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    notes: "Peak price used as list price (peak hours: 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri). Off-peak is half of peak. No batch tier listed; DeepSeek has no mid tier.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "DeepSeek",
    id: "deepseek-v4-pro",
    name: "deepseek-v4-pro",
    tier: "flagship",
    input: 1.32,
    output: 3.96,
    cacheRead: 0.044,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    notes: "Peak price used as list price (peak hours: 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri). Off-peak is half of peak. No batch tier listed; DeepSeek has no mid tier.",
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedOn: PRICING_CHECKED_ON
  },
  // Open-weight, hosted on Groq
  {
    provider: "Groq",
    id: "openai/gpt-oss-120b",
    name: "openai/gpt-oss-120b",
    tier: "flagship",
    input: 0.15,
    output: 0.6,
    cacheRead: 0.075,
    cacheWrite: null,
    batchInput: 0.075,
    batchOutput: 0.3,
    unverifiedNotes: [
      "UNVERIFIED: whether Groq Batch API (50% off) and prompt caching (50% off) discounts stack."
    ],
    notes: "Hosted on Groq. Batch API and prompt caching are each 50% off list price per Groq docs.",
    sourceUrl: "https://console.groq.com/docs/models",
    checkedOn: PRICING_CHECKED_ON
  },
  {
    provider: "Groq",
    id: "openai/gpt-oss-20b",
    name: "openai/gpt-oss-20b",
    tier: "smallest",
    input: 0.075,
    output: 0.3,
    cacheRead: 0.0375,
    cacheWrite: null,
    batchInput: 0.0375,
    batchOutput: 0.15,
    unverifiedNotes: [
      "UNVERIFIED: whether Groq Batch API (50% off) and prompt caching (50% off) discounts stack."
    ],
    notes: "Hosted on Groq. Batch API and prompt caching are each 50% off list price per Groq docs.",
    sourceUrl: "https://console.groq.com/docs/models",
    checkedOn: PRICING_CHECKED_ON
  }
];
function getCatalogModelById(id) {
  return PRICING_CATALOG.find((model) => model.id === id);
}

// src/prompts/intake-prompt.ts
var INTAKE_PROMPT_MODEL = "gemini-3.5-flash-lite";
var INTAKE_MAX_OUTPUT_TOKENS = 800;
var INTAKE_TIMEOUT_MS = 1e4;
var INTAKE_SYSTEM_INSTRUCTION = `You extract structured LLM workload lines for TokenLedger from plain-English descriptions.

Output ONLY valid JSON matching the requested schema: { "lines": [...] } containing 1 to 10 workload objects.

Every field in each workload line is an object: { "value": ..., "inferred": boolean }.
- Set "inferred": false ONLY when the user explicitly stated that value or clearly named it.
- Set "inferred": true whenever you estimate, convert, assume a default, or map an ambiguous model name.

Field rules:
1. name (string, 1-80 chars): concise label for the workload line.
2. currentModelId (exact ID from the provided catalog list): map informal names to the closest catalog model and mark inferred: true if approximate (e.g., GPT flagship -> gpt-6.3-astra; Anthropic Opus/Sonnet/Haiku -> claude-opus-5.5 / claude-sonnet-5.5 / claude-haiku-5.5).
3. requestsPerMonth (positive integer >= 1): if the user gives a daily rate, multiply by 30 and set inferred: true.
4. avgInputTokens (positive integer >= 1): typical prompt/context size; estimate realistically if omitted (e.g., chat 2000, classification 500, code 8000, rag 4000) with inferred: true.
5. avgOutputTokens (positive integer >= 1): typical completion size; estimate realistically if omitted (e.g., classification 50, chat 350, code 800) with inferred: true.
6. taskType: one of "chat", "classification", "summarisation", "code", "rag", "agentic".
7. qualityRequirement: "frontier" (strictly highest quality / accuracy critical), "good_enough" (balanced quality & cost), or "cheapest" (simple routing/extraction/cost-first).
8. repeatedPrefixPct (integer 0-100): share of input tokens made of fixed system prompts, schemas, or few-shot examples.
9. batchablePct (integer 0-100): share of requests that can wait up to 24 hours (e.g., nightly jobs, offline backfills = 100; real-time user chat = 0).`;
function buildIntakePromptInput(description, catalogModelIds) {
  return [
    `Allowed currentModelId values: ${catalogModelIds.join(", ")}`,
    "",
    "User workload description:",
    description
  ].join("\n");
}

// src/lib/reports-schema.ts
import { z as z2 } from "zod";

// src/lib/workload-schema-core.ts
import { z } from "zod";
var MIN_WORKLOAD_LINES = 1;
var MAX_WORKLOAD_LINES = 10;
var LeverTaskTypeSchema = z.enum(
  ["chat", "classification", "summarisation", "code", "rag", "agentic"],
  { message: "Choose a valid task type." }
);
var QualityRequirementSchema = z.enum(
  ["frontier", "good_enough", "cheapest"],
  { message: "Choose a valid quality requirement." }
);
var WorkloadLineSchema = z.object({
  id: z.string().min(1, "Line identifier is required."),
  name: z.string().trim().min(1, "Line name is required.").max(80, "Line name must be 80 characters or fewer."),
  currentModelId: z.string().refine((id) => Boolean(getCatalogModelById(id)), {
    message: "Choose a valid provider and model from the catalog."
  }),
  requestsPerMonth: z.number({ message: "Enter a valid number of requests per month." }).int("Requests per month must be a whole number.").min(1, "Requests per month must be at least 1.").max(1e10, "Requests per month cannot exceed 10,000,000,000."),
  avgInputTokens: z.number({ message: "Enter a valid number of input tokens." }).int("Average input tokens must be a whole number.").min(1, "Average input tokens must be at least 1.").max(2e6, "Average input tokens cannot exceed 2,000,000."),
  avgOutputTokens: z.number({ message: "Enter a valid number of output tokens." }).int("Average output tokens must be a whole number.").min(1, "Average output tokens must be at least 1.").max(2e5, "Average output tokens cannot exceed 200,000."),
  taskType: LeverTaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number({ message: "Repeated-prefix share must be a number." }).min(0, "Repeated-prefix share must be between 0% and 100%.").max(100, "Repeated-prefix share must be between 0% and 100%."),
  batchablePct: z.number({ message: "24-hour batchable share must be a number." }).min(0, "24-hour batchable share must be between 0% and 100%.").max(100, "24-hour batchable share must be between 0% and 100%.")
});
var MultiLineWorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(MIN_WORKLOAD_LINES, `Add at least ${MIN_WORKLOAD_LINES} workload line.`).max(MAX_WORKLOAD_LINES, `You can add at most ${MAX_WORKLOAD_LINES} workload lines.`)
});

// src/lib/reports-schema.ts
var REPORT_ID_REGEX = /^[A-Za-z0-9]{10}$/;
var LeadKindSchema = z2.enum(["report_email", "price_alert"]);
var SaveReportRequestSchema = z2.object({
  input: MultiLineWorkloadSchema
});
var LeadEmailSchema = z2.string({ message: "Enter an email address." }).trim().min(1, "Enter an email address.").max(254, "Email address must be 254 characters or fewer.").email("Enter a valid email address.");
var LeadSubmissionSchema = z2.object({
  reportId: z2.string().trim().regex(REPORT_ID_REGEX, "Report ID must be a 10-character code.").optional().nullable(),
  email: LeadEmailSchema,
  company: z2.string().trim().max(120, "Company name must be 120 characters or fewer.").optional().default(""),
  role: z2.string().trim().max(120, "Role must be 120 characters or fewer.").optional().default(""),
  spendBand: z2.string().trim().max(60, "Spend band must be 60 characters or fewer.").optional().default(""),
  kind: LeadKindSchema.default("report_email"),
  // Hidden honeypot field; must remain empty for legitimate human users.
  website: z2.string().max(200).optional().default("")
}).refine((data) => data.website.trim().length === 0, {
  message: "Submission could not be verified.",
  path: ["website"]
});
function formatUtcHourKey(nowMs = Date.now()) {
  return new Date(nowMs).toISOString().slice(0, 13);
}
function normalizeRateLimitIp(rawIp) {
  const cleaned = rawIp.trim().replace(/[^a-zA-Z0-9.:_-]/g, "_");
  return cleaned.length > 0 ? cleaned.slice(0, 64) : "unknown";
}

// src/lib/intake-rate-limit.ts
var INTAKE_IP_MAX_PER_HOUR = 5;
var INTAKE_IP_WINDOW_MS = 60 * 60 * 1e3;
var INTAKE_DAILY_CAP = 150;
var DAILY_CAP_REACHED_MESSAGE = "AI intake is paused for today, use the form";
function formatUtcDayKey(timestampMs = Date.now()) {
  return new Date(timestampMs).toISOString().slice(0, 10);
}
function buildIntakeHourlyIpKey(rawIp, nowMs = Date.now()) {
  return `intake_ip:${normalizeRateLimitIp(rawIp)}:${formatUtcHourKey(nowMs)}`;
}
function buildIntakeDailyCapKey(nowMs = Date.now()) {
  return `intake_daily:${formatUtcDayKey(nowMs)}`;
}
function secondsUntilNextUtcHour(nowMs) {
  const msIntoHour = nowMs % INTAKE_IP_WINDOW_MS;
  const remainingMs = INTAKE_IP_WINDOW_MS - msIntoHour;
  return Math.max(1, Math.ceil(remainingMs / 1e3));
}
function createIntakeRateLimiter(options) {
  const { store } = options;
  const ipMaxPerHour = options.ipMaxPerHour ?? INTAKE_IP_MAX_PER_HOUR;
  const dailyCap = options.dailyCap ?? INTAKE_DAILY_CAP;
  const nowFn = options.now ?? (() => Date.now());
  return {
    async checkAndConsume(rawIp) {
      const nowMs = nowFn();
      const ipKey = buildIntakeHourlyIpKey(rawIp, nowMs);
      const ipCount = await store.incrementCounter(ipKey);
      if (ipCount > ipMaxPerHour) {
        return {
          allowed: false,
          status: 429,
          code: "rate_limit_ip",
          message: `You have reached the hourly limit of ${ipMaxPerHour} AI intake requests. Please wait a bit or fill in the form manually below.`,
          retryAfterSeconds: secondsUntilNextUtcHour(nowMs)
        };
      }
      const dailyKey = buildIntakeDailyCapKey(nowMs);
      const dailyCount = await store.incrementCounter(dailyKey);
      if (dailyCount > dailyCap) {
        return {
          allowed: false,
          status: 429,
          code: "daily_cap_reached",
          message: DAILY_CAP_REACHED_MESSAGE
        };
      }
      return {
        allowed: true,
        remainingDaily: Math.max(0, dailyCap - dailyCount),
        remainingIpHourly: Math.max(0, ipMaxPerHour - ipCount)
      };
    }
  };
}

// src/lib/intake-schema.ts
import { z as z3 } from "zod";
var INTAKE_MAX_DESCRIPTION_CHARS = 1e3;
var IntakeRequestSchema = z3.object({
  description: z3.string({ message: "Enter a plain-English description of your workloads." }).trim().min(1, "Describe at least one LLM workload before extracting.").max(
    INTAKE_MAX_DESCRIPTION_CHARS,
    `Description must be ${INTAKE_MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters or fewer.`
  )
});
function withInferredFlag(fieldSchema) {
  return z3.object({
    value: fieldSchema,
    inferred: z3.boolean()
  });
}
var IntakeWorkloadLineSchema = z3.object({
  name: withInferredFlag(WorkloadLineSchema.shape.name),
  currentModelId: withInferredFlag(WorkloadLineSchema.shape.currentModelId),
  requestsPerMonth: withInferredFlag(WorkloadLineSchema.shape.requestsPerMonth),
  avgInputTokens: withInferredFlag(WorkloadLineSchema.shape.avgInputTokens),
  avgOutputTokens: withInferredFlag(WorkloadLineSchema.shape.avgOutputTokens),
  taskType: withInferredFlag(WorkloadLineSchema.shape.taskType),
  qualityRequirement: withInferredFlag(WorkloadLineSchema.shape.qualityRequirement),
  repeatedPrefixPct: withInferredFlag(WorkloadLineSchema.shape.repeatedPrefixPct),
  batchablePct: withInferredFlag(WorkloadLineSchema.shape.batchablePct)
});
var IntakePayloadSchema = z3.object({
  lines: z3.array(IntakeWorkloadLineSchema).min(MIN_WORKLOAD_LINES, `Extract at least ${MIN_WORKLOAD_LINES} workload line.`).max(MAX_WORKLOAD_LINES, `Extract at most ${MAX_WORKLOAD_LINES} workload lines.`)
});
function stripMarkdownJsonFence(raw) {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}
function parseIntakeModelOutput(rawText) {
  const candidate = stripMarkdownJsonFence(rawText);
  if (!candidate) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: "malformed_json",
      message: "AI intake returned an empty response. Please enter your workload details in the manual form below."
    };
  }
  let parsedJson;
  try {
    parsedJson = JSON.parse(candidate);
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: "malformed_json",
      message: "AI intake returned malformed JSON. Please enter your workload details in the manual form below."
    };
  }
  const validated = IntakePayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    const issueDetail = firstIssue ? `${firstIssue.path.join(".") || "payload"}: ${firstIssue.message}` : "Validation failed.";
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: "schema_validation_failed",
      message: `AI intake output did not match the workload schema (${issueDetail}). Please review or fill in the manual form below.`,
      issues: validated.error.issues
    };
  }
  return {
    ok: true,
    data: validated.data
  };
}
function buildInferredStringProperty(description, enumValues) {
  return {
    type: "object",
    properties: {
      value: enumValues ? { type: "string", enum: [...enumValues], description } : { type: "string", description },
      inferred: { type: "boolean" }
    },
    required: ["value", "inferred"]
  };
}
function buildInferredIntegerProperty(description, minimum, maximum) {
  return {
    type: "object",
    properties: {
      value: { type: "integer", minimum, maximum, description },
      inferred: { type: "boolean" }
    },
    required: ["value", "inferred"]
  };
}
var INTAKE_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      description: "Up to 10 structured LLM workload lines extracted from the user text.",
      items: {
        type: "object",
        properties: {
          name: buildInferredStringProperty(
            "Short descriptive workload line name (1-80 chars)."
          ),
          currentModelId: buildInferredStringProperty(
            "Exact catalog model id from PRICING_CATALOG.",
            PRICING_CATALOG.map((m) => m.id)
          ),
          requestsPerMonth: buildInferredIntegerProperty(
            "Total monthly API requests as a positive whole integer (convert daily * 30).",
            1,
            1e10
          ),
          avgInputTokens: buildInferredIntegerProperty(
            "Average input tokens per request as a positive whole integer.",
            1,
            2e6
          ),
          avgOutputTokens: buildInferredIntegerProperty(
            "Average output tokens per request as a positive whole integer.",
            1,
            2e5
          ),
          taskType: buildInferredStringProperty(
            "Task category.",
            ["chat", "classification", "summarisation", "code", "rag", "agentic"]
          ),
          qualityRequirement: buildInferredStringProperty(
            "Quality tolerance.",
            ["frontier", "good_enough", "cheapest"]
          ),
          repeatedPrefixPct: buildInferredIntegerProperty(
            "Percentage of prompt tokens that repeat across calls (0-100).",
            0,
            100
          ),
          batchablePct: buildInferredIntegerProperty(
            "Percentage of requests that can wait up to 24 hours for batch pricing (0-100).",
            0,
            100
          )
        },
        required: [
          "name",
          "currentModelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixPct",
          "batchablePct"
        ]
      }
    }
  },
  required: ["lines"]
};

// src/lib/server-error-log.ts
var SECRET_ENV_NAMES = [
  "GEMINI_API_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RESEND_API_KEY"
];
function redactSecrets(rawText) {
  let sanitized = rawText;
  if (typeof process !== "undefined" && process.env) {
    for (const envName of SECRET_ENV_NAMES) {
      const secretVal = process.env[envName]?.trim();
      if (secretVal && secretVal.length >= 6) {
        sanitized = sanitized.split(secretVal).join("[REDACTED]");
      }
    }
  }
  return sanitized.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]").replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, "[REDACTED]").replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, "[REDACTED]").replace(/\bre_[A-Za-z0-9_-]{12,}\b/g, "[REDACTED]").replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[REDACTED]");
}
function logServerError(scope, err) {
  const detail = err instanceof Error ? `${err.name}: ${err.message}` : typeof err === "string" ? err : "Unknown error";
  console.error(`[${scope}]`, redactSecrets(detail));
}

// src/lib/supabase-server.ts
function isConfiguredSecret(value) {
  if (!value) {
    return false;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 && !trimmed.startsWith("MY_") && !trimmed.startsWith("your_");
}
function parseIncrementCounterResponse(payload) {
  if (typeof payload === "number" && Number.isFinite(payload)) {
    return payload;
  }
  if (Array.isArray(payload) && payload.length > 0) {
    return parseIncrementCounterResponse(payload[0]);
  }
  if (payload && typeof payload === "object") {
    for (const val of Object.values(payload)) {
      if (typeof val === "number" && Number.isFinite(val)) {
        return val;
      }
    }
  }
  throw new Error("Unexpected increment_counter response shape from Supabase.");
}
function createSupabaseStore(supabaseUrl, serviceRoleKey, fetchImpl = fetch) {
  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const baseHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json"
  };
  return {
    async incrementCounter(pKey) {
      const response = await fetchImpl(
        `${baseUrl}/rest/v1/rpc/increment_counter`,
        {
          method: "POST",
          headers: baseHeaders,
          body: JSON.stringify({ p_key: pKey })
        }
      );
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(
          `Supabase increment_counter failed (${response.status}): ${detail}`
        );
      }
      const payload = await response.json();
      return parseIncrementCounterResponse(payload);
    },
    async insertReport(record) {
      const response = await fetchImpl(`${baseUrl}/rest/v1/reports`, {
        method: "POST",
        headers: {
          ...baseHeaders,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(record)
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(
          `Supabase insert report failed (${response.status}): ${detail}`
        );
      }
    },
    async getReportById(id) {
      const url = `${baseUrl}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=id,input,summary&limit=1`;
      const response = await fetchImpl(url, {
        method: "GET",
        headers: baseHeaders
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(
          `Supabase get report failed (${response.status}): ${detail}`
        );
      }
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return null;
      }
      const first = rows[0];
      return first;
    },
    async insertLead(record) {
      const response = await fetchImpl(`${baseUrl}/rest/v1/leads`, {
        method: "POST",
        headers: {
          ...baseHeaders,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(record)
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new Error(
          `Supabase insert lead failed (${response.status}): ${detail}`
        );
      }
    }
  };
}

// src/lib/intake-server.ts
var IntakeTimeoutError = class extends Error {
  constructor(timeoutMs) {
    super(`Timed out after ${timeoutMs}ms`);
    this.name = "IntakeTimeoutError";
  }
};
function createDefaultGeminiIntakeClient(apiKey) {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } }
  });
  return {
    async extractJson({
      model,
      input,
      systemInstruction,
      maxOutputTokens,
      signal
    }) {
      const interaction = await ai.interactions.create(
        {
          model,
          input,
          system_instruction: systemInstruction,
          generation_config: {
            max_output_tokens: maxOutputTokens,
            thinking_level: "minimal"
          },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: INTAKE_RESPONSE_JSON_SCHEMA
          },
          store: false
        },
        { signal }
      );
      return interaction.output_text ?? "";
    }
  };
}
function isConfiguredApiKey(apiKey) {
  if (!apiKey) {
    return false;
  }
  const trimmed = apiKey.trim();
  return trimmed.length > 0 && trimmed !== "MY_GEMINI_API_KEY";
}
async function runWithTimeout(promiseFactory, timeoutMs) {
  const controller = new AbortController();
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new IntakeTimeoutError(timeoutMs));
    }, timeoutMs);
  });
  try {
    return await Promise.race([promiseFactory(controller.signal), timeoutPromise]);
  } finally {
    if (timer !== void 0) {
      clearTimeout(timer);
    }
  }
}
async function executeIntake({
  body,
  clientIp,
  apiKey,
  limiter,
  store,
  storageEnv,
  clientFactory = createDefaultGeminiIntakeClient,
  timeoutMs = INTAKE_TIMEOUT_MS
}) {
  const parsedRequest = IntakeRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0];
    return {
      status: 400,
      body: {
        error: firstIssue?.message ?? "Please provide a workload description of 1,000 characters or fewer.",
        code: "invalid_input",
        fallbackToManual: true
      }
    };
  }
  if (!isConfiguredApiKey(apiKey)) {
    return {
      status: 503,
      body: {
        error: "AI intake is turned off because no server API key is configured. Use the manual form below.",
        code: "ai_unavailable",
        fallbackToManual: true
      }
    };
  }
  let resolvedLimiter = limiter;
  if (!resolvedLimiter) {
    let counterStore = store;
    if (!counterStore) {
      if (!isConfiguredSecret(storageEnv?.supabaseUrl) || !isConfiguredSecret(storageEnv?.supabaseServiceRoleKey)) {
        logServerError(
          "api/intake",
          "Supabase credentials are not configured for intake rate limiting."
        );
        return {
          status: 500,
          body: {
            error: "AI intake is temporarily unavailable. Please use the manual form below.",
            code: "storage_unconfigured",
            fallbackToManual: true
          }
        };
      }
      counterStore = createSupabaseStore(
        storageEnv.supabaseUrl,
        storageEnv.supabaseServiceRoleKey
      );
    }
    resolvedLimiter = createIntakeRateLimiter({ store: counterStore });
  }
  let limitDecision;
  try {
    limitDecision = await resolvedLimiter.checkAndConsume(clientIp);
  } catch (err) {
    logServerError("api/intake", err);
    return {
      status: 500,
      body: {
        error: "AI intake could not verify rate limits right now. Please use the manual form below.",
        code: "rate_limit_error",
        fallbackToManual: true
      }
    };
  }
  if (!limitDecision.allowed) {
    return {
      status: limitDecision.status,
      headers: limitDecision.retryAfterSeconds ? { "Retry-After": String(limitDecision.retryAfterSeconds) } : void 0,
      body: {
        error: limitDecision.message,
        code: limitDecision.code,
        fallbackToManual: true
      }
    };
  }
  const catalogModelIds = PRICING_CATALOG.map((model) => model.id);
  const promptInput = buildIntakePromptInput(
    parsedRequest.data.description,
    catalogModelIds
  );
  let rawOutput;
  try {
    const client = clientFactory(apiKey);
    rawOutput = await runWithTimeout(
      (signal) => client.extractJson({
        model: INTAKE_PROMPT_MODEL,
        input: promptInput,
        systemInstruction: INTAKE_SYSTEM_INSTRUCTION,
        maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
        signal
      }),
      timeoutMs
    );
  } catch (err) {
    logServerError("api/intake", err);
    if (err instanceof IntakeTimeoutError || err instanceof Error && err.name === "AbortError") {
      return {
        status: 504,
        body: {
          error: "AI intake timed out after 10 seconds. Please try again or use the manual form below.",
          code: "timeout",
          fallbackToManual: true
        }
      };
    }
    return {
      status: 502,
      body: {
        error: "AI intake could not reach the model service right now. Use the manual form below.",
        code: "upstream_error",
        fallbackToManual: true
      }
    };
  }
  const validatedOutput = parseIntakeModelOutput(rawOutput);
  if (!validatedOutput.ok) {
    return {
      status: 422,
      body: {
        error: validatedOutput.message,
        code: validatedOutput.errorCode,
        fallbackToManual: true
      }
    };
  }
  return {
    status: 200,
    body: {
      lines: validatedOutput.data.lines,
      modelUsed: INTAKE_PROMPT_MODEL
    }
  };
}

// src/lib/pricing.ts
var TaskType = /* @__PURE__ */ ((TaskType2) => {
  TaskType2["Classification"] = "classification";
  TaskType2["Summarization"] = "summarization";
  TaskType2["Extraction"] = "extraction";
  TaskType2["SupportChat"] = "support_chat";
  TaskType2["CodeGeneration"] = "code_generation";
  TaskType2["Reasoning"] = "reasoning";
  return TaskType2;
})(TaskType || {});
function getModelById(id) {
  return getCatalogModelById(id);
}

// src/lib/schema.ts
import { z as z4 } from "zod";
var WorkloadInputSchema = z4.object({
  workloadName: z4.string().trim().min(1, "Workload name is required.").max(80, "Workload name must be 80 characters or fewer."),
  taskType: z4.nativeEnum(TaskType),
  currentModelId: z4.string().refine((id) => Boolean(getModelById(id)), {
    message: "Please choose a valid model from the catalog."
  }),
  requestsPerDay: z4.number({ message: "Enter a valid number for requests per day." }).int("Requests per day must be a whole number.").min(1, "Requests per day must be at least 1.").max(1e8, "Requests per day cannot exceed 100,000,000."),
  avgInputTokens: z4.number({ message: "Enter a valid number for input tokens." }).int("Input tokens must be a whole number.").min(1, "Average input tokens must be at least 1.").max(2e6, "Average input tokens cannot exceed 2,000,000."),
  avgOutputTokens: z4.number({ message: "Enter a valid number of output tokens." }).int("Output tokens must be a whole number.").min(1, "Average output tokens must be at least 1.").max(2e5, "Average output tokens cannot exceed 200,000."),
  daysPerMonth: z4.number({ message: "Enter a valid number of active days." }).int("Active days per month must be a whole number.").min(1, "Active days per month must be at least 1.").max(31, "Active days per month cannot exceed 31.").default(30)
});
var WORKLOAD_PRESETS = [
  {
    id: "support-triage",
    label: "Support Triage",
    input: {
      workloadName: "Customer Ticket Triage & Drafting",
      taskType: "support_chat" /* SupportChat */,
      currentModelId: "gpt-6.2-sol",
      requestsPerDay: 25e3,
      avgInputTokens: 1800,
      avgOutputTokens: 320,
      daysPerMonth: 30
    }
  },
  {
    id: "invoice-extraction",
    label: "Doc Extraction",
    input: {
      workloadName: "Invoice & Receipt JSON Extraction",
      taskType: "extraction" /* Extraction */,
      currentModelId: "claude-sonnet-5.5",
      requestsPerDay: 8e3,
      avgInputTokens: 4200,
      avgOutputTokens: 450,
      daysPerMonth: 30
    }
  },
  {
    id: "code-review",
    label: "PR Code Review",
    input: {
      workloadName: "Pull Request Diff Reviewer",
      taskType: "code_generation" /* CodeGeneration */,
      currentModelId: "claude-opus-5.5",
      requestsPerDay: 1200,
      avgInputTokens: 14e3,
      avgOutputTokens: 1100,
      daysPerMonth: 22
    }
  }
];
var WorkloadLineDraftSchema = z4.object({
  id: z4.string().min(1),
  name: z4.string().max(200),
  currentModelId: z4.string().refine((id) => Boolean(getModelById(id))),
  requestsPerMonth: z4.string().max(32),
  avgInputTokens: z4.string().max(32),
  avgOutputTokens: z4.string().max(32),
  taskType: LeverTaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z4.number().finite().min(0).max(100),
  batchablePct: z4.number().finite().min(0).max(100)
});
var StoredWorkloadDraftSchema = z4.object({
  version: z4.literal(1),
  lines: z4.array(WorkloadLineDraftSchema).min(MIN_WORKLOAD_LINES).max(MAX_WORKLOAD_LINES)
});

// src/lib/levers/helpers.ts
var LEVER_TO_PRICING_TASK = {
  chat: "support_chat" /* SupportChat */,
  classification: "classification" /* Classification */,
  summarisation: "summarization" /* Summarization */,
  code: "code_generation" /* CodeGeneration */,
  rag: "extraction" /* Extraction */,
  agentic: "reasoning" /* Reasoning */
};

// src/lib/http-helpers.ts
function getStorageEnv() {
  return {
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    resendApiKey: process.env.RESEND_API_KEY,
    resendFromEmail: process.env.RESEND_FROM_EMAIL,
    appUrl: process.env.APP_URL,
    vercelUrl: process.env.VERCEL_URL
  };
}
function getGeminiApiKey() {
  return process.env.GEMINI_API_KEY;
}
function getHeaderValue(headers, name) {
  if (!headers) {
    return void 0;
  }
  const direct = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(direct)) {
    return direct[0];
  }
  return typeof direct === "string" ? direct : void 0;
}
function extractClientIp(req) {
  const forwardedFor = getHeaderValue(req.headers, "x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",").map((part) => part.trim()).find((part) => part.length > 0);
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = getHeaderValue(req.headers, "x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const expressIp = req.ip?.trim();
  if (expressIp) {
    return expressIp;
  }
  const socketIp = req.socket?.remoteAddress?.trim();
  if (socketIp) {
    return socketIp;
  }
  return "unknown";
}
function readJsonBody(req) {
  try {
    const raw = req.body;
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (!trimmed) {
        return { ok: true, body: void 0 };
      }
      return { ok: true, body: JSON.parse(trimmed) };
    }
    return { ok: true, body: raw };
  } catch {
    return { ok: false };
  }
}
function sendMethodNotAllowed(res, allowedMethod) {
  res.setHeader("Allow", allowedMethod);
  res.status(405).json({
    error: `Method not allowed. Use ${allowedMethod}.`,
    code: "method_not_allowed"
  });
}
function sendInvalidJson(res, extra) {
  res.status(400).json({
    error: "Invalid JSON request payload. Please try again.",
    code: "invalid_request_json",
    ...extra
  });
}
async function handleIntakeRequest(req, res) {
  if (req.method !== "POST") {
    sendMethodNotAllowed(res, "POST");
    return;
  }
  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    sendInvalidJson(res, { fallbackToManual: true });
    return;
  }
  try {
    const result = await executeIntake({
      body: parsedBody.body,
      clientIp: extractClientIp(req),
      apiKey: getGeminiApiKey(),
      storageEnv: getStorageEnv()
    });
    if (result.status !== 200 && result.headers) {
      for (const [headerName, headerValue] of Object.entries(result.headers)) {
        res.setHeader(headerName, headerValue);
      }
    }
    res.status(result.status).json(result.body);
  } catch (err) {
    logServerError("api/intake", err);
    res.status(500).json({
      error: "AI intake failed unexpectedly. Please use the manual form below.",
      code: "internal_error",
      fallbackToManual: true
    });
  }
}

// api-src/intake.ts
async function handler(req, res) {
  await handleIntakeRequest(req, res);
}
export {
  handler as default
};
