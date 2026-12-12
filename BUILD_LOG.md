# Build Log

## Feature 1 — Deterministic Pricing Catalog, Cost Engine & Calculator UI

- **Date**: 2026-12-12
- **Scope**: First incremental feature slice—no AI intake or optimization levers yet.
- **Changes**:
  - Added `zod` and `vitest` dependencies.
  - Created `src/lib/schema.ts`, `src/lib/cost-engine.ts`, `src/components/WorkloadForm.tsx`, `src/components/ComparisonTable.tsx`, and `src/App.tsx`.
  - Added unit tests in `src/lib/__tests__/cost-engine.test.ts` and GitHub Actions CI in `.github/workflows/ci.yml`.

## Verified Pricing Sources & Typed Catalog Alignment

- **Date**: 2026-12-12
- **Changes**:
  - Rewrote `PRICING_SOURCES.md` using strictly verified provider pricing checked on `2026-12-12` across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq, including Batch lines, Assumptions (`Meterline committed capacity = flat 20% off list price`), and `UNVERIFIED / needs manual check` items.
  - Created `src/data/pricing.ts` as the single source of truth for `PRICING_CATALOG` (18 verified models) with `sourceUrl`, `checkedOn`, `cacheRead`, `cacheWrite`, `batchInput`, `batchOutput`, and Haiku 5.5 `>100k` prompt-length pricing.
  - Rewired `src/lib/pricing.ts`, `src/lib/cost-engine.ts`, `src/lib/schema.ts`, and UI components to consume `src/data/pricing.ts` directly so the docs and engine cannot drift.
  - Added Vitest integrity test failing if any model in `PRICING_CATALOG` lacks `sourceUrl` or `checkedOn`.
- **Verification**: Verified via `npm run lint`, `npm test`, and `npm run build`.
