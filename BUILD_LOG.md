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
- I still need 3 real conversations with people who pay for LLM APIs. [Write what you did: how many messages sent, where, any replies. If none yet, say so.]
**Tomorrow:**
- Build the lever engine (downgrade, routing, caching, batch, 20% discount) one lever at a time, with tests including one proving levers are not double-counted.
- Collect benchmark sources for MODEL_TIERS.md.
- Follow up on customer-conversation outreach and schedule calls.