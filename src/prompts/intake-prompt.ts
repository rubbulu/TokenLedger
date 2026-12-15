/**
 * Plain-English workload intake prompt constants.
 * Kept in a standalone TypeScript module so it can be copied cleanly into PROMPTS.md
 * without editing markdown files from code changes.
 *
 * Model choice: `gemini-3.5-flash-lite` is the cheapest Gemini model in
 * PRICING_CATALOG ($0.30 / $2.50 per 1M tokens) compatible with GEMINI_API_KEY
 * and @google/genai.
 */

export const INTAKE_PROMPT_MODEL = 'gemini-3.5-flash-lite' as const;
export const INTAKE_MAX_OUTPUT_TOKENS = 800;
export const INTAKE_TIMEOUT_MS = 10_000;

export const INTAKE_SYSTEM_INSTRUCTION = `You extract structured LLM workload lines for TokenLedger from plain-English descriptions.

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

export function buildIntakePromptInput(
  description: string,
  catalogModelIds: readonly string[],
): string {
  return [
    `Allowed currentModelId values: ${catalogModelIds.join(', ')}`,
    '',
    'User workload description:',
    description,
  ].join('\n');
}
