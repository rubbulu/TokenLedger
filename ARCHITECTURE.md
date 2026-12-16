# Architecture

## System Diagram

```mermaid
flowchart LR
  subgraph Browser["Browser (React 19 + Vite SPA)"]
    IntakeUI["WorkloadIntake.tsx\n(<=1,000 chars, 12s timeout)"]
    FormUI["WorkloadForm.tsx\n+ localStorage (v1)"]
    EngineClient["calculateWorkloadSavings()\nsrc/lib/workload-savings.ts"]
    ResultsUI["SavingsOverview + lazy Recharts\n+ SavingsCallouts + ReportSharePanel\n+ WorkloadLineResults"]
    IntakeUI -->|"drafts + inferred flags"| FormUI
    FormUI -->|"Calculate click"| EngineClient
    EngineClient --> ResultsUI
  end

  subgraph VercelAPI["Vercel Serverless Functions (api/*.js bundled via esbuild from api-src/*.ts)"]
    IntakeFn["POST /api/intake\napi/intake.js"]
    SaveFn["POST /api/save-report\napi/save-report.js"]
    GetFn["GET /api/reports/:id\napi/reports/[id].js"]
    LeadFn["POST /api/lead\napi/lead.js"]
  end

  subgraph SharedCore["Shared Server & Engine Modules (src/lib/)"]
    Helpers["src/lib/http-helpers.ts\n(IP via x-forwarded-for, JSON, errors)"]
    IntakeServer["src/lib/intake-server.ts\n+ intake-rate-limit.ts + intake-schema.ts"]
    ReportsServer["src/lib/reports-server.ts\n+ reports-schema.ts + supabase-server.ts"]
    Levers["src/lib/levers/*\n+ src/data/pricing.ts & benchmarks.ts"]
  end

  subgraph External["External Services (Server-Side Secrets Only)"]
    Gemini["Google Gemini API\n(@google/genai, gemini-3.5-flash-lite)"]
    Supabase["Supabase PostgREST & RPC\n(reports, leads, increment_counter)"]
    Resend["Resend Email API\n(POST /emails)"]
  end

  IntakeUI -->|"POST /api/intake"| IntakeFn
  ResultsUI -->|"POST /api/save-report"| SaveFn
  ResultsUI -->|"POST /api/lead"| LeadFn
  Browser -->|"GET /r/<id> -> SPA -> GET /api/reports/:id"| GetFn

  IntakeFn --> Helpers --> IntakeServer
  SaveFn --> Helpers --> ReportsServer
  GetFn --> Helpers --> ReportsServer
  LeadFn --> Helpers --> ReportsServer

  ReportsServer -->|"Recompute report"| Levers
  EngineClient -->|"Pure 5-lever calculation"| Levers

  IntakeServer -->|"10s timeout, 800 max tokens"| Gemini
  IntakeServer -->|"increment_counter RPC"| Supabase
  ReportsServer -->|"reports, leads, increment_counter"| Supabase
  ReportsServer -->|"Transactional report / alert link"| Resend
```

*Local development note: `server.ts` (Express + Vite middleware on port 3000) imports the exact same four request handlers from `src/lib/http-helpers.ts` for local `/api/*` parity.*

---

## Step-by-Step Data Flow (Plain-English Input to Final Report)

1. **Plain-English entry (`src/components/WorkloadIntake.tsx`)**:
   - The user enters up to `INTAKE_MAX_DESCRIPTION_CHARS` (`1,000`) characters with a live counter and clicks **Extract into form**.
   - Client validation checks non-empty text and max length, then sends `POST /api/intake` with a `12_000` ms `AbortController` timeout (`CLIENT_TIMEOUT_MS`).

2. **Serverless intake & rate limiting (`api/intake.js` <- `api-src/intake.ts` -> `src/lib/http-helpers.ts` -> `src/lib/intake-server.ts`)**:
   - `handleIntakeRequest` enforces `POST`, parses JSON safely (`400 invalid_request_json` on malformed JSON), and reads the client IP from the `x-forwarded-for` header via `extractClientIp` (falling back to `x-real-ip`, `req.ip`, `socket.remoteAddress`, or `'unknown'`).
   - `executeIntake` validates `{ description }` with `IntakeRequestSchema` (`400`), checks `GEMINI_API_KEY` (`503 ai_unavailable` if missing), and runs `createIntakeRateLimiter` (`src/lib/intake-rate-limit.ts`) backed by Supabase's `increment_counter(p_key)` RPC (`500` if Supabase credentials are missing or the RPC errors).
   - If allowed, `executeIntake` calls `ai.interactions.create` via `@google/genai` using `INTAKE_PROMPT_MODEL` (`gemini-3.5-flash-lite`), `INTAKE_SYSTEM_INSTRUCTION` and `buildIntakePromptInput` (`src/prompts/intake-prompt.ts`), `INTAKE_RESPONSE_JSON_SCHEMA` (`src/lib/intake-schema.ts`), `max_output_tokens: 800`, and a `10_000` ms timeout (`504 timeout` on abort, `502 upstream_error` on API failure).

