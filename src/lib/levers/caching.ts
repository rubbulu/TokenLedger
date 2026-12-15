import { resolveEffectiveRates } from '../pricing.ts';
import { requireCatalogModel } from './helpers.ts';
import type {
  CachingLeverResult,
  RoutingLeverResult,
  WorkloadLineInput,
} from './types.ts';

// Assumption: A cache write is charged only when the cache window expires and the
// repeated prefix is refreshed (~24 times per day across 30 days = 720 writes per
// active prefix per month), not on every individual request.
export const CACHE_WRITES_PER_PREFIX_PER_MONTH = 720;

export function evaluateCachingLever(
  line: WorkloadLineInput,
  routingResult: RoutingLeverResult,
): CachingLeverResult {
  const costBeforeUsd = routingResult.costAfterUsd;

  if (line.repeatedPrefixShare <= 0) {
    return {
      lever: 'caching',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      cacheWriteCostUsd: 0,
      cacheReadSavingUsd: 0,
      cachedModelIds: [],
      reason: 'Skipped because repeatedPrefixShare is 0.',
    };
  }

  const clampedPrefixShare = Math.min(1, Math.max(0, line.repeatedPrefixShare));
  const prefixTokensPerRequest = line.avgInputTokens * clampedPrefixShare;

  let totalReadSavingUsd = 0;
  let totalWriteCostUsd = 0;
  const cachedModelIds: string[] = [];
  const skipReasons: string[] = [];

  for (const allocation of routingResult.allocations) {
    if (allocation.requestsPerMonth <= 0) {
      continue;
    }

    const model = requireCatalogModel(allocation.modelId);
    const effectiveRates = resolveEffectiveRates(model, line.avgInputTokens);

    if (model.provider === 'Groq') {
      skipReasons.push(
        `${model.name} prompt caching discount interaction is UNVERIFIED on Groq.`,
      );
      continue;
    }

    if (effectiveRates.cacheRead === null) {
      skipReasons.push(`${model.name} has no cacheRead price listed in the catalog.`);
      continue;
    }

    const cachedTokensMonth = allocation.requestsPerMonth * prefixTokensPerRequest;
    const readSavingUsd =
      (cachedTokensMonth / 1_000_000) * (effectiveRates.input - effectiveRates.cacheRead);

    const writeCostUsd =
      effectiveRates.cacheWrite !== null
        ? (prefixTokensPerRequest / 1_000_000) *
          CACHE_WRITES_PER_PREFIX_PER_MONTH *
          effectiveRates.cacheWrite
        : 0;

    const netAllocationSavingUsd = readSavingUsd - writeCostUsd;
    if (netAllocationSavingUsd <= 0) {
      skipReasons.push(
        `${model.name} cache write cost ($${writeCostUsd.toFixed(2)}/mo) exceeds cache read savings ($${readSavingUsd.toFixed(2)}/mo).`,
      );
      continue;
    }

    totalReadSavingUsd += readSavingUsd;
    totalWriteCostUsd += writeCostUsd;
    cachedModelIds.push(model.id);
  }

  const netSavingUsd = totalReadSavingUsd - totalWriteCostUsd;

  if (cachedModelIds.length === 0 || netSavingUsd <= 0) {
    return {
      lever: 'caching',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      cacheWriteCostUsd: 0,
      cacheReadSavingUsd: 0,
      cachedModelIds: [],
      reason:
        skipReasons.length > 0
          ? skipReasons.join(' ')
          : 'Prompt caching yields no net savings for the remaining model(s).',
    };
  }

  const costAfterUsd = Math.max(0, costBeforeUsd - netSavingUsd);
  const actualSavingUsd = costBeforeUsd - costAfterUsd;

  return {
    lever: 'caching',
    applied: true,
    savingUsd: actualSavingUsd,
    costBeforeUsd,
    costAfterUsd,
    cacheWriteCostUsd: totalWriteCostUsd,
    cacheReadSavingUsd: totalReadSavingUsd,
    cachedModelIds,
    reason: `Applies prompt caching on ${(clampedPrefixShare * 100).toFixed(0)}% repeated prefix across ${cachedModelIds.join(', ')}${skipReasons.length > 0 ? ` (${skipReasons.join(' ')})` : ''}.`,
  };
}
