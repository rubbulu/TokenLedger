export type PricingProvider =
  | 'OpenAI'
  | 'Anthropic'
  | 'Google'
  | 'Mistral'
  | 'DeepSeek'
  | 'Groq';

export type CatalogTier = 'flagship' | 'mid' | 'smallest' | 'unclassified';

export interface LongContextPricing {
  thresholdInputTokens: number;
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number | null;
  cacheWriteExtended: { label: string; price: number } | null;
  batchInput: number | null;
  batchOutput: number | null;
}

export interface ModelPricingEntry {
  provider: PricingProvider;
  id: string;
  name: string;
  tier: CatalogTier;
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number | null;
  cacheWriteExtended?: { label: string; price: number } | null;
  cacheStoragePer1MPerHour?: number | null;
  batchInput: number | null;
  batchOutput: number | null;
  batchCacheRead?: number | null;
  longContext?: LongContextPricing | null;
  unverifiedNotes?: string[];
  notes?: string;
  sourceUrl: string;
  checkedOn: string;
}

export const PRICING_CHECKED_ON = '2026-12-12';
export const METERLINE_COMMITTED_CAPACITY_DISCOUNT = 0.20;

export const PRICING_CATALOG: readonly ModelPricingEntry[] = [
  // OpenAI
  {
    provider: 'OpenAI',
    id: 'gpt-6.2-astra',
    name: 'gpt-6.2-astra',
    tier: 'flagship',
    input: 8.00,
    output: 40.00,
    cacheRead: 0.40,
    cacheWrite: 10.00,
    cacheWriteExtended: { label: '12h', price: 20.00 },
    batchInput: 4.00,
    batchOutput: 20.00,
    batchCacheRead: 0.20,
    notes: 'Cache write $10.00 (30 min) or $20.00 (12 h).',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'OpenAI',
    id: 'gpt-6.3-astra',
    name: 'gpt-6.3-astra',
    tier: 'flagship',
    input: 8,
    output: 40,
    cacheRead: 0.40,
    cacheWrite: 10,
    cacheWriteExtended: { label: '12h', price: 20 },
    batchInput: null,
    batchOutput: null,
    batchCacheRead: null,
    longContext: {
      thresholdInputTokens: 272_000,
      input: 16,
      output: 60,
      cacheRead: 0.80,
      cacheWrite: 20,
      cacheWriteExtended: { label: '12h', price: 40 },
      batchInput: null,
      batchOutput: null,
    },
    unverifiedNotes: [
      'UNVERIFIED: batch pricing for gpt-6.3-astra.',
    ],
    notes: 'Replaced gpt-6.2-astra as OpenAI default Astra model. Standard rates apply up to 272,000 input tokens; above 272,000 input tokens, long-context rates ($16 input, $0.80 cache read, $60 output, $20 30m / $40 12h cache write) apply to the whole request.',
    sourceUrl: 'https://developers.openai.com/api/docs/models/gpt-6.3-astra',
    checkedOn: '2026-12-13',
  },
  {
    provider: 'OpenAI',
    id: 'gpt-6.2-sol',
    name: 'gpt-6.2-sol',
    tier: 'mid',
    input: 2.00,
    output: 10.00,
    cacheRead: 0.10,
    cacheWrite: 2.50,
    cacheWriteExtended: { label: '12h', price: 5.00 },
    batchInput: 1.00,
    batchOutput: 5.00,
    batchCacheRead: 0.05,
    notes: 'Cache write $2.50 (30 min) or $5.00 (12 h).',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'OpenAI',
    id: 'gpt-6-luna',
    name: 'gpt-6-luna',
    tier: 'smallest',
    input: 0.10,
    output: 0.50,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    cacheWriteExtended: null,
    batchInput: 0.05,
    batchOutput: 0.25,
    batchCacheRead: 0.005,
    notes: 'Cache write $0.125 (30 min).',
    sourceUrl: 'https://developers.openai.com/api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },

  // Anthropic
  {
    provider: 'Anthropic',
    id: 'claude-fable-5.2',
    name: 'Claude Fable 5.2',
    tier: 'unclassified',
    input: 8,
    output: 40,
    cacheRead: 0.20,
    cacheWrite: 10,
    cacheWriteExtended: { label: '1h', price: 16 },
    batchInput: 4,
    batchOutput: 20,
    notes: 'Cache write $10 (5m) or $16 (1h). Batch API = 50% off input and output; not available with fast mode.',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Anthropic',
    id: 'claude-opus-5.5',
    name: 'Claude Opus 5.5',
    tier: 'flagship',
    input: 4,
    output: 20,
    cacheRead: 0.20,
    cacheWrite: 5,
    cacheWriteExtended: { label: '1h', price: 8 },
    batchInput: 2,
    batchOutput: 10,
    notes: 'Cache write $5 (5m) or $8 (1h). Batch API = 50% off input and output; not available with fast mode.',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Anthropic',
    id: 'claude-sonnet-5.5',
    name: 'Claude Sonnet 5.5',
    tier: 'mid',
    input: 2,
    output: 10,
    cacheRead: 0.10,
    cacheWrite: 2.50,
    cacheWriteExtended: { label: '1h', price: 4 },
    batchInput: 1,
    batchOutput: 5,
    unverifiedNotes: [
      'UNVERIFIED conflict: Sonnet 5.5 model page shows cache read $0.20; main pricing table shows $0.10. Using $0.10.',
    ],
    notes: 'Cache write $2.50 (5m) or $4 (1h). Batch API = 50% off input and output; not available with fast mode.',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Anthropic',
    id: 'claude-haiku-5.5',
    name: 'Claude Haiku 5.5',
    tier: 'smallest',
    input: 0.10,
    output: 0.50,
    cacheRead: 0.01,
    cacheWrite: 0.125,
    cacheWriteExtended: { label: '1h', price: 0.20 },
    batchInput: 0.05,
    batchOutput: 0.25,
    longContext: {
      thresholdInputTokens: 100_000,
      input: 0.50,
      output: 2.50,
      cacheRead: 0.05,
      cacheWrite: 0.625,
      cacheWriteExtended: { label: '1h', price: 1 },
      batchInput: 0.25,
      batchOutput: 1.25,
    },
    notes: 'Listed rates apply to prompts up to 100k tokens; prompts over 100k tokens are billed at $0.50 input / $2.50 output. Batch API not available with fast mode.',
    sourceUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },

  // Google
  {
    provider: 'Google',
    id: 'gemini-4-carbon',
    name: 'gemini-4-carbon',
    tier: 'flagship',
    input: 4.00,
    output: 20.00,
    cacheRead: 0.20,
    cacheWrite: null,
    batchInput: 2.00,
    batchOutput: 10.00,
    batchCacheRead: 0.10,
    notes: 'Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.',
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Google',
    id: 'gemini-4-neon',
    name: 'gemini-4-neon',
    tier: 'mid',
    input: 3.00,
    output: 15.00,
    cacheRead: 0.15,
    cacheWrite: null,
    batchInput: 1.50,
    batchOutput: 7.50,
    batchCacheRead: 0.075,
    notes: 'Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.',
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Google',
    id: 'gemini-4-hydrogen',
    name: 'gemini-4-hydrogen',
    tier: 'unclassified',
    input: 1.50,
    output: 7.50,
    cacheRead: 0.075,
    cacheWrite: null,
    batchInput: 0.75,
    batchOutput: 3.75,
    batchCacheRead: 0.0375,
    notes: 'Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.',
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Google',
    id: 'gemini-3.5-flash-lite',
    name: 'gemini-3.5-flash-lite',
    tier: 'smallest',
    input: 0.30,
    output: 2.50,
    cacheRead: 0.03,
    cacheWrite: null,
    cacheStoragePer1MPerHour: 1.00,
    batchInput: 0.15,
    batchOutput: 1.25,
    notes: 'Cache storage costs $1.00 per 1M tokens per hour.',
    sourceUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },

  // Mistral
  {
    provider: 'Mistral',
    id: 'mistral-large-4',
    name: 'Mistral Large 4',
    tier: 'flagship',
    input: 0.70,
    output: 2.10,
    cacheRead: 0.07,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    unverifiedNotes: [
      'UNVERIFIED: batch pricing (page has a Batch tab; figures not captured).',
      'UNVERIFIED: Large 4 price ($0.70/$2.10) may have been a promo price; confirm on page.',
    ],
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Mistral',
    id: 'mistral-small-4',
    name: 'Mistral Small 4',
    tier: 'unclassified',
    input: 0.15,
    output: 0.60,
    cacheRead: null,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    unverifiedNotes: [
      'UNVERIFIED: batch pricing (page has a Batch tab; figures not captured).',
    ],
    notes: 'No cached-input price listed.',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Mistral',
    id: 'ministral-3-3b',
    name: 'Ministral 3 (3B)',
    tier: 'smallest',
    input: 0.10,
    output: 0.10,
    cacheRead: null,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    unverifiedNotes: [
      'UNVERIFIED: batch pricing (page has a Batch tab; figures not captured).',
    ],
    notes: 'No cached price listed.',
    sourceUrl: 'https://docs.mistral.ai/inference/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },

  // DeepSeek
  {
    provider: 'DeepSeek',
    id: 'deepseek-flash',
    name: 'deepseek-flash (V4.1-Flash)',
    tier: 'smallest',
    input: 0.30,
    output: 1.20,
    cacheRead: 0.006,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    notes: 'Peak price used as list price (peak hours: 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri). Off-peak is half of peak. No batch tier listed; DeepSeek has no mid tier.',
    sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'DeepSeek',
    id: 'deepseek-v4-pro',
    name: 'deepseek-v4-pro',
    tier: 'flagship',
    input: 1.32,
    output: 3.96,
    cacheRead: 0.044,
    cacheWrite: null,
    batchInput: null,
    batchOutput: null,
    notes: 'Peak price used as list price (peak hours: 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri). Off-peak is half of peak. No batch tier listed; DeepSeek has no mid tier.',
    sourceUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
    checkedOn: PRICING_CHECKED_ON,
  },

  // Open-weight, hosted on Groq
  {
    provider: 'Groq',
    id: 'openai/gpt-oss-120b',
    name: 'openai/gpt-oss-120b',
    tier: 'flagship',
    input: 0.15,
    output: 0.60,
    cacheRead: 0.075,
    cacheWrite: null,
    batchInput: 0.075,
    batchOutput: 0.30,
    unverifiedNotes: [
      'UNVERIFIED: whether Groq Batch API (50% off) and prompt caching (50% off) discounts stack.',
    ],
    notes: 'Hosted on Groq. Batch API and prompt caching are each 50% off list price per Groq docs.',
    sourceUrl: 'https://console.groq.com/docs/models',
    checkedOn: PRICING_CHECKED_ON,
  },
  {
    provider: 'Groq',
    id: 'openai/gpt-oss-20b',
    name: 'openai/gpt-oss-20b',
    tier: 'smallest',
    input: 0.075,
    output: 0.30,
    cacheRead: 0.0375,
    cacheWrite: null,
    batchInput: 0.0375,
    batchOutput: 0.15,
    unverifiedNotes: [
      'UNVERIFIED: whether Groq Batch API (50% off) and prompt caching (50% off) discounts stack.',
    ],
    notes: 'Hosted on Groq. Batch API and prompt caching are each 50% off list price per Groq docs.',
    sourceUrl: 'https://console.groq.com/docs/models',
    checkedOn: PRICING_CHECKED_ON,
  },
];

export function getCatalogModelById(id: string): ModelPricingEntry | undefined {
  return PRICING_CATALOG.find((model) => model.id === id);
}
