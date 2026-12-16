# Build Log

## Day 1 — 2026-12-11
**Hours worked:** 0
**Shipped today:** Nothing.
**Learned:** Read through the brief after receiving it, but I was not sure how to break it down into a build plan.
**Stuck on:** I did not start because I was confused about where to begin and how to structure a build this large. I decided to start on Day 2 with a plan instead of guessing.
**Tomorrow:** Set up the repo and CI, research official pricing, and start outreach for customer conversations.

## Day 2 — 2026-12-12
**Hours worked:** About 2-3 (estimated; I did not track it exactly)
**Shipped today:**
- Created the public repo and first build in Google AI Studio: a deterministic cost engine, workload form and comparison table, with 8 Vitest unit tests (schema validation, cost calculation, catalog integrity).
- Researched official pricing for six providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq) and rewrote PRICING_SOURCES.md with sources, check dates and an UNVERIFIED section for items I could not confirm.
- Created src/data/pricing.ts as the single typed source of truth for 18 models, plus a test that fails if any model lacks a sourceUrl or checkedOn date.
- Fixed CI, which was failing in 5 seconds, and added package-lock.json.
**Learned:**
- CI failed because the workflow used npm caching and the repo had no lockfile.
- Generating the lockfile exposed an esbuild/Vite peer-dependency conflict, which I fixed by upgrading esbuild to ^0.28 instead of using --force.
- Official pricing pages conflict with each other in places. Anthropic's Sonnet 5.5 cache-read price differs between its model page and pricing table, and I recorded it as UNVERIFIED instead of guessing.
- Groq's Llama models are contact-sales only, so I used its gpt-oss models for the open-weight line.
**Stuck on:**
- GitHub sync between AI Studio and the repo, which looked out of sync until I pulled.
- I still need 3 real conversations with people who pay for LLM APIs. On the night of 12 Dec I sent LinkedIn messages to 8 people (founders, developers and engineering leaders). One person agreed to answer questions that night; the rest had not replied.
**Tomorrow:**
- Build the lever engine (downgrade, routing, caching, batch, 20% discount) one lever at a time, with tests including one proving levers are not double-counted.
- Collect benchmark sources for MODEL_TIERS.md.
- Follow up on customer-conversation outreach and schedule calls.

## Day 3 — 2026-12-13
**Hours worked:** 4
**Shipped today:**
- Built the lever engine in small steps, one commit per lever: model downgrade, routing, prompt caching, batch pricing and the flat 20% Meterline discount, applied in that order so savings are never double-counted. Tests now total 24.
- Checked the tests by breaking the code on purpose: I inverted the downgrade comparison and 6 of the 17 tests at the time failed, so the guard is covered.
- Checked the engine output against hand calculations for two sample workloads. Every number matched.
- Found that OpenAI released GPT-6.3 Astra on 11 December and added it with its long-context rates (batch price left unverified).
- Replaced placeholder tiers with benchmark-based tiers from the Artificial Analysis Intelligence Index v5.0.2 (four bands, with a documented classification exception) and rewrote MODEL_TIERS.md.
- Deployed to Vercel at https://token-ledger-delta.vercel.app after checking that no API key is in the repo, the git history or the client bundle.
- Lighthouse mobile baseline (run in mobile mode): Performance 94, Accessibility 97, Best Practices 96, SEO 100.
**Learned:**
- Provider naming is a poor guide to quality: Gemini 4 Neon, a provider "mid" model, outscores Claude Opus 5.5, and Mistral's flagship scores 26. That is why I switched to benchmark scores.
- A three-band tier design would have let a model scoring 4 serve a "good enough" chat workload, so I changed it to four bands.
- AI-generated tests can pass without checking anything, so I break the code on purpose to confirm they fail.
- The first AI-written MODEL_TIERS.md used provider names and no longer matched the code, so I rewrote it.
- From my first customer conversation: a founder's-office contact at an AI startup told me cheaper does not matter to her team; they pick the model that gets the work done with fewer errors, and so far that has been Claude. That means "must stay frontier" should be an equal option in the tool, and the tool should not push downgrades as the default.
**Stuck on:**
- Git told me I had unstaged changes after running npm install, which only reshuffled the lockfile. I discarded those changes and verified the lockfile with npm ci.
- Pasting text with > in the terminal created four empty files, which I deleted before committing.
- Customer conversations: I have messaged 9 people on LinkedIn and 1 has replied so far. She works at a startup that pays for top-tier Claude, Gemini and ChatGPT subscriptions and uses open-source models; I am confirming whether they also pay for API usage. I still need more people who pay for APIs.
**Tomorrow:**
- Build the results page: headline numbers, per-line breakdown, top three options, lever chart, and the honest messages for high and low savings.
- Show the "not benchmarked" flag on recommendations that rely on a judgment-call tier.
- Follow up with the 8 people who have not replied, send messages to new people, and hold at least one more real conversation.

