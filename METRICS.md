# Metrics

## Product & Engineering Metrics

### 1. Calculation Accuracy & Reliability (Tracked via CI)
- **Catalog Provenance**: 100% of models in `src/data/pricing.ts` enforced via Vitest to carry non-empty `sourceUrl` and `checkedOn` (`2026-12-12`).
- **Schema Integrity**: 100% of workload calculations gated by `WorkloadInputSchema` (Zod).
- **Test Pass Rate**: 100% pass rate on `src/lib/__tests__/cost-engine.test.ts` on every push to `main`.

### 2. Core User Workflow Metrics (Target)
- **Time-to-First-Comparison**: < 5 seconds using 1-click preset workloads (`Support Triage`, `Doc Extraction`, `PR Code Review`).
- **Baseline Re-selection Rate**: Users clicking alternative rows in `ComparisonTable` to evaluate tradeoffs across `Flagship`, `Mid`, and `Smallest` tiers.
- **CSV Export Completion**: Successful client-side RFC-4180 CSV downloads including provenance columns (`Source URL`, `Checked On`).

### 3. Planned Feature 3 Metrics (Natural-Language Intake)
- **Intake Parse Success Rate**: % of plain-English descriptions passing `WorkloadInputSchema` on first server-side Gemini call.
- **Fallback Recovery Rate**: 100% graceful transition to `WorkloadForm` when intake fails or times out.
