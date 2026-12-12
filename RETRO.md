# Retrospective

## Pricing Catalog & Engine Alignment

### What Went Well
- Moving all verified pricing data into `src/data/pricing.ts` and wiring `src/lib/pricing.ts` directly to it prevents documentation-to-code drift.
- Modeling `null` for unlisted or unverified rates (such as Mistral batch pricing and DeepSeek batch pricing) prevents silent assumptions like assuming a 50% batch discount everywhere.
- Adding a Vitest assertion that checks `sourceUrl` and `checkedOn` on every catalog row turns pricing provenance into a CI-enforced invariant.

### Trade-offs & Decisions
- Represented `Claude Haiku 5.5` as a single catalog entry with a `longContext` threshold (`>100,000` input tokens) rather than two duplicate model IDs, keeping dropdown selection simple while still applying exact tiered rates.
- Excluded Llama 3.1 8B / 70B on Groq and Together AI Llama pricing because public list prices were not verified.