## Day 4 — 2026-12-14
**Hours worked:** 2
**Shipped today:**
- Replaced the single-workload form with a multi-line form (up to 10 lines) with every field the brief requires: quality requirement, repeated-prefix share and batchable share. The form state is saved in localStorage and survives a reload.
- Connected the form to the lever engine. The results are a pure function of the form input, with a test that the same input always gives the same output.
- Built the results page: three headline numbers, a lazy-loaded lever contribution chart, a per-line breakdown with reasons built from engine data, and a top-three options comparison with source links.
- Added the Meterline panel for savings over $1,000 and the "You're already running efficiently" state with a price-drop signup form (UI only for now), plus a list-price and reasoning-token note under the headline numbers.
- Tests now total 40, and lint and the production build pass.
- Hand-checked the support-bot example on the deployed page against the demo script.
**Learned:**
- AI Studio added recharts to package.json without updating package-lock.json, so CI failed on npm ci. I fixed it by running npm install and committing both files. I now check that the lockfile is in every commit that adds a package.
- The brief's lever order differs from mine (I apply routing before caching). I need to explain this choice in ARCHITECTURE.md.
**Stuck on:**
- The Step 6 design polish prompt produced no visible change, so I skipped it for now and will retry after the required features are done.
- Customer conversations: - Customer conversations: no new replies today. I have messaged about 9 people on LinkedIn in total and have had 1 real conversation so far (the founder's-office contact from Day 3). I am following up and widening outreach tomorrow.
**Tomorrow:**
- Supabase database, lead form, email, rate limits and the daily spend cap.
- AI plain-English intake with schema validation, a manual fallback, and at least 2 tests on validating its output.
- Draft GTM.md, UNIT_ECONOMICS.md, METRICS.md and LANDING_COPY.md in small pieces.

## Day 5 — 2026-12-15
**Hours worked:** 3
**Shipped today:**
- Built the plain-English intake: a Gemini call behind a server route, validated with a zod schema, with inferred fields marked, a manual-form fallback, a 10-second timeout, input length limit and a daily call cap. Added tests for schema validation and failure cases.
- Added report saving, lead capture and a transactional email through Resend, with rate limits stored in Supabase. Tests now total 56.
- Created the Supabase project and tables (reports, leads, usage counters).
**Learned:**
- AI Studio built an Express server, which Vercel does not run, so /api routes returned 404 on the deployed site. I added Vercel serverless functions in a root api/ folder that call the same shared logic.
- Resend's test sender only delivers to the account owner's address, so the report link is also shown on screen.
**Stuck on:**
- The deployed API routes return 500 FUNCTION_INVOCATION_FAILED, so saving a report and sending email do not work on the live site yet. I am reading the Vercel runtime logs to find the cause.
- Customer conversations: [update with real numbers].
**Tomorrow:**
- Fix the 500 error, then build the shareable report page and preview image.
- Write the remaining docs and submit.

## Day 6 — 2026-12-16
**Hours worked:** 5-6
**Shipped today:**
- Got the deployed app working end to end: report saving, share link and email all work on the live site.
- Wrote the README with screenshots, ARCHITECTURE, TESTS, PROMPTS, GTM, UNIT_ECONOMICS, METRICS, LANDING_COPY and CUSTOMER_CONVERSATIONS, then fact-checked the business docs against the code and corrected what did not match.
**Learned:**
- Build logs and runtime logs are different things; only the runtime log showed the real error.
- Testing a key with curl outside the platform separates "wrong key" from "wrong environment".
**Stuck on:**
- No social preview image yet, and /r/<id> opens the full app rather than a read-only page.
- Only 1 real customer conversation; I could not get the other two in time.
**Tomorrow:** Submit.