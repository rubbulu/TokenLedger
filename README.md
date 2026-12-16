# TokenLedger

TokenLedger is a free web app that shows engineers and founders how much they could save on LLM API bills. Describe your workload in plain English or in a form, and it calculates current spend, cheaper models that meet your quality needs, caching, batch and routing savings, and a shareable report. It is built for teams that use one frontier model for everything and have never revisited it.

**Live app:** https://token-ledger-delta.vercel.app
**Demo video:** https://drive.google.com/file/d/19D8pmlTxoAc95mTEcjw1YjNdkhqEgBk6/view?usp=sharing

## Screenshots
![Results and lever chart](docs/screenshots/results.png)
![Per-line recommendations](docs/screenshots/recommendations.png)
![Save and email panel](docs/screenshots/save-email.png)

## What it does
- Multi-line workload form (up to 10 lines) with model, volume, tokens, task type, quality requirement, repeated-prefix share and batchable share. State is saved in the browser and survives a reload.
- Optional plain-English intake: Gemini turns a description into form lines, validated with zod, with inferred values marked and a manual-form fallback on any failure.
- Deterministic five-lever cost engine (downgrade, routing, caching, batch, Meterline 20%) over a sourced catalog of 19 models from OpenAI, Anthropic, Google, Mistral, DeepSeek and Groq.
- Results page: headline numbers, lever chart, per-line breakdown with reasons, top three options and source links. It states plainly when a setup is already efficient.
- Save a report, get a share link (/r/<id>), and receive it by email. Email and company are never shown on the report.

## Quick start
```bash
npm install
cp .env.example .env      # fill in the values below
npm run dev               # frontend only
npx vercel dev            # frontend plus /api routes locally
npm test                  # 56 tests
npm run lint && npm run build
```

**Environment variables** (server-side only, never in the client bundle):
`GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`

**Database:** create three tables in the Supabase SQL editor: `reports`, `leads` and `usage_counters`, plus an `increment_counter(p_key text)` function used for rate limits. Row level security is on and only the server key can read or write.

**Deploy:** import the repo into Vercel, add the variables above, and deploy. `npm run build` also bundles the API routes from `api-src/` into `api/`.

## Decisions
1. **Deterministic cost engine, AI only for intake.** Prices and savings come from typed code and a sourced catalog, so every number can be checked. The LLM only fills the form, and its output is validated before anything is calculated.
2. **Benchmark-based quality tiers.** Provider naming is a poor guide to quality, so tiers come from Artificial Analysis scores in four bands. Models without a score are flagged "not independently benchmarked".
3. **Ordered levers that never double-count.** Each lever works on the cost left by the previous one, a lever that would raise cost is skipped, and routing runs only if the downgrade did not already move the line.
4. **Rate limits and the daily AI cap live in Supabase.** Serverless instances do not share memory, so in-memory counters would not work.
5. **The report link is shown on screen as well as emailed.** Resend's test sender only delivers to the account owner, so the link must not depend on email.

## Known limitations
- Email uses Resend's test sender, so it only reaches the account owner's address. A verified domain would remove this.
- No social preview (Open Graph) image yet. The report link opens the full app with the saved workload prefilled and recomputed on the server, not a separate read-only page.
- No analytics are instrumented yet.
- Prices are list prices checked on 2026-12-12 and 2026-12-13. Anything I could not confirm is marked UNVERIFIED in `PRICING_SOURCES.md`.
- Subscription-based spend (for example per-seat plans) is not modelled, only per-token API pricing.

## Documentation
ARCHITECTURE.md, BUILD_LOG.md, RETRO.md, TESTS.md, PRICING_SOURCES.md, MODEL_TIERS.md, PROMPTS.md, GTM.md, UNIT_ECONOMICS.md, METRICS.md, LANDING_COPY.md, CUSTOMER_CONVERSATIONS.md