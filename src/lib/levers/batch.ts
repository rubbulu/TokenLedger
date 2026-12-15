import { resolveEffectiveRates } from '../pricing.ts';
import { requireCatalogModel } from './helpers.ts';
import type {
  BatchLeverResult,
  CachingLeverResult,
  RoutingLeverResult,
  WorkloadLineInput,
} from './types.ts';

export function evaluateBatchLever(
  line: WorkloadLineInput,
  routingResult: RoutingLeverResult,
  cachingResult: CachingLeverResult,
): BatchLeverResult {
  const costBeforeUsd = cachingResult.costAfterUsd;

  if (line.batchableShare <= 0) {
    return {
      lever: 'batch',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      batchableShareApplied: 0,
      reason: 'Skipped because batchableShare is 0.',
    };
  }

  const clampedBatchShare = Math.min(1, Math.max(0, line.batchableShare));
  const clampedPrefixShare = Math.min(1, Math.max(0, line.repeatedPrefixShare));

  let totalSavingUsd = 0;
  const appliedModels: string[] = [];
  const skipReasons: string[] = [];

  for (const allocation of routingResult.allocations) {
    if (allocation.requestsPerMonth <= 0) {
      continue;
    }

    const model = requireCatalogModel(allocation.modelId);
    const effectiveRates = resolveEffectiveRates(model, line.avgInputTokens);

    if (effectiveRates.batchInput === null || effectiveRates.batchOutput === null) {
      skipReasons.push(
        `${model.name} has no verified batch price listed in the catalog.`,
      );
      continue;
    }

    const isCachedModel = cachingResult.cachedModelIds.includes(model.id);
    const batchCacheRead = model.batchCacheRead ?? null;

    if (isCachedModel && batchCacheRead === null) {
      skipReasons.push(
        `Batch skipped on ${model.name} because it cannot stack with prompt caching without a catalog batch cached-input price.`,
      );
      continue;
    }

    const batchableRequests = allocation.requestsPerMonth * clampedBatchShare;
    const batchableInputM = (batchableRequests * line.avgInputTokens) / 1_000_000;
    const batchableOutputM = (batchableRequests * line.avgOutputTokens) / 1_000_000;

    let remainingBatchableCostUsd: number;
    let batchedCostUsd: number;

    if (isCachedModel && batchCacheRead !== null && effectiveRates.cacheRead !== null) {
      const uncachedInputM = batchableInputM * (1 - clampedPrefixShare);
      const cachedInputM = batchableInputM * clampedPrefixShare;

      remainingBatchableCostUsd =
        uncachedInputM * effectiveRates.input +
        cachedInputM * effectiveRates.cacheRead +
        batchableOutputM * effectiveRates.output;

      batchedCostUsd =
        uncachedInputM * effectiveRates.batchInput +
        cachedInputM * batchCacheRead +
        batchableOutputM * effectiveRates.batchOutput;
    } else {
      remainingBatchableCostUsd =
        batchableInputM * effectiveRates.input +
        batchableOutputM * effectiveRates.output;

      batchedCostUsd =
        batchableInputM * effectiveRates.batchInput +
        batchableOutputM * effectiveRates.batchOutput;
    }

    const allocationSavingUsd = remainingBatchableCostUsd - batchedCostUsd;
    if (allocationSavingUsd <= 0) {
      skipReasons.push(
        `Batch pricing on ${model.name} does not reduce remaining cost.`,
      );
      continue;
    }

    totalSavingUsd += allocationSavingUsd;
    appliedModels.push(model.id);
  }

  if (appliedModels.length === 0 || totalSavingUsd <= 0) {
    return {
      lever: 'batch',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      batchableShareApplied: 0,
      reason:
        skipReasons.length > 0
          ? skipReasons.join(' ')
          : 'Batch pricing yields no savings for the remaining traffic.',
    };
  }

  const cappedSavingUsd = Math.min(costBeforeUsd, totalSavingUsd);
  const costAfterUsd = Math.max(0, costBeforeUsd - cappedSavingUsd);

  return {
    lever: 'batch',
    applied: true,
    savingUsd: costBeforeUsd - costAfterUsd,
    costBeforeUsd,
    costAfterUsd,
    batchableShareApplied: clampedBatchShare,
    reason: `Applies batch pricing to ${(clampedBatchShare * 100).toFixed(0)}% deferrable traffic on ${appliedModels.join(', ')}${skipReasons.length > 0 ? ` (${skipReasons.join(' ')})` : ''}.`,
  };
}
