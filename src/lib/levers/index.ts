import { evaluateBatchLever } from './batch.ts';
import { evaluateCachingLever } from './caching.ts';
import { evaluateDowngradeLever } from './downgrade.ts';
import { METERLINE_DISCOUNT, evaluateMeterlineLever } from './meterline.ts';
import { evaluateRoutingLever } from './routing.ts';
import type {
  LeverBreakdownItem,
  LeverEngineResult,
  WorkloadLineInput,
} from './types.ts';

export { evaluateDowngradeLever } from './downgrade.ts';
export {
  BENCHMARK_TIER_THRESHOLDS,
  CLASSIFICATION_ALLOWS_BASIC,
  getAllowedTiers,
  scoreToTier,
  tierFor,
} from './tiers.ts';
export { ROUTING_SPLIT, evaluateRoutingLever } from './routing.ts';
export { CACHE_WRITES_PER_PREFIX_PER_MONTH, evaluateCachingLever } from './caching.ts';
export { evaluateBatchLever } from './batch.ts';
export { METERLINE_DISCOUNT, evaluateMeterlineLever } from './meterline.ts';
export * from './types.ts';

export const ALREADY_EFFICIENT_THRESHOLD_USD = 50;

export function optimizeWorkloadLine(line: WorkloadLineInput): LeverEngineResult {
  if (line.requestsPerMonth < 0 || !Number.isFinite(line.requestsPerMonth)) {
    throw new Error('requestsPerMonth must be a finite non-negative number.');
  }
  if (line.avgInputTokens < 0 || line.avgOutputTokens < 0) {
    throw new Error('Token counts must be non-negative.');
  }

  // 1. Downgrade
  const downgrade = evaluateDowngradeLever(line);

  // 2. Routing (skipped if downgrade moved the workload)
  const routing = evaluateRoutingLever(line, downgrade);

  // 3. Caching (only on model(s) remaining after steps 1-2)
  const caching = evaluateCachingLever(line, routing);

  // 4. Batch (only on deferrable share of remaining cost after steps 1-3)
  const batch = evaluateBatchLever(line, routing, caching);

  // 5. Meterline flat 20% committed capacity discount on remaining list cost
  const meterline = evaluateMeterlineLever(batch.costAfterUsd);

  const currentMonthlyCostUsd = downgrade.costBeforeUsd;

  const leverBreakdown: LeverBreakdownItem[] = [
    {
      lever: 'downgrade',
      applied: downgrade.applied,
      savingUsd: downgrade.savingUsd,
      costBeforeUsd: downgrade.costBeforeUsd,
      costAfterUsd: downgrade.costAfterUsd,
      reason: downgrade.reason,
    },
    {
      lever: 'routing',
      applied: routing.applied,
      savingUsd: routing.savingUsd,
      costBeforeUsd: routing.costBeforeUsd,
      costAfterUsd: routing.costAfterUsd,
      reason: routing.reason,
    },
    {
      lever: 'caching',
      applied: caching.applied,
      savingUsd: caching.savingUsd,
      costBeforeUsd: caching.costBeforeUsd,
      costAfterUsd: caching.costAfterUsd,
      reason: caching.reason,
    },
    {
      lever: 'batch',
      applied: batch.applied,
      savingUsd: batch.savingUsd,
      costBeforeUsd: batch.costBeforeUsd,
      costAfterUsd: batch.costAfterUsd,
      reason: batch.reason,
    },
    {
      lever: 'meterline',
      applied: meterline.applied,
      savingUsd: meterline.savingUsd,
      costBeforeUsd: meterline.costBeforeUsd,
      costAfterUsd: meterline.costAfterUsd,
      reason: meterline.reason,
    },
  ];

  const sumOfLeverSavings = leverBreakdown.reduce(
    (sum, item) => sum + item.savingUsd,
    0,
  );
  const totalMonthlySavingUsd = Math.min(currentMonthlyCostUsd, sumOfLeverSavings);
  const optimisedMonthlyCostUsd = Math.max(
    0,
    currentMonthlyCostUsd - totalMonthlySavingUsd,
  );
  const totalAnnualSavingUsd = totalMonthlySavingUsd * 12;
  const alreadyEfficient = totalMonthlySavingUsd < ALREADY_EFFICIENT_THRESHOLD_USD;

  return {
    input: line,
    currentMonthlyCostUsd,
    optimisedMonthlyCostUsd,
    totalMonthlySavingUsd,
    totalAnnualSavingUsd,
    alreadyEfficient,
    downgrade,
    routing,
    caching,
    batch,
    meterline,
    leverBreakdown,
  };
}
