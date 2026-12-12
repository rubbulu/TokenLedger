# Unit Economics

## Product Cost Structure (TokenLedger App)

TokenLedger is offered as a free web tool. Keeping per-session serving cost near zero is essential for sustainability.

### Feature 1 (Current State)
- **Compute Cost / Calculation**: **$0.0000** — All cost math and CSV generation run client-side in deterministic TypeScript (`src/lib/cost-engine.ts`).
- **Hosting**: Static SPA / CDN edge delivery (free tier on Vercel or Cloud Run static serving).
- **Variable LLM API Cost**: **$0.00 / user** (no LLM calls in Feature 1).

### Feature 3 Projection (With Natural-Language Intake)
- **Model**: `gemini-4-hydrogen` server-side structured extraction.
- **Estimated Tokens / Intake**: ~450 input tokens (system instructions + schema) + ~120 output tokens.
- **Projected Variable Cost / Intake**: **< $0.0002 per parse** (well under 1 cent per 50 user sessions), bounded by rate limiting and fallback to the zero-cost manual form.