3. **Schema validation & form population (`src/lib/intake-schema.ts`, `src/App.tsx`, `src/components/WorkloadForm.tsx`)**:
   - `parseIntakeModelOutput` strips optional Markdown JSON fences, parses JSON, and validates against `IntakePayloadSchema` (which wraps every `WorkloadLineSchema` field in `{ value, inferred: boolean }`). On malformed JSON or schema errors (`422`), the UI displays the error and leaves the manual form usable.
   - Validated lines are mapped by `mapIntakeLinesToFormDrafts` into editable `WorkloadLineDraft[]` rows plus `inferredByLineId` badges in `src/App.tsx`.
   - Form drafts persist in `localStorage` under `tokenledger.workload_lines.v1` (`src/lib/workload-storage.ts`, wrapped in `try`/`catch` with fallback to defaults). Nothing is calculated until the user clicks **Calculate savings**.

4. **Deterministic calculation (`src/lib/workload-savings.ts` -> `src/lib/levers/index.ts`)**:
   - Clicking **Calculate savings** validates all 1–10 lines with `validateWorkloadForm` (`src/lib/schema.ts` / `src/lib/workload-schema-core.ts`) and calls `calculateWorkloadSavings(workload)`.
   - `calculateWorkloadSavings` parses `MultiLineWorkloadSchema`, runs `optimizeWorkloadLine` for each line, and sums monthly/annual totals and per-lever contributions (`downgrade`, `routing`, `caching`, `batch`, `meterline`) into a serializable `WorkloadSavingsReport`.

5. **Results rendering (`src/components/SavingsOverview.tsx`, `LeverContributionChart.tsx`, `SavingsCallouts.tsx`, `WorkloadLineResults.tsx`)**:
   - `SavingsOverview` displays Current Monthly Spend, Optimised Monthly Spend, and Annual Savings, a lazy-loaded `Recharts` horizontal bar chart (`LeverContributionChart.tsx`), and an `.sr-only` plain-text summary (`src/lib/lever-chart.ts`).
   - `SavingsCallouts` (`src/lib/results-callouts.ts`) renders the Meterline Committed Capacity panel when `totalMonthlySavingUsd > 1000`, or the honest *"You're already running efficiently"* state with a price-drop alert form when savings are `< 50` USD or every line has `alreadyEfficient === true`.
   - `WorkloadLineResults` (`src/lib/line-breakdown.ts`) renders per-line cards, deterministic one-sentence explanations, expandable top-3 downgrade options with `sourceUrl` links, and the `"Not independently benchmarked; test on your own data before switching."` note whenever a recommendation or routing allocation uses a `judgment: true` model.

6. **Saving, emailing, and replaying reports (`api/save-report.js`, `api/lead.js`, `api/reports/[id].js`)**:
   - **Save report (`POST /api/save-report` -> `executeSaveReport`)**: validates `input` with `SaveReportRequestSchema`, checks `save_report:<ip>:<utcHour>` (`<= 20/hr`, else `429`), **recomputes** the full report server-side with `calculateWorkloadSavings` (ignoring any client totals), generates a random 10-character alphanumeric ID (`generateReportId`), and stores `{ id, input, summary }` in Supabase `reports` with **no email** (`201`).
   - **Lead capture & email (`POST /api/lead` -> `executeSubmitLead`)**: validates `LeadSubmissionSchema` (email required, optional `company`, `role`, `spendBand`, `kind: 'report_email' | 'price_alert'`, plus an empty hidden `website` honeypot field), checks `lead:<ip>:<utcHour>` (`<= 5/hr`, else `429`), inserts the row into Supabase `leads`, and attempts to send a link email (`/r/<id>`) via Resend (`https://api.resend.com/emails`) from `RESEND_FROM_EMAIL` defaulting to `"TokenLedger <onboarding@resend.dev>"`. Even if Resend rejects the recipient (e.g. demo/sandbox restriction) or is unconfigured, the server keeps the lead and returns HTTP `200` with `reportPath` and `"We've also emailed it to you (email delivery works for the demo account only)."` (`LEAD_SAVED_EMAIL_NOTICE`), which `ReportSharePanel.tsx` and `SavingsCallouts.tsx` display on screen without error styling.
   - **Replay (`GET /r/<id>` -> `vercel.json` -> `GET /api/reports/:id` -> `executeGetReport`)**: `vercel.json` rewrites non-`/api/*` paths to `/index.html`. `src/App.tsx` detects `/r/<id>`, fetches `/api/reports/:id`, and `executeGetReport` loads the stored `input` from Supabase `reports`, re-validates and recomputes via `calculateWorkloadSavings`, and restores the form and results view.

