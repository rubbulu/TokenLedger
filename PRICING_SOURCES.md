# Pricing Sources

All prices below are in **USD per 1M tokens** and represent published list prices checked on **2026-12-12**.

## OpenAI
- gpt-6.3-astra (flagship, prompts up to 272,000 input tokens): input $8 / output $40 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-13
- gpt-6.3-astra (flagship, prompts over 272,000 input tokens, applies to whole request): input $16 / output $60 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-13
- gpt-6.2-astra (flagship): input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-12
- gpt-6.2-sol (mid): input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-12
- gpt-6-luna (smallest): input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-12
- Prompt caching: gpt-6.3-astra (<=272k input) write $10 (30 min) or $20 (12 h) / read $0.40 per 1M tokens, and (>272k input, whole request) write $20 (30 min) or $40 (12 h) / read $0.80 per 1M tokens — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-13; gpt-6.2-astra write $10.00 (30 min) or $20.00 (12 h) / read $0.40 per 1M tokens; gpt-6.2-sol write $2.50 (30 min) or $5.00 (12 h) / read $0.10 per 1M tokens; gpt-6-luna write $0.125 (30 min) / read $0.01 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-12
- Batch: gpt-6.3-astra UNVERIFIED — https://developers.openai.com/api/docs/models/gpt-6.3-astra — checked 2026-12-13; gpt-6.2-astra input $4.00 / output $20.00 (cached input $0.20) per 1M tokens; gpt-6.2-sol input $1.00 / output $5.00 (cached input $0.05) per 1M tokens; gpt-6-luna input $0.05 / output $0.25 (cached input $0.005) per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-12
- Note: gpt-6.3-astra replaced gpt-6.2-astra as OpenAI's default Astra model (gpt-6.2-astra remains in the catalog).

## Anthropic
- Claude Fable 5.2: input $8 / output $40 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Claude Opus 5.5 (flagship): input $4 / output $20 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Claude Sonnet 5.5 (mid): input $2 / output $10 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Claude Haiku 5.5 (smallest, prompts up to 100k tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Claude Haiku 5.5 (smallest, prompts over 100k tokens): input $0.50 / output $2.50 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Prompt caching: Claude Fable 5.2 write $10 (5m) or $16 (1h) / read $0.20 per 1M tokens; Claude Opus 5.5 write $5 (5m) or $8 (1h) / read $0.20 per 1M tokens; Claude Sonnet 5.5 write $2.50 (5m) or $4 (1h) / read $0.10 per 1M tokens (UNVERIFIED conflict with model page showing $0.20); Claude Haiku 5.5 (<=100k) write $0.125 (5m) or $0.20 (1h) / read $0.01 per 1M tokens; Claude Haiku 5.5 (>100k) write $0.625 (5m) or $1 (1h) / read $0.05 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12
- Batch: 50% off input and output (not available with fast mode) — Claude Fable 5.2 $4 / $20; Claude Opus 5.5 $2 / $10; Claude Sonnet 5.5 $1 / $5; Claude Haiku 5.5 (<=100k) $0.05 / $0.25; Claude Haiku 5.5 (>100k) $0.25 / $1.25 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-12

## Google
- gemini-4-carbon (flagship): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- gemini-4-neon (mid): input $3.00 / output $15.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- gemini-4-hydrogen: input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- gemini-3.5-flash-lite (smallest): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Prompt caching: gemini-4-carbon read $0.20 (implicit only); gemini-4-neon read $0.15 (implicit only); gemini-4-hydrogen read $0.075 (implicit only); gemini-3.5-flash-lite read $0.03 plus $1.00 per 1M tokens per hour storage — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Batch: gemini-4-carbon input $2.00 / output $10.00 (batch cache $0.10) per 1M tokens; gemini-4-neon input $1.50 / output $7.50 (batch cache $0.075) per 1M tokens; gemini-4-hydrogen input $0.75 / output $3.75 (batch cache $0.0375) per 1M tokens; gemini-3.5-flash-lite input $0.15 / output $1.25 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-12
- Note: Gemini 4 caching is implicit only. From 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate (per the Google pricing page).

## Mistral
- Mistral Large 4 (flagship): input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-12
- Mistral Small 4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-12
- Ministral 3 (3B) (smallest): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-12
- Prompt caching: Mistral Large 4 read $0.07 per 1M tokens (write not listed / UNVERIFIED); Mistral Small 4 no cached-input price listed; Ministral 3 (3B) no cached price listed — https://docs.mistral.ai/inference/pricing — checked 2026-12-12
- Batch: UNVERIFIED (the pricing page has a Batch tab, but figures were not captured; do not assume 50%) — https://docs.mistral.ai/inference/pricing — checked 2026-12-12

## DeepSeek
- deepseek-flash (V4.1-Flash) (smallest): input $0.30 (peak cache miss) / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-12
- deepseek-v4-pro (flagship): input $1.32 (peak cache miss) / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-12
- Prompt caching: deepseek-flash write not listed (cache miss $0.30) / read (cache hit) $0.006 per 1M tokens; deepseek-v4-pro write not listed (cache miss $1.32) / read (cache hit) $0.044 per 1M tokens (off-peak is half of peak; peak hours are 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-12
- Batch: No batch tier is listed — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-12
- Note: Peak price is used as list price. DeepSeek has only two models, so there is no mid tier.

## Open-weight, hosted on Groq
- openai/gpt-oss-120b (flagship): input $0.15 / output $0.60 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-12
- openai/gpt-oss-20b (smallest): input $0.075 / output $0.30 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-12
- Prompt caching: write not listed / read 50% off input (openai/gpt-oss-120b $0.075 per 1M tokens; openai/gpt-oss-20b $0.0375 per 1M tokens) — https://console.groq.com/docs/prompt-caching — checked 2026-12-12
- Batch: 50% off input and output (openai/gpt-oss-120b $0.075 / $0.30 per 1M tokens; openai/gpt-oss-20b $0.0375 / $0.15 per 1M tokens) — https://console.groq.com/docs/batch — checked 2026-12-12
- Note: Llama 3.1 8B and Llama 3.3 70B are listed as Enterprise / Contact Sales on this page with no public price, so they are excluded. A Llama option on Together AI is also excluded because its price is unverified (add only if a verified price from docs.together.ai is supplied).

## Assumptions
- Meterline committed capacity = flat 20% off list price.
- All prices are list prices in USD per 1M tokens as of 2026-12-12.
- DeepSeek list prices use peak rates (01:00-04:00 and 06:00-10:00 UTC, Monday to Friday); off-peak rates are half of peak.
- Gemini 4 caching is implicit only; starting 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the base input rate.

## UNVERIFIED / needs manual check
- OpenAI gpt-6.3-astra batch pricing: UNVERIFIED (batch prices set to null in catalog).
- Anthropic Claude Sonnet 5.5 cache read price conflict: the Sonnet 5.5 model page shows $0.20 per 1M tokens, while the main pricing table shows $0.10 per 1M tokens. Using $0.10 per 1M tokens pending manual verification.
- Mistral batch pricing: the pricing page contains a Batch tab whose figures were not captured; batch prices are marked UNVERIFIED and must not be assumed to be 50% off.
- Mistral Large 4 list price ($0.70 input / $2.10 output): may have been a promotional price; confirm on https://docs.mistral.ai/inference/pricing.
- Groq discount stacking: Batch API and prompt caching are each 50% off, but whether those two discounts stack is UNVERIFIED.
- Together AI Llama pricing: excluded from catalog because no verified price from docs.together.ai has been supplied.
