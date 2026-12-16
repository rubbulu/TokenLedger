# Tests

## How to Run

Run the full Vitest suite once:

```bash
npm test
```

(`npm test` executes `vitest run` without live network requests or live Gemini/Supabase/Resend API calls.)

Related CI checks defined in `.github/workflows/ci.yml`:
1. `npm run lint` (`tsc --noEmit`)
2. `npm test` (`vitest run`)
3. `npm run build` (`npm run build:api && vite build`)

---

## Test Suite Inventory (`src/lib/__tests__/`)

**Total: 10 test files, 56 tests** (verified with `vitest run`).

| File | Tests | Focus Areas | Covers |
| :--- | :---: | :--- | :--- |
| `src/lib/__tests__/cost-engine.test.ts` | 9 | **Cost engine**, `PRICING_CATALOG` integrity, `WorkloadInputSchema`, `calculateModelCost` (including `claude-haiku-5.5` `>100k` and `gpt-6.3-astra` `>272k` long-context tiers), `compareAllModels` sorting/deltas, RFC-4180 CSV export | Cost engine & catalog |
| `src/lib/__tests__/lever-engine.test.ts` | 9 | **Lever engine & double-counting prevention**: downgrade cost invariants across all 19 catalog models x 3 quality tiers (`frontier`, `good_enough`, `cheapest`), exact per-lever arithmetic for downgrade + routing + caching + batch + Meterline 20%, sum-of-levers parity with `totalMonthlySavingUsd`, **Test 3 explicit double-counting proof** (downgraded `gpt-6.2-astra` line runs caching only on target `claude-haiku-5.5`, never old rates), extreme-input clamping (`saving <= currentCost`), negative-net-saving lever skipping (`caching` write > read, Mistral batch unverified), `alreadyEfficient` `< $50` flag | Cost/lever engine + **no double-counting** |
| `src/lib/__tests__/tiers.test.ts` | 6 | `BENCHMARKS` 1:1 coverage across all 19 catalog models, `https://` `sourceUrl` & `checkedOn` dates on scored models, monotonic score-to-tier ordering, boundary thresholds (`59/58/45/44/20/19`), `null` scores mapped to `basic` with `judgment: true`, and disallowing `basic` tier for `good_enough` `chat` while allowing it for `cheapest` `classification` | Benchmarks & tier rules |
| `src/lib/__tests__/workload-form.test.ts` | 7 | Default & sample workload validation, `MultiLineWorkloadSchema` 1–10 line bounds, Zod field error mapping by line ID, line duplication with unique ID & 80-char name cap, `localStorage` round-trip (`tokenledger.workload_lines.v1`), malformed JSON/corrupt schema fallback, and `try`/`catch` storage exception handling | Multi-line form & storage |
| `src/lib/__tests__/workload-savings.test.ts` | 3 | `calculateWorkloadSavings` purity and JSON replay determinism, multi-line totals aggregation across all 5 levers, and `buildLeverContributionData` / `buildResultsScreenReaderSummary` / `formatCurrency` consistency | Portfolio aggregation & chart data |
| `src/lib/__tests__/line-breakdown.test.ts` | 3 | Deterministic single-sentence reason builder (`buildLineReasonSentence`), `judgment` warning detection across downgrade targets and routing allocations (`JUDGMENT_WARNING_NOTE`), and top-3 option enrichment with price & benchmark `sourceUrl`s | Per-line breakdown UI helpers |
| `src/lib/__tests__/results-callouts.test.ts` | 3 | Meterline panel visibility (`> $1,000/mo`), honest low-savings / `alreadyEfficient` activation (`< $50/mo`), and `PriceDropAlertEmailSchema` validation | Callouts & low-savings rules |
| `src/lib/__tests__/intake.test.ts` | 5 | **LLM output validation**: valid JSON with per-field `inferred` flags (`mapIntakeLinesToFormDrafts`), rejection of unknown catalog model IDs and negative counts (`schema_validation_failed`), malformed/empty JSON manual fallback (`malformed_json`); plus Supabase `increment_counter` rate limits (`5/hr` per IP, `150/day` global cap + UTC day rollover), `1,000`-char limit, missing API key `503`, `10s` timeout `504`, and `gemini-3.5-flash-lite` / `800` max tokens config | **LLM output validation** & intake limits |
| `src/lib/__tests__/reports.test.ts` | 7 | `LeadSubmissionSchema` email/metadata validation, hidden `website` honeypot bot rejection (`bot_detected`), `increment_counter` hourly limits (`6th` lead -> `429`, `21st` save-report -> `429`), server-side `save-report` recomputation ignoring tampered client totals & storing no email, lead preservation with `200` + `LEAD_SAVED_EMAIL_NOTICE` when Resend fails, and `RESEND_FROM_EMAIL` defaulting to `"TokenLedger <onboarding@resend.dev>"` | Reports, leads, email & limits |
| `src/lib/__tests__/vercel-api.test.ts` | 4 | `extractClientIp` precedence (`x-forwarded-for` single/chain/array -> socket fallback), `redactSecrets` scrubbing API keys and bearer tokens, `400` JSON errors for invalid inputs/malformed JSON across `api-src/intake.ts`, `api-src/save-report.ts`, `api-src/reports/[id].ts`, and `api-src/lead.ts`, plus `500` JSON & secret-free `console.error` logging when Supabase RPC fails | Vercel wrappers & error logging |

---

## Key Coverage Highlights

- **Cost & lever engine**: `cost-engine.test.ts` (9 tests), `lever-engine.test.ts` (9 tests), `tiers.test.ts` (6 tests), and `workload-savings.test.ts` (3 tests) verify catalog math, long-context tier switches, tier eligibility, and pure JSON-replayable portfolio totals.
- **No double-counting proof**: `lever-engine.test.ts` explicitly verifies sequential cost chaining, sum-of-levers equality with `totalMonthlySavingUsd`, clamping (`saving <= currentCost`), skipping net-negative levers, and **Test 3 (`DOUBLE-COUNTING TEST: a downgraded line gets no caching credit on the old model`)**, which asserts that a downgraded `gpt-6.2-astra` line computes caching savings solely against the post-downgrade target `claude-haiku-5.5` (`$161.838/mo`) rather than the old model's rates (`$13,667.04/mo`).
- **LLM output validation**: `intake.test.ts` (tests 1–3) validates that valid JSON preserves `{ value, inferred }` flags and maps cleanly into form drafts, unknown catalog model IDs or negative numbers fail with `schema_validation_failed` + `fallbackToManual: true`, and malformed or empty JSON returns `malformed_json` + `fallbackToManual: true`.

## Untested Areas in the Automated Suite

- React UI component DOM rendering and user interactions (there are no React Testing Library or Playwright browser tests).
- Live network integration tests against Gemini, Supabase PostgREST/RPC, or Resend.
- Direct execution tests on `scripts/build-api.mjs` or the generated `api/*.js` bundles inside Vitest (`vercel-api.test.ts` imports `api-src/*.ts`; `api/*.js` bundling is checked by `npm run build`).
