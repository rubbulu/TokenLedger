# TokenLedger — LLM Cost Optimizer

TokenLedger is a free, deterministic LLM cost modeling and model-comparison web application. It calculates monthly and annual token spend from verified vendor pricing tables in pure TypeScript—never using AI for financial math.

## Current Status

- **Verified Pricing Catalog (`src/data/pricing.ts` & `PRICING_SOURCES.md`)**: 18 verified models across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq (checked `2026-12-12`), including prompt caching, batch rates, prompt-length tiering (Claude Haiku 5.5 `<=100k` vs `>100k`), and explicit `UNVERIFIED` markers where vendor figures are conflicting or missing.
- **Manual Workload Calculator**: Enter requests/day, active days/month, average input/output tokens, task category, and current baseline model with real-time Zod schema validation.
- **Deterministic Cost Engine**: Computes monthly input/output/total spend, daily burn, annual run-rate, and cost per 1,000 requests across all verified models.
- **Cross-Model Comparison & CSV Export**: Filter by tier (`Flagship`, `Mid`, `Smallest`), search providers, click any model to rebase comparisons, and export RFC-4180 CSV reports with source URLs and verification dates.

## Roadmap (Iterative Build)

1. **Feature 1 (Shipped)**: Zod workload schema, deterministic baseline cost engine, and comparison table UI backed by verified `src/data/pricing.ts`.
2. **Feature 2 (Next)**: Deterministic optimization levers (prompt caching hit rate, batch API mode, Meterline 20% committed capacity discount, and tier routing recommendations).
3. **Feature 3 (Planned)**: Server-side natural-language workload intake using Gemini structured JSON validated by Zod, with automatic fallback to the manual form on any failure.

## Local Development

```bash
npm install
npm run dev      # Start dev server on http://localhost:3000
npm run lint     # Run TypeScript type-check (tsc --noEmit)
npm test         # Run Vitest unit test suite
npm run build    # Build production bundle
```
