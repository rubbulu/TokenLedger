# Tests

## Strategy

All financial math, catalog integrity, and schema constraints are verified deterministically using Vitest (`npm test`). No live network requests or LLM calls are invoked during tests.

## Test Suites

| File | Coverage | Status |
| :--- | :--- | :--- |
| `src/lib/__tests__/cost-engine.test.ts` | `PRICING_CATALOG` completeness (`sourceUrl` and `checkedOn` required on all 18 models, single-source-of-truth parity with `MODEL_CATALOG`), `WorkloadInputSchema` defaults & rejections, `calculateModelCost` exact token-to-USD arithmetic, Claude Haiku 5.5 `<=100k` vs `>100k` tier switching, `compareAllModels` ascending sort & delta math, `exportComparisonCsv` RFC-4180 escaping | Passing |

## CI Enforcement

`.github/workflows/ci.yml` executes on every push and pull request to `main`:
1. `npm run lint` (`tsc --noEmit`)
2. `npm test` (`vitest run`)
3. `npm run build` (`vite build`)
