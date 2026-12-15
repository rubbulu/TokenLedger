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
var REPORT_ID_LENGTH = 10;
var REPORT_ID_REGEX = /^[A-Za-z0-9]{10}$/;
var SAVE_REPORT_IP_MAX_PER_HOUR = 20;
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
function buildHourlyCounterKey(scope, clientIp, nowMs = Date.now()) {
  const ipPart = normalizeRateLimitIp(clientIp);
  const hourPart = formatUtcHourKey(nowMs);
  return `${scope}:${ipPart}:${hourPart}`;
}

// src/lib/intake-rate-limit.ts
var INTAKE_IP_WINDOW_MS = 60 * 60 * 1e3;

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

// src/lib/reports-server.ts
import { randomInt } from "node:crypto";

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
function resolveEffectiveRates(model, avgInputTokens) {
  if (model.longContext && avgInputTokens > model.longContext.thresholdInputTokens) {
    return {
      input: model.longContext.input,
      output: model.longContext.output,
      cacheRead: model.longContext.cacheRead,
      cacheWrite: model.longContext.cacheWrite,
      batchInput: model.longContext.batchInput,
      batchOutput: model.longContext.batchOutput,
      usesLongContextTier: true
    };
  }
  return {
    input: model.input,
    output: model.output,
    cacheRead: model.cacheRead,
    cacheWrite: model.cacheWrite,
    batchInput: model.batchInput,
    batchOutput: model.batchOutput,
    usesLongContextTier: false
  };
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

// src/lib/cost-engine.ts
function calculateModelCost(input, model) {
  const effectiveRates = resolveEffectiveRates(model, input.avgInputTokens);
  const monthlyRequests = input.requestsPerDay * input.daysPerMonth;
  const monthlyInputTokens = monthlyRequests * input.avgInputTokens;
  const monthlyOutputTokens = monthlyRequests * input.avgOutputTokens;
  const monthlyInputCostUsd = monthlyInputTokens / 1e6 * effectiveRates.input;
  const monthlyOutputCostUsd = monthlyOutputTokens / 1e6 * effectiveRates.output;
  const monthlyTotalCostUsd = monthlyInputCostUsd + monthlyOutputCostUsd;
  const dailyCostUsd = monthlyTotalCostUsd / input.daysPerMonth;
  const annualCostUsd = monthlyTotalCostUsd * 12;
  const costPer1kRequestsUsd = monthlyTotalCostUsd / monthlyRequests * 1e3;
  return {
    model,
    effectiveRates,
    monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    monthlyInputCostUsd,
    monthlyOutputCostUsd,
    monthlyTotalCostUsd,
    dailyCostUsd,
    annualCostUsd,
    costPer1kRequestsUsd
  };
}

// src/lib/levers/helpers.ts
var LEVER_TO_PRICING_TASK = {
  chat: "support_chat" /* SupportChat */,
  classification: "classification" /* Classification */,
  summarisation: "summarization" /* Summarization */,
  code: "code_generation" /* CodeGeneration */,
  rag: "extraction" /* Extraction */,
  agentic: "reasoning" /* Reasoning */
};
function requireCatalogModel(modelId) {
  const model = PRICING_CATALOG.find((entry) => entry.id === modelId);
  if (!model) {
    throw new Error(`Unknown model ID in workload line: ${modelId}`);
  }
  return model;
}
function calculateLineModelCost(line, model, requestsOverride) {
  const requestsPerMonth = requestsOverride ?? line.requestsPerMonth;
  return calculateModelCost(
    {
      workloadName: `${line.taskType} (${model.id})`,
      taskType: LEVER_TO_PRICING_TASK[line.taskType],
      currentModelId: model.id,
      requestsPerDay: requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      daysPerMonth: 1
    },
    model
  );
}

// src/lib/levers/batch.ts
function evaluateBatchLever(line, routingResult, cachingResult) {
  const costBeforeUsd = cachingResult.costAfterUsd;
  if (line.batchableShare <= 0) {
    return {
      lever: "batch",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      batchableShareApplied: 0,
      reason: "Skipped because batchableShare is 0."
    };
  }
  const clampedBatchShare = Math.min(1, Math.max(0, line.batchableShare));
  const clampedPrefixShare = Math.min(1, Math.max(0, line.repeatedPrefixShare));
  let totalSavingUsd = 0;
  const appliedModels = [];
  const skipReasons = [];
  for (const allocation of routingResult.allocations) {
    if (allocation.requestsPerMonth <= 0) {
      continue;
    }
    const model = requireCatalogModel(allocation.modelId);
    const effectiveRates = resolveEffectiveRates(model, line.avgInputTokens);
    if (effectiveRates.batchInput === null || effectiveRates.batchOutput === null) {
      skipReasons.push(
        `${model.name} has no verified batch price listed in the catalog.`
      );
      continue;
    }
    const isCachedModel = cachingResult.cachedModelIds.includes(model.id);
    const batchCacheRead = model.batchCacheRead ?? null;
    if (isCachedModel && batchCacheRead === null) {
      skipReasons.push(
        `Batch skipped on ${model.name} because it cannot stack with prompt caching without a catalog batch cached-input price.`
      );
      continue;
    }
    const batchableRequests = allocation.requestsPerMonth * clampedBatchShare;
    const batchableInputM = batchableRequests * line.avgInputTokens / 1e6;
    const batchableOutputM = batchableRequests * line.avgOutputTokens / 1e6;
    let remainingBatchableCostUsd;
    let batchedCostUsd;
    if (isCachedModel && batchCacheRead !== null && effectiveRates.cacheRead !== null) {
      const uncachedInputM = batchableInputM * (1 - clampedPrefixShare);
      const cachedInputM = batchableInputM * clampedPrefixShare;
      remainingBatchableCostUsd = uncachedInputM * effectiveRates.input + cachedInputM * effectiveRates.cacheRead + batchableOutputM * effectiveRates.output;
      batchedCostUsd = uncachedInputM * effectiveRates.batchInput + cachedInputM * batchCacheRead + batchableOutputM * effectiveRates.batchOutput;
    } else {
      remainingBatchableCostUsd = batchableInputM * effectiveRates.input + batchableOutputM * effectiveRates.output;
      batchedCostUsd = batchableInputM * effectiveRates.batchInput + batchableOutputM * effectiveRates.batchOutput;
    }
    const allocationSavingUsd = remainingBatchableCostUsd - batchedCostUsd;
    if (allocationSavingUsd <= 0) {
      skipReasons.push(
        `Batch pricing on ${model.name} does not reduce remaining cost.`
      );
      continue;
    }
    totalSavingUsd += allocationSavingUsd;
    appliedModels.push(model.id);
  }
  if (appliedModels.length === 0 || totalSavingUsd <= 0) {
    return {
      lever: "batch",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      batchableShareApplied: 0,
      reason: skipReasons.length > 0 ? skipReasons.join(" ") : "Batch pricing yields no savings for the remaining traffic."
    };
  }
  const cappedSavingUsd = Math.min(costBeforeUsd, totalSavingUsd);
  const costAfterUsd = Math.max(0, costBeforeUsd - cappedSavingUsd);
  return {
    lever: "batch",
    applied: true,
    savingUsd: costBeforeUsd - costAfterUsd,
    costBeforeUsd,
    costAfterUsd,
    batchableShareApplied: clampedBatchShare,
    reason: `Applies batch pricing to ${(clampedBatchShare * 100).toFixed(0)}% deferrable traffic on ${appliedModels.join(", ")}${skipReasons.length > 0 ? ` (${skipReasons.join(" ")})` : ""}.`
  };
}

// src/lib/levers/caching.ts
var CACHE_WRITES_PER_PREFIX_PER_MONTH = 720;
function evaluateCachingLever(line, routingResult) {
  const costBeforeUsd = routingResult.costAfterUsd;
  if (line.repeatedPrefixShare <= 0) {
    return {
      lever: "caching",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      cacheWriteCostUsd: 0,
      cacheReadSavingUsd: 0,
      cachedModelIds: [],
      reason: "Skipped because repeatedPrefixShare is 0."
    };
  }
  const clampedPrefixShare = Math.min(1, Math.max(0, line.repeatedPrefixShare));
  const prefixTokensPerRequest = line.avgInputTokens * clampedPrefixShare;
  let totalReadSavingUsd = 0;
  let totalWriteCostUsd = 0;
  const cachedModelIds = [];
  const skipReasons = [];
  for (const allocation of routingResult.allocations) {
    if (allocation.requestsPerMonth <= 0) {
      continue;
    }
    const model = requireCatalogModel(allocation.modelId);
    const effectiveRates = resolveEffectiveRates(model, line.avgInputTokens);
    if (model.provider === "Groq") {
      skipReasons.push(
        `${model.name} prompt caching discount interaction is UNVERIFIED on Groq.`
      );
      continue;
    }
    if (effectiveRates.cacheRead === null) {
      skipReasons.push(`${model.name} has no cacheRead price listed in the catalog.`);
      continue;
    }
    const cachedTokensMonth = allocation.requestsPerMonth * prefixTokensPerRequest;
    const readSavingUsd = cachedTokensMonth / 1e6 * (effectiveRates.input - effectiveRates.cacheRead);
    const writeCostUsd = effectiveRates.cacheWrite !== null ? prefixTokensPerRequest / 1e6 * CACHE_WRITES_PER_PREFIX_PER_MONTH * effectiveRates.cacheWrite : 0;
    const netAllocationSavingUsd = readSavingUsd - writeCostUsd;
    if (netAllocationSavingUsd <= 0) {
      skipReasons.push(
        `${model.name} cache write cost ($${writeCostUsd.toFixed(2)}/mo) exceeds cache read savings ($${readSavingUsd.toFixed(2)}/mo).`
      );
      continue;
    }
    totalReadSavingUsd += readSavingUsd;
    totalWriteCostUsd += writeCostUsd;
    cachedModelIds.push(model.id);
  }
  const netSavingUsd = totalReadSavingUsd - totalWriteCostUsd;
  if (cachedModelIds.length === 0 || netSavingUsd <= 0) {
    return {
      lever: "caching",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      cacheWriteCostUsd: 0,
      cacheReadSavingUsd: 0,
      cachedModelIds: [],
      reason: skipReasons.length > 0 ? skipReasons.join(" ") : "Prompt caching yields no net savings for the remaining model(s)."
    };
  }
  const costAfterUsd = Math.max(0, costBeforeUsd - netSavingUsd);
  const actualSavingUsd = costBeforeUsd - costAfterUsd;
  return {
    lever: "caching",
    applied: true,
    savingUsd: actualSavingUsd,
    costBeforeUsd,
    costAfterUsd,
    cacheWriteCostUsd: totalWriteCostUsd,
    cacheReadSavingUsd: totalReadSavingUsd,
    cachedModelIds,
    reason: `Applies prompt caching on ${(clampedPrefixShare * 100).toFixed(0)}% repeated prefix across ${cachedModelIds.join(", ")}${skipReasons.length > 0 ? ` (${skipReasons.join(" ")})` : ""}.`
  };
}

// src/data/benchmarks.ts
var SOURCE_URL = "https://artificialanalysis.ai/leaderboards/models";
var CHECKED_ON = "2026-12-13";
var BENCHMARK_NAME = "Artificial Analysis Intelligence Index v5.0.2";
var BENCHMARKS = {
  // OpenAI
  "gpt-6.3-astra": {
    score: 64,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "gpt-6.2-astra": {
    score: 62,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "gpt-6.2-sol": {
    score: 57,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "gpt-6-luna": {
    score: 28,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  // Anthropic
  "claude-fable-5.2": {
    score: 65,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "claude-opus-5.5": {
    score: 59,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "claude-sonnet-5.5": {
    score: 55,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "claude-haiku-5.5": {
    score: 37,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  // Google
  "gemini-4-carbon": {
    score: 60,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "high",
    judgment: false
  },
  "gemini-4-neon": {
    score: 62,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "xhigh",
    judgment: false
  },
  "gemini-4-hydrogen": {
    score: 54,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "xhigh",
    judgment: false
  },
  "gemini-3.5-flash-lite": {
    score: 12,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: null,
    judgment: false
  },
  // Mistral
  "mistral-large-4": {
    score: 26,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "high",
    judgment: false
  },
  "mistral-small-4": {
    score: 4,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "Reasoning variant",
    judgment: false
  },
  "ministral-3-3b": {
    score: null,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "not benchmarked",
    judgment: true,
    note: "not benchmarked"
  },
  // DeepSeek
  "deepseek-flash": {
    score: 32,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "max",
    judgment: false
  },
  "deepseek-v4-pro": {
    score: 23,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "snapshot 0813",
    judgment: true,
    note: "API alias may point to a newer snapshot"
  },
  // Groq
  "openai/gpt-oss-120b": {
    score: 4,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "High",
    judgment: false
  },
  "openai/gpt-oss-20b": {
    score: null,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: "not benchmarked",
    judgment: true,
    note: "not benchmarked"
  }
};

// src/lib/levers/tiers.ts
var BENCHMARK_TIER_THRESHOLDS = {
  frontier: 59,
  strong: 45,
  light: 20
};
var CLASSIFICATION_ALLOWS_BASIC = true;
function scoreToTier(score) {
  if (score === null) {
    return { tier: "basic", judgment: true };
  }
  if (score >= BENCHMARK_TIER_THRESHOLDS.frontier) {
    return { tier: "frontier", judgment: false };
  }
  if (score >= BENCHMARK_TIER_THRESHOLDS.strong) {
    return { tier: "strong", judgment: false };
  }
  if (score >= BENCHMARK_TIER_THRESHOLDS.light) {
    return { tier: "light", judgment: false };
  }
  return { tier: "basic", judgment: false };
}
function tierFor(modelId, _taskType) {
  const benchmark = BENCHMARKS[modelId];
  if (!benchmark) {
    throw new Error(`Missing benchmark entry for model ID: ${modelId}`);
  }
  const derived = scoreToTier(benchmark.score);
  return {
    tier: derived.tier,
    score: benchmark.score,
    sourceUrl: benchmark.sourceUrl,
    checkedOn: benchmark.checkedOn,
    benchmarkName: benchmark.benchmarkName,
    setting: benchmark.setting,
    sourced: benchmark.score !== null,
    judgment: benchmark.judgment || derived.judgment,
    note: benchmark.note
  };
}
function getAllowedTiers(qualityRequirement, taskType) {
  if (qualityRequirement === "frontier") {
    return ["frontier"];
  }
  if (qualityRequirement === "good_enough") {
    return ["frontier", "strong"];
  }
  if (taskType === "classification" && CLASSIFICATION_ALLOWS_BASIC) {
    return ["frontier", "strong", "light", "basic"];
  }
  return ["frontier", "strong", "light"];
}

// src/lib/levers/downgrade.ts
function buildTradeOffSentence(currentModel, currentTier, candidateModel, candidateTier, monthlySavingUsd) {
  const savingLabel = `$${monthlySavingUsd.toFixed(2)}/mo`;
  const providerClause = candidateModel.provider !== currentModel.provider ? `across providers (${currentModel.provider} to ${candidateModel.provider})` : `within ${candidateModel.provider}`;
  if (candidateTier === currentTier) {
    return `Moves ${providerClause} within the ${candidateTier} tier to save ${savingLabel}, requiring prompt and latency re-validation.`;
  }
  return `Steps down from ${currentTier} to ${candidateTier} tier ${providerClause} to save ${savingLabel}, trading headroom on complex edge cases for lower token rates.`;
}
function evaluateDowngradeLever(line) {
  const currentModel = requireCatalogModel(line.currentModelId);
  const currentPlacement = tierFor(currentModel.id, line.taskType);
  const currentCostUsd = calculateLineModelCost(line, currentModel).monthlyTotalCostUsd;
  const allowedTiers = getAllowedTiers(line.qualityRequirement, line.taskType);
  const cheaperOptions = [];
  for (const candidate of PRICING_CATALOG) {
    if (candidate.id === currentModel.id) {
      continue;
    }
    const placement = tierFor(candidate.id, line.taskType);
    if (!allowedTiers.includes(placement.tier)) {
      continue;
    }
    const candidateCostUsd = calculateLineModelCost(line, candidate).monthlyTotalCostUsd;
    if (candidateCostUsd >= currentCostUsd) {
      continue;
    }
    const monthlySavingUsd = currentCostUsd - candidateCostUsd;
    cheaperOptions.push({
      modelId: candidate.id,
      modelName: candidate.name,
      provider: candidate.provider,
      tier: placement.tier,
      monthlyCostUsd: candidateCostUsd,
      monthlySavingUsd,
      tradeOff: buildTradeOffSentence(
        currentModel,
        currentPlacement.tier,
        candidate,
        placement.tier,
        monthlySavingUsd
      ),
      tierSourced: placement.sourced,
      tierSourceUrl: placement.sourceUrl
    });
  }
  cheaperOptions.sort((a, b) => {
    if (a.monthlyCostUsd !== b.monthlyCostUsd) {
      return a.monthlyCostUsd - b.monthlyCostUsd;
    }
    return a.modelId.localeCompare(b.modelId);
  });
  const topOptions = cheaperOptions.slice(0, 3);
  if (topOptions.length === 0) {
    return {
      lever: "downgrade",
      applied: false,
      savingUsd: 0,
      costBeforeUsd: currentCostUsd,
      costAfterUsd: currentCostUsd,
      selectedModelId: currentModel.id,
      recommendation: "keep current model",
      options: [],
      reason: `No model meeting the "${line.qualityRequirement}" quality requirement is cheaper than ${currentModel.name}.`
    };
  }
  const bestOption = topOptions[0];
  return {
    lever: "downgrade",
    applied: true,
    savingUsd: bestOption.monthlySavingUsd,
    costBeforeUsd: currentCostUsd,
    costAfterUsd: bestOption.monthlyCostUsd,
    selectedModelId: bestOption.modelId,
    recommendation: `switch to ${bestOption.modelId}`,
    options: topOptions,
    reason: `Switches workload to ${bestOption.modelName} (${bestOption.tier} tier), the lowest-cost model meeting "${line.qualityRequirement}" quality.`
  };
}

// src/lib/levers/meterline.ts
var METERLINE_DISCOUNT = 0.2;
function evaluateMeterlineLever(costBeforeUsd) {
  if (costBeforeUsd <= 0) {
    return {
      lever: "meterline",
      applied: false,
      savingUsd: 0,
      costBeforeUsd: 0,
      costAfterUsd: 0,
      discountRate: METERLINE_DISCOUNT,
      reason: "Remaining monthly cost is $0.00; Meterline discount does not apply."
    };
  }
  const savingUsd = costBeforeUsd * METERLINE_DISCOUNT;
  if (savingUsd <= 0) {
    return {
      lever: "meterline",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      discountRate: METERLINE_DISCOUNT,
      reason: "Meterline discount yields no cost reduction."
    };
  }
  const costAfterUsd = Math.max(0, costBeforeUsd - savingUsd);
  return {
    lever: "meterline",
    applied: true,
    savingUsd: costBeforeUsd - costAfterUsd,
    costBeforeUsd,
    costAfterUsd,
    discountRate: METERLINE_DISCOUNT,
    reason: `Applies Meterline committed capacity flat ${(METERLINE_DISCOUNT * 100).toFixed(0)}% discount to remaining list cost.`
  };
}

// src/lib/levers/routing.ts
var ROUTING_SPLIT = {
  classification: 0.8,
  summarisation: 0.6,
  chat: 0.5,
  rag: 0.5,
  code: 0.2,
  agentic: 0.1
};
function findSmallestProviderModel(line, currentModel) {
  const sameProviderSmallest = PRICING_CATALOG.filter(
    (model) => model.provider === currentModel.provider && model.tier === "smallest"
  );
  if (sameProviderSmallest.length === 0) {
    return void 0;
  }
  return sameProviderSmallest.sort(
    (a, b) => calculateLineModelCost(line, a).monthlyTotalCostUsd - calculateLineModelCost(line, b).monthlyTotalCostUsd
  )[0];
}
function evaluateRoutingLever(line, downgradeResult) {
  const costBeforeUsd = downgradeResult.costAfterUsd;
  if (downgradeResult.applied) {
    return {
      lever: "routing",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: downgradeResult.selectedModelId,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd
        }
      ],
      reason: "Skipped because the workload line was already moved by the downgrade lever."
    };
  }
  const currentModel = requireCatalogModel(line.currentModelId);
  const smallestModel = findSmallestProviderModel(line, currentModel);
  if (!smallestModel || smallestModel.id === currentModel.id) {
    return {
      lever: "routing",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: currentModel.id,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd
        }
      ],
      reason: `${currentModel.name} is already the smallest model for ${currentModel.provider}.`
    };
  }
  const easyShare = ROUTING_SPLIT[line.taskType];
  if (easyShare <= 0) {
    return {
      lever: "routing",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: currentModel.id,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd
        }
      ],
      reason: `No routing split configured for task type "${line.taskType}".`
    };
  }
  const easyRequests = line.requestsPerMonth * easyShare;
  const primaryRequests = line.requestsPerMonth - easyRequests;
  const primaryShare = 1 - easyShare;
  const primaryCostUsd = calculateLineModelCost(
    line,
    currentModel,
    primaryRequests
  ).monthlyTotalCostUsd;
  const easyCostUsd = calculateLineModelCost(
    line,
    smallestModel,
    easyRequests
  ).monthlyTotalCostUsd;
  const costAfterUsd = primaryCostUsd + easyCostUsd;
  const savingUsd = costBeforeUsd - costAfterUsd;
  if (savingUsd <= 0) {
    return {
      lever: "routing",
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: currentModel.id,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd
        }
      ],
      reason: `Routing to ${smallestModel.name} would not reduce cost for this workload.`
    };
  }
  return {
    lever: "routing",
    applied: true,
    savingUsd,
    costBeforeUsd,
    costAfterUsd,
    splitUsed: easyShare,
    allocations: [
      {
        modelId: currentModel.id,
        requestsPerMonth: primaryRequests,
        share: primaryShare,
        monthlyCostUsd: primaryCostUsd
      },
      {
        modelId: smallestModel.id,
        requestsPerMonth: easyRequests,
        share: easyShare,
        monthlyCostUsd: easyCostUsd
      }
    ],
    reason: `Routes ${(easyShare * 100).toFixed(0)}% of "${line.taskType}" requests to ${smallestModel.name} (${smallestModel.provider}) while keeping ${(primaryShare * 100).toFixed(0)}% on ${currentModel.name}.`
  };
}

// src/lib/levers/index.ts
var ALREADY_EFFICIENT_THRESHOLD_USD = 50;
function optimizeWorkloadLine(line) {
  if (line.requestsPerMonth < 0 || !Number.isFinite(line.requestsPerMonth)) {
    throw new Error("requestsPerMonth must be a finite non-negative number.");
  }
  if (line.avgInputTokens < 0 || line.avgOutputTokens < 0) {
    throw new Error("Token counts must be non-negative.");
  }
  const downgrade = evaluateDowngradeLever(line);
  const routing = evaluateRoutingLever(line, downgrade);
  const caching = evaluateCachingLever(line, routing);
  const batch = evaluateBatchLever(line, routing, caching);
  const meterline = evaluateMeterlineLever(batch.costAfterUsd);
  const currentMonthlyCostUsd = downgrade.costBeforeUsd;
  const leverBreakdown = [
    {
      lever: "downgrade",
      applied: downgrade.applied,
      savingUsd: downgrade.savingUsd,
      costBeforeUsd: downgrade.costBeforeUsd,
      costAfterUsd: downgrade.costAfterUsd,
      reason: downgrade.reason
    },
    {
      lever: "routing",
      applied: routing.applied,
      savingUsd: routing.savingUsd,
      costBeforeUsd: routing.costBeforeUsd,
      costAfterUsd: routing.costAfterUsd,
      reason: routing.reason
    },
    {
      lever: "caching",
      applied: caching.applied,
      savingUsd: caching.savingUsd,
      costBeforeUsd: caching.costBeforeUsd,
      costAfterUsd: caching.costAfterUsd,
      reason: caching.reason
    },
    {
      lever: "batch",
      applied: batch.applied,
      savingUsd: batch.savingUsd,
      costBeforeUsd: batch.costBeforeUsd,
      costAfterUsd: batch.costAfterUsd,
      reason: batch.reason
    },
    {
      lever: "meterline",
      applied: meterline.applied,
      savingUsd: meterline.savingUsd,
      costBeforeUsd: meterline.costBeforeUsd,
      costAfterUsd: meterline.costAfterUsd,
      reason: meterline.reason
    }
  ];
  const sumOfLeverSavings = leverBreakdown.reduce(
    (sum, item) => sum + item.savingUsd,
    0
  );
  const totalMonthlySavingUsd = Math.min(currentMonthlyCostUsd, sumOfLeverSavings);
  const optimisedMonthlyCostUsd = Math.max(
    0,
    currentMonthlyCostUsd - totalMonthlySavingUsd
  );
  const totalAnnualSavingUsd = totalMonthlySavingUsd * 12;
  const alreadyEfficient = totalMonthlySavingUsd < ALREADY_EFFICIENT_THRESHOLD_USD;
  return {
    input: line,
    currentMonthlyCostUsd,
    optimisedMonthlyCostUsd,
    totalMonthlySavingUsd,
    totalAnnualSavingUsd,
    alreadyEfficient,
    downgrade,
    routing,
    caching,
    batch,
    meterline,
    leverBreakdown
  };
}

// src/lib/workload-storage.ts
function toLeverEngineLineInput(line) {
  return {
    currentModelId: line.currentModelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixShare: line.repeatedPrefixPct / 100,
    batchableShare: line.batchablePct / 100
  };
}

// src/lib/workload-savings.ts
function calculateWorkloadSavings(rawInput) {
  const input = MultiLineWorkloadSchema.parse(rawInput);
  const lineResults = input.lines.map((line) => {
    const engineInput = toLeverEngineLineInput(line);
    const result = optimizeWorkloadLine(engineInput);
    return {
      lineId: line.id,
      lineName: line.name,
      result
    };
  });
  let currentMonthlyCostUsd = 0;
  let optimisedMonthlyCostUsd = 0;
  let totalMonthlySavingUsd = 0;
  let totalAnnualSavingUsd = 0;
  let downgradeSavingUsd = 0;
  let routingSavingUsd = 0;
  let cachingSavingUsd = 0;
  let batchSavingUsd = 0;
  let meterlineSavingUsd = 0;
  let alreadyEfficientLineCount = 0;
  for (const { result } of lineResults) {
    currentMonthlyCostUsd += result.currentMonthlyCostUsd;
    optimisedMonthlyCostUsd += result.optimisedMonthlyCostUsd;
    totalMonthlySavingUsd += result.totalMonthlySavingUsd;
    totalAnnualSavingUsd += result.totalAnnualSavingUsd;
    downgradeSavingUsd += result.downgrade.savingUsd;
    routingSavingUsd += result.routing.savingUsd;
    cachingSavingUsd += result.caching.savingUsd;
    batchSavingUsd += result.batch.savingUsd;
    meterlineSavingUsd += result.meterline.savingUsd;
    if (result.alreadyEfficient) {
      alreadyEfficientLineCount += 1;
    }
  }
  return {
    input: {
      lines: input.lines.map((line) => ({ ...line }))
    },
    lineResults,
    totals: {
      lineCount: lineResults.length,
      currentMonthlyCostUsd,
      optimisedMonthlyCostUsd,
      totalMonthlySavingUsd,
      totalAnnualSavingUsd,
      downgradeSavingUsd,
      routingSavingUsd,
      cachingSavingUsd,
      batchSavingUsd,
      meterlineSavingUsd,
      alreadyEfficientLineCount
    }
  };
}

// src/lib/reports-server.ts
var REPORT_ID_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
function generateReportId(length = REPORT_ID_LENGTH) {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += REPORT_ID_ALPHABET[randomInt(0, REPORT_ID_ALPHABET.length)];
  }
  return out;
}
async function checkHourlyCounterLimit(params) {
  const key = buildHourlyCounterKey(params.scope, params.clientIp, params.nowMs);
  const count = await params.store.incrementCounter(key);
  if (count > params.maxPerHour) {
    return {
      allowed: false,
      count,
      limit: params.maxPerHour,
      message: params.scope === "lead" ? `Too many submissions from your connection (limit ${params.maxPerHour} per hour). Please wait a little while before trying again.` : `Too many saved reports from your connection (limit ${params.maxPerHour} per hour). Please wait a little while before trying again.`
    };
  }
  return {
    allowed: true,
    count,
    limit: params.maxPerHour
  };
}
async function executeSaveReport(params) {
  const parsed = SaveReportRequestSchema.safeParse(params.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      status: 400,
      body: {
        error: firstIssue?.message ?? "Invalid workload input.",
        code: "invalid_workload"
      }
    };
  }
  let store = params.store;
  if (!store) {
    if (!isConfiguredSecret(params.env.supabaseUrl) || !isConfiguredSecret(params.env.supabaseServiceRoleKey)) {
      return {
        status: 503,
        body: {
          error: "Saving reports is unavailable because Supabase credentials are not configured on the server.",
          code: "storage_unconfigured"
        }
      };
    }
    store = createSupabaseStore(
      params.env.supabaseUrl,
      params.env.supabaseServiceRoleKey
    );
  }
  try {
    const limitResult = await checkHourlyCounterLimit({
      store,
      scope: "save_report",
      clientIp: params.clientIp,
      maxPerHour: SAVE_REPORT_IP_MAX_PER_HOUR,
      nowMs: params.nowMs
    });
    if (!limitResult.allowed) {
      return {
        status: 429,
        body: {
          error: limitResult.message ?? "Too many saved reports this hour. Please try again later.",
          code: "rate_limit_save_report"
        }
      };
    }
    const compute = params.computeSummary ?? calculateWorkloadSavings;
    const recomputedReport = compute(parsed.data.input);
    const id = (params.idGenerator ?? generateReportId)();
    await store.insertReport({
      id,
      input: recomputedReport.input,
      summary: {
        totals: recomputedReport.totals,
        lineResults: recomputedReport.lineResults
      }
    });
    return {
      status: 201,
      body: {
        id,
        reportPath: `/r/${id}`
      }
    };
  } catch (err) {
    logServerError("api/save-report", err);
    return {
      status: 500,
      body: {
        error: "Could not save your report right now. Please try again shortly.",
        code: "storage_error"
      }
    };
  }
}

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
async function handleSaveReportRequest(req, res) {
  if (req.method !== "POST") {
    sendMethodNotAllowed(res, "POST");
    return;
  }
  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    sendInvalidJson(res);
    return;
  }
  try {
    const result = await executeSaveReport({
      body: parsedBody.body,
      clientIp: extractClientIp(req),
      env: getStorageEnv()
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    logServerError("api/save-report", err);
    res.status(500).json({
      error: "Could not save your report right now. Please try again shortly.",
      code: "internal_error"
    });
  }
}

// api-src/save-report.ts
async function handler(req, res) {
  await handleSaveReportRequest(req, res);
}
export {
  handler as default
};
