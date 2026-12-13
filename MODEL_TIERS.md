# Model Tiers

TokenLedger decides which cheaper models are "good enough" using a published benchmark score, not the names providers give their models.

**Source:** Artificial Analysis Intelligence Index v5.0.2, read from https://artificialanalysis.ai/leaderboards/models on 2026-12-13.
Index overview: https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index
Methodology: https://artificialanalysis.ai/methodology/intelligence-benchmarking

The scores live in `src/data/benchmarks.ts` and the band logic in `src/lib/levers/tiers.ts`. Prices are not repeated here; see `PRICING_SOURCES.md`.

## Why scores and not provider names

Provider naming does not predict quality. Google's Gemini 4 Neon is a provider "mid" model but scores 62, above Anthropic's flagship Claude Opus 5.5 at 59. Mistral's flagship Mistral Large 4 scores 26. If tiers followed provider names, the tool would recommend downgrades that cost real quality, or miss cheaper models that are just as good.

## Scores and tiers

Bands (named constants in `tiers.ts`): Frontier is 59 or above, Strong is 45 to 58, Light is 20 to 44, Basic is below 20.

| Model | Score | Setting tested | Tier |
|---|---|---|---|
| claude-fable-5.2 | 65 | max | Frontier |
| gpt-6.3-astra | 64 | max | Frontier |
| gpt-6.2-astra | 62 | max | Frontier |
| gemini-4-neon | 62 | xhigh | Frontier |
| gemini-4-carbon | 60 | high | Frontier |
| claude-opus-5.5 | 59 | max | Frontier |
| gpt-6.2-sol | 57 | max | Strong |
| claude-sonnet-5.5 | 55 | max | Strong |
| gemini-4-hydrogen | 54 | xhigh | Strong |
| claude-haiku-5.5 | 37 | max | Light |
| deepseek-flash | 32 | max | Light |
| gpt-6-luna | 28 | max | Light |
| mistral-large-4 | 26 | high | Light |
| deepseek-v4-pro | 23 | snapshot 0813, max | Light (judgment, see below) |
| gemini-3.5-flash-lite | 12 | n/a | Basic |
| mistral-small-4 | 4 | reasoning variant | Basic |
| gpt-oss-120b | 4 | high | Basic |
| gpt-oss-20b | not benchmarked | n/a | Basic (judgment) |
| ministral-3-3b | not benchmarked | n/a | Basic (judgment) |

## What each quality requirement allows

| User's requirement | Models the downgrade lever may recommend |
|---|---|
| Must stay frontier | Frontier only |
| Good enough is fine | Strong or above |
| Cheapest that works | Light or above |
| Cheapest that works, for classification/extraction | Basic or above |

The same rule applies to chat, summarisation, code generation, RAG/Q&A and agentic tasks, except for the classification exception above.

## Where I had to use judgment

1. **Band cut-offs.** The top score at the time of checking was 65. I set Frontier at 59 (within 6 points of the top) so the leading models of the three biggest providers are all in one group. The 45 and 20 cut-offs separate models of clearly different strength. These numbers are my choice, not something the benchmark defines, and I chose Opus's 59 as the boundary on purpose.
2. **One general score for every task type.** Artificial Analysis does not publish a separate score per task type for all of these models. The index combines evaluations covering knowledge work, coding, agentic tasks and science, so I used it for code generation and agentic tasks too. The weakness is that a model that ranks lower overall might still be fine for one narrow task, and the other way around.
3. **Classification and extraction exception.** No public benchmark in this index tests classification or extraction directly. I allow basic-tier models for "cheapest that works" on these tasks because they are usually simple, well-defined jobs, but this is an assumption. The results page tells users to test on their own data.
4. **Models without a score.** gpt-oss-20b and ministral-3-3b have no score on the leaderboard. I placed them in Basic and flag them as unbenchmarked, and the results page must show that flag next to any recommendation.
5. **DeepSeek V4 Pro.** The leaderboard entry is snapshot 0813 and scores 23, while DeepSeek Flash tested on snapshot 1017 scores 32. DeepSeek's API name may point to a newer snapshot than the one tested, so I treat 23 as uncertain.
6. **Reasoning effort and tokens.** Scores were measured at high or maximum reasoning effort. Reasoning tokens are billed as output, and models can use very different numbers of tokens for the same task. The cost engine uses the token counts the user gives it, so a reasoning-heavy model may cost more than its per-token price suggests.
7. **Routing splits are assumptions.** The share of "easy" requests sent to a small model (classification 0.8, summarisation 0.6, chat 0.5, RAG 0.5, code 0.2, agentic 0.1) is not measured. I chose higher shares for simpler tasks, and I plan to revise them using real conversations with API users.
8. **A benchmark is not a guarantee.** The index measures general capability. It does not know the user's prompts, so every recommendation should be tested on their own data before switching.

## Limitations

- Scores change often. This file reflects 2026-12-13, index v5.0.2.
- The index is a third-party composite. I did not run any benchmarks myself.