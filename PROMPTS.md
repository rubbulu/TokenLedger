# Prompts

TokenLedger **never** uses an LLM for pricing lookup, cost calculation, lever selection, or per-line reason sentences. Every calculation and explanation after intake is 100% deterministic TypeScript (`src/lib/levers/`, `src/lib/workload-savings.ts`, `src/lib/line-breakdown.ts`).

Only one LLM prompt exists in the codebase: plain-English workload intake (`POST /api/intake`), defined in `src/prompts/intake-prompt.ts` and validated by `src/lib/intake-schema.ts`.

---

## Model & Runtime Configuration

From `src/prompts/intake-prompt.ts` and `src/lib/intake-server.ts`:

- **Model**: `'gemini-3.5-flash-lite'` (`INTAKE_PROMPT_MODEL`)
- **SDK call**: `@google/genai` `ai.interactions.create(...)` with `store: false`, `generation_config.thinking_level: 'minimal'`
- **Max output tokens**: `800` (`INTAKE_MAX_OUTPUT_TOKENS`)
- **Server timeout**: `10_000` ms (`INTAKE_TIMEOUT_MS`)
- **Structured output**: `response_format: { type: 'text', mime_type: 'application/json', schema: INTAKE_RESPONSE_JSON_SCHEMA }`

---

## Verbatim Intake Prompt (`src/prompts/intake-prompt.ts`)

### System Instruction (`INTAKE_SYSTEM_INSTRUCTION`)

```text
You extract structured LLM workload lines for TokenLedger from plain-English descriptions.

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
9. batchablePct (integer 0-100): share of requests that can wait up to 24 hours (e.g., nightly jobs, offline backfills = 100; real-time user chat = 0).
```

### User Input Template (`buildIntakePromptInput`)

```text
Allowed currentModelId values: <PRICING_CATALOG IDs joined with ", ">

User workload description:
<user description (trimmed, <= 1,000 chars)>
```

---

## Output Schema (`src/lib/intake-schema.ts`)

Both the Gemini JSON schema (`INTAKE_RESPONSE_JSON_SCHEMA`) and server/client Zod validation (`IntakePayloadSchema`) enforce `{ "lines": [...] }` with **1 to 10** line objects (`MIN_WORKLOAD_LINES = 1`, `MAX_WORKLOAD_LINES = 10`). Every field in `IntakeWorkloadLineSchema` wraps the corresponding `WorkloadLineSchema` field in `{ value, inferred: boolean }`:

| Field | `value` Constraint | `inferred` |
| :--- | :--- | :--- |
| `name` | trimmed string, `1..80` chars | `boolean` |
| `currentModelId` | string matching an exact `id` in `PRICING_CATALOG` (19 models) | `boolean` |
| `requestsPerMonth` | integer, `1..10_000_000_000` | `boolean` |
| `avgInputTokens` | integer, `1..2_000_000` | `boolean` |
| `avgOutputTokens` | integer, `1..200_000` | `boolean` |
| `taskType` | enum `'chat' \| 'classification' \| 'summarisation' \| 'code' \| 'rag' \| 'agentic'` | `boolean` |
| `qualityRequirement` | enum `'frontier' \| 'good_enough' \| 'cheapest'` | `boolean` |
| `repeatedPrefixPct` | integer, `0..100` | `boolean` |
| `batchablePct` | integer, `0..100` | `boolean` |

Client validation (`WorkloadIntake.tsx`) and server validation (`parseIntakeModelOutput` in `src/lib/intake-schema.ts`) both run `IntakePayloadSchema.safeParse(...)` before populating the form.

---

## Why It Is Written This Way

- **Cheapest catalog Gemini model**: `gemini-3.5-flash-lite` keeps per-intake LLM cost minimal while supporting Gemini Interactions structured JSON output (`response_format`).
- **Per-field `inferred` provenance**: Rather than silently inventing token counts or monthly volumes, the prompt instructs the model to mark estimates, daily-to-monthly (`* 30`) conversions, and informal model mappings as `inferred: true`. The UI highlights those fields in `WorkloadForm` so users inspect and edit them before clicking **Calculate savings**.
- **Runtime catalog allowlist**: `buildIntakePromptInput` injects `PRICING_CATALOG.map((m) => m.id)` dynamically (alongside the JSON schema enum), preventing the prompt from drifting when catalog entries change and giving informal-name examples (`gpt-6.3-astra`, `claude-opus-5.5`, etc.) for common aliases.
- **Strict Zod gate with manual fallback**: `parseIntakeModelOutput` rejects any unknown model ID, float, negative/zero count, or missing field, returning `fallbackToManual: true` so bad LLM output never reaches the cost engine or `localStorage`.

---

## Known Limitations & Untested Behavior

- **No live Gemini evals in CI**: `src/lib/__tests__/intake.test.ts` tests `parseIntakeModelOutput` on synthetic JSON strings and mocks `clientFactory` for server control flow; live Gemini API extraction accuracy and `inferred` calibration on real user descriptions are **not tested** automatically.
- **800-token output ceiling for multi-line descriptions**: Because every one of the 9 fields is wrapped in `{"value":...,"inferred":...}`, a complex prompt describing 6–10 workloads can exceed `INTAKE_MAX_OUTPUT_TOKENS = 800`, producing truncated JSON that triggers `malformed_json` manual fallback.
- **Fence-stripping limit**: `stripMarkdownJsonFence` only strips a single outer ` ```json ... ``` ` code fence; if the model emits conversational text before or after the JSON object, `JSON.parse` fails and falls back to the manual form.
- **Unlisted models / custom model names**: The schema requires an exact match from the 19 `PRICING_CATALOG` IDs. Descriptions referencing models outside the catalog (or legacy names not mapped cleanly to one of the 19 IDs) will either be guessed by the LLM or rejected by `WorkloadLineSchema`.
- **UI badge rendering untested**: Unit tests verify `mapIntakeLinesToFormDrafts` produces `inferredByLineId`, but there is no automated UI test asserting how `WorkloadIntake.tsx` and `WorkloadForm.tsx` render or clear `"Inferred"` badges in the DOM.
