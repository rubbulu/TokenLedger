# Architecture

## Overview

TokenLedger separates deterministic financial calculation from any future LLM-based natural-language intake. All pricing data originates in a single typed catalog (`src/data/pricing.ts`) matched line-for-line against `PRICING_SOURCES.md`.

## Runtime & Stack Notes

- **Workspace Runtime**: React 19 + TypeScript + Tailwind CSS v4 bundled with Vite (port 3000 in AI Studio preview, deployable as a static/SPA build or behind an Express/Vercel serverless API layer).
- **Portability**: Domain logic under `src/data/` and `src/lib/` has zero DOM or framework dependencies and can execute unchanged in Node.js, Vitest, Express routes, or Next.js Route Handlers.

## Module Boundaries

```
src/
├── data/
│   └── pricing.ts        # Single source of truth: 18 verified models, sourceUrl, checkedOn (2026-12-12)
├── lib/
│   ├── pricing.ts        # Re-exports PRICING_CATALOG + effective rate resolver (e.g. Haiku >100k tier)
│   ├── schema.ts         # Zod validation schema (WorkloadInputSchema) & presets
│   ├── cost-engine.ts    # Pure cost math, model sorting, delta math, CSV exporter
│   ├── format.ts         # Exact rate & currency formatters
│   └── __tests__/
│       └── cost-engine.test.ts
├── components/
│   ├── WorkloadForm.tsx      # Controlled form with preset switcher & inline Zod errors
│   └── ComparisonTable.tsx   # Tier-filtered, searchable model comparison grid
└── App.tsx                   # Top-level state, validation pipeline, KPI strip & reference sections
```

## Security & Secret Boundaries

- Current build makes **no** network calls and stores **no** API keys or credentials in client code or `.env`.
- Upcoming natural-language workload intake will isolate `@google/genai` calls strictly to a server-side endpoint (`POST /api/intake`) reading `process.env.GEMINI_API_KEY`, returning Zod-validated `WorkloadInput` JSON with an automatic fallback to `WorkloadForm`.