---

## Why This Stack Was Chosen

- **Vite + React 19 + TypeScript (+ Tailwind CSS v4, lazy-loaded Recharts)**: Keeps the pure TypeScript cost and lever engine runnable both in the browser (instant recalculation with zero server latency) and on Node.js (server-side recomputation and tests) with one codebase. Lazy-loading `LeverContributionChart.tsx` keeps Recharts out of the initial JS bundle.
- **Vercel serverless functions bundled with `esbuild` (`scripts/build-api.mjs`)**: Modules inside `src/lib/levers/` use extensionless relative/directory imports (such as `import { optimizeWorkloadLine } from './levers'` in `src/lib/workload-savings.ts`). Deploying raw `.ts` wrappers on Vercel Node ESM fails with `ERR_UNSUPPORTED_DIR_IMPORT`. Bundling `api-src/*.ts` into self-contained `api/*.js` ESM files targeting `node20` (with only `package.json` `dependencies` marked external) resolves all local imports at build time while keeping `server.ts` + `src/lib/http-helpers.ts` identical for local Express development.
- **Supabase (PostgREST + `increment_counter(p_key)` RPC)**: Serverless instances do not share memory, so in-memory rate-limit maps would reset per cold start or instance. Using Supabase's HTTP REST API and atomic SQL `increment_counter` RPC avoids connection-pool management overhead in serverless functions and shares counters consistently across instances.
- **Resend**: Single HTTPS `POST /emails` call without SMTP socket setup, fitting short-lived serverless invocations, with server-only `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
- **Zod**: Enforces a single validation contract shared across browser inputs (`WorkloadLineSchema`), LLM JSON extraction (`IntakePayloadSchema`), and server API endpoints (`SaveReportRequestSchema`, `LeadSubmissionSchema`).

---

## How LLM Cost and Latency Are Bounded

All intake constants live in `src/prompts/intake-prompt.ts`, `src/lib/intake-schema.ts`, `src/lib/intake-rate-limit.ts`, and `src/lib/intake-server.ts`:

- **Model choice**: `INTAKE_PROMPT_MODEL = 'gemini-3.5-flash-lite'` (`$0.30 / 1M` input, `$2.50 / 1M` output in `src/data/pricing.ts`), using `thinking_level: 'minimal'` and `store: false`.
- **Output cap**: `INTAKE_MAX_OUTPUT_TOKENS = 800`.
- **Timeouts**: `INTAKE_TIMEOUT_MS = 10_000` (10 seconds via `AbortController` + `Promise.race` on the server; `CLIENT_TIMEOUT_MS = 12_000` in `WorkloadIntake.tsx`).
- **Input length cap**: `INTAKE_MAX_DESCRIPTION_CHARS = 1_000` characters enforced in both `WorkloadIntake.tsx` and server-side `IntakeRequestSchema` (`400 invalid_input`).
- **Per-IP hourly limit**: `INTAKE_IP_MAX_PER_HOUR = 5` via Supabase `increment_counter('intake_ip:<normalizedIp>:<YYYY-MM-DDTHH>')`. Checked **before** incrementing the daily cap so a single noisy IP gets `429 rate_limit_ip` (with `Retry-After`) without exhausting the global daily budget.
- **Global daily cap**: `INTAKE_DAILY_CAP = 150` calls per UTC day via Supabase `increment_counter('intake_daily:<YYYY-MM-DD>')`.
- **When the daily cap is hit**: `createIntakeRateLimiter` returns HTTP `429` (`code: 'daily_cap_reached'`, `fallbackToManual: true`) with the message `"AI intake is paused for today, use the form"`. The manual workload form, local storage, deterministic lever engine, report saving, and email capture remain completely operational with AI off.

---

## Lever Pipeline Order and Double-Counting Prevention

In `src/lib/levers/index.ts`, `optimizeWorkloadLine` runs five levers strictly in series:

1. **Downgrade** (`src/lib/levers/downgrade.ts`): Compares all `PRICING_CATALOG` models in tiers permitted by `getAllowedTiers(qualityRequirement, taskType)` (`src/lib/levers/tiers.ts`) and switches to the lowest-cost qualifying model if cheaper than `currentModelId` (retaining top 3 cheaper options).
2. **Routing** (`src/lib/levers/routing.ts`): **Skipped** (`savingUsd = 0`) if `downgrade.applied === true`. Otherwise routes `ROUTING_SPLIT[taskType]` (`classification: 0.8`, `summarisation: 0.6`, `chat: 0.5`, `rag: 0.5`, `code: 0.2`, `agentic: 0.1`) to the cheapest `smallest`-tier model of the same provider.
3. **Caching** (`src/lib/levers/caching.ts`): Runs **after routing** across `routingResult.allocations`. Uses `resolveEffectiveRates(model, avgInputTokens)` for each allocated model, credits `(requests * prefixTokens / 1M) * (input - cacheRead)`, and subtracts monthly refresh writes (`CACHE_WRITES_PER_PREFIX_PER_MONTH = 720 * prefixTokens / 1M * cacheWrite`). Skips models without `cacheRead`, Groq models (`UNVERIFIED`), or cases where write cost exceeds read savings.
4. **Batch** (`src/lib/levers/batch.ts`): Runs **after caching** on `batchableShare` of each remaining model allocation. For models where caching applied, compares `(1 - prefix) * input + prefix * cacheRead + output` against `(1 - prefix) * batchInput + prefix * batchCacheRead + batchOutput`, and skips batch if `batchCacheRead === null` so batch discounts do not stack onto cached tokens without a verified catalog `batchCacheRead` rate.
5. **Meterline** (`src/lib/levers/meterline.ts`): Applies `METERLINE_DISCOUNT = 0.2` (20%) strictly to `batch.costAfterUsd` (remaining list spend after levers 1–4), never to the original pre-optimization spend.

**Why routing runs before caching**: Routing changes both which model processes the easy traffic share and how many requests stay on the primary model. If caching ran before downgrade or routing, it would compute `input - cacheRead` savings at the original flagship model's rates (e.g. `$8.00 - $0.40 = $7.60/1M`) on requests that downgrade or routing subsequently moves to a `$0.10/1M` model—double-counting savings that exceed the remaining spend.

**Double-counting prevention**: Every step receives the previous step's `costAfterUsd` as its `costBeforeUsd`, never applies discounts to the original baseline, skips any lever whose net saving is `<= 0`, and clamps `totalMonthlySavingUsd = Math.min(currentMonthlyCostUsd, sumOfLeverSavings)` and `optimisedMonthlyCostUsd = Math.max(0, currentMonthlyCostUsd - totalMonthlySavingUsd)`.

---

## Scaling to 10,000 Reports a Day

To support 10,000 reports/day (~0.12 requests/sec average, higher burst concurrency) reliably without changing calculation semantics:

1. **HTTP / CDN caching on immutable reports**: Currently `GET /api/reports/:id` queries Supabase and re-runs `calculateWorkloadSavings` on every request with no `Cache-Control` headers. Because saved `/r/<id>` snapshots are immutable per 10-character ID, `api/reports/[id].ts` could emit `Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400` (versioned by pricing snapshot) so repeat views hit Vercel's edge cache instead of Supabase.
2. **Asynchronous email queue**: `POST /api/lead` currently awaits the Resend HTTP request synchronously before responding. At higher volume, decoupling email dispatch into a queue / background worker with retries would prevent Resend latency or rate spikes from slowing or timing out API responses.
3. **Counter retention and edge rate limiting**: `usage_counters` currently accumulates one row per IP per UTC hour (`save_report:*`, `lead:*`, `intake_ip:*`) and one row per UTC day (`intake_daily:*`) with no TTL cleanup implemented in this repo. At 10,000+ users/day, a scheduled cleanup job (e.g., `pg_cron` pruning rows older than 48 hours) plus edge/Redis rate limiting before Postgres RPCs would keep table size and DB load bounded.
4. **Structured monitoring and alerting**: Server errors currently log only via `console.error` (`src/lib/server-error-log.ts`). Production scale would add log aggregation, latency/429 metrics, and alerts on Supabase RPC or Resend failure rates.
