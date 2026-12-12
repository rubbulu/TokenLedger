# Model Tiers

TokenLedger uses the exact tier designations from `PRICING_SOURCES.md` and `src/data/pricing.ts` (`CatalogTier`).

## 1. Flagship Tier (`flagship`)
- `gpt-6.2-astra` (OpenAI): $8.00 in / $40.00 out per 1M tokens
- `Claude Opus 5.5` (Anthropic): $4 in / $20 out per 1M tokens
- `gemini-4-carbon` (Google): $4.00 in / $20.00 out per 1M tokens
- `Mistral Large 4` (Mistral): $0.70 in / $2.10 out per 1M tokens (UNVERIFIED promo status)
- `deepseek-v4-pro` (DeepSeek): $1.32 in / $3.96 out per 1M tokens (peak list price)
- `openai/gpt-oss-120b` (Groq): $0.15 in / $0.60 out per 1M tokens

## 2. Mid Tier (`mid`)
- `gpt-6.2-sol` (OpenAI): $2.00 in / $10.00 out per 1M tokens
- `Claude Sonnet 5.5` (Anthropic): $2 in / $10 out per 1M tokens
- `gemini-4-neon` (Google): $3.00 in / $15.00 out per 1M tokens
- *Note*: DeepSeek has only two models (`deepseek-flash` and `deepseek-v4-pro`), so there is no DeepSeek mid tier.

## 3. Smallest Tier (`smallest`)
- `gpt-6-luna` (OpenAI): $0.10 in / $0.50 out per 1M tokens
- `Claude Haiku 5.5` (Anthropic): $0.10 in / $0.50 out (<=100k tokens); $0.50 in / $2.50 out (>100k tokens)
- `gemini-3.5-flash-lite` (Google): $0.30 in / $2.50 out per 1M tokens
- `Ministral 3 (3B)` (Mistral): $0.10 in / $0.10 out per 1M tokens
- `deepseek-flash` (V4.1-Flash) (DeepSeek): $0.30 in / $1.20 out per 1M tokens (peak list price)
- `openai/gpt-oss-20b` (Groq): $0.075 in / $0.30 out per 1M tokens

## 4. Unclassified Models (`unclassified`)
Models listed in `PRICING_SOURCES.md` without an explicit tier label are kept in `src/data/pricing.ts` as `unclassified` rather than guessing a tier:
- `Claude Fable 5.2` (Anthropic): $8 in / $40 out per 1M tokens
- `gemini-4-hydrogen` (Google): $1.50 in / $7.50 out per 1M tokens
- `Mistral Small 4` (Mistral): $0.15 in / $0.60 out per 1M tokens
