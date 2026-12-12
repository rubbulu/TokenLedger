# Prompts

## Policy

TokenLedger **never** uses an LLM for cost calculations, comparisons, or optimization recommendations. Those paths are 100% deterministic TypeScript (`src/lib/cost-engine.ts`).

## Active Prompts (Feature 1)

- **None**: Feature 1 uses only the deterministic manual form (`WorkloadForm`) validated by `WorkloadInputSchema` in `src/lib/schema.ts`.

## Planned Prompt Contract (Feature 3 — Natural-Language Intake)

When Feature 3 is added, a single server-side Gemini prompt (`POST /api/intake`) will translate a plain-English workload description (e.g., *"We process 15k support emails a day on GPT-4o with 2k input tokens"*) into structured JSON matching `WorkloadInputSchema`:
- Uses `gemini-4-hydrogen` with `responseMimeType: "application/json"` and `responseSchema`.
- Output is strictly parsed with `WorkloadInputSchema.safeParse()`.
- On any API error, timeout, or schema mismatch, the client immediately falls back to the manual `WorkloadForm` with a clear status message.
