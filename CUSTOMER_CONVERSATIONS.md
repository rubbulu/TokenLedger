# Customer Conversations

## Discovery Themes & Product Implications

This log records recurring pain points surfaced by engineers and technical founders evaluating LLM unit economics, mapped directly to TokenLedger's roadmap.

| Theme | Representative Need | TokenLedger Response |
| :--- | :--- | :--- |
| **Hidden Output Token Cost** | *"We estimated cost from prompt size alone and missed that output tokens cost 4x–5x input tokens."* | `ComparisonTable` and CSV exports break out `monthlyInputCostUsd` and `monthlyOutputCostUsd` per model. |
| **Spreadsheet Drift & Stale Prices** | *"Our internal Google Sheet has stale prices, missing sources, and guessed batch discounts."* | `src/data/pricing.ts` mirrors `PRICING_SOURCES.md` with exact `2026-12-12` rates, `sourceUrl`/`checkedOn` CI tests, and explicit `UNVERIFIED` markers instead of guessed discounts. |
| **Long-Prompt Price Jumps** | *"Cheap models silently jumped 5x in cost once our RAG prompts crossed 100k tokens."* | `resolveEffectiveRates` automatically switches `Claude Haiku 5.5` to its `$0.50 / $2.50` tier above 100k input tokens. |
| **Friction Entering Token Counts** | *"PMs know daily ticket volume in plain English, not exact JSON schemas."* | Planned Feature 3 adds optional natural-language intake with automatic fallback to `WorkloadForm`. |
