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