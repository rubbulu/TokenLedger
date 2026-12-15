import { BENCHMARKS } from '../data/benchmarks.ts';
import { getCatalogModelById } from '../data/pricing.ts';
import { formatCurrency } from './format.ts';
import { tierFor } from './levers/index.ts';
import type {
  CapabilityTier,
  DowngradeOption,
  LeverEngineResult,
} from './levers/types.ts';

export const JUDGMENT_WARNING_NOTE =
  'Not independently benchmarked; test on your own data before switching.';

export interface EnrichedDowngradeOption extends DowngradeOption {
  priceSourceUrl: string;
  priceCheckedOn: string;
  benchmarkScore: number | null;
  benchmarkSetting: string | null;
  benchmarkName: string;
  benchmarkSourceUrl: string;
  benchmarkCheckedOn: string;
  benchmarkJudgment: boolean;
  benchmarkNote?: string;
}

export function formatCapabilityTierLabel(tier: CapabilityTier): string {
  switch (tier) {
    case 'frontier':
      return 'Frontier';
    case 'strong':
      return 'Strong';
    case 'light':
      return 'Light';
    case 'basic':
      return 'Basic';
  }
}

function getModelDisplayName(modelId: string): string {
  return getCatalogModelById(modelId)?.name ?? modelId;
}

/**
 * Builds a deterministic, single-sentence explanation from the lever engine's
 * breakdown (no LLM calls).
 */
export function buildLineReasonSentence(result: LeverEngineResult): string {
  const parts: string[] = [];

  if (result.downgrade.applied && result.downgrade.savingUsd > 0) {
    const targetName = getModelDisplayName(result.downgrade.selectedModelId);
    parts.push(
      `downgrading to ${targetName} saves ${formatCurrency(result.downgrade.savingUsd)}/mo`,
    );
  }

  if (result.routing.applied && result.routing.savingUsd > 0) {
    const easyAlloc = result.routing.allocations.find((a) => a.share < 1 && a.modelId !== result.input.currentModelId);
    const targetName = easyAlloc
      ? getModelDisplayName(easyAlloc.modelId)
      : 'a smaller model';
    parts.push(
      `routing ${(result.routing.splitUsed * 100).toFixed(0)}% of easy requests to ${targetName} saves ${formatCurrency(result.routing.savingUsd)}/mo`,
    );
  }

  if (result.caching.applied && result.caching.savingUsd > 0) {
    parts.push(
      `prompt caching saves ${formatCurrency(result.caching.savingUsd)}/mo`,
    );
  }

  if (result.batch.applied && result.batch.savingUsd > 0) {
    parts.push(
      `24-hour batch processing saves ${formatCurrency(result.batch.savingUsd)}/mo`,
    );
  }

  if (result.meterline.applied && result.meterline.savingUsd > 0) {
    parts.push(
      `Meterline's 20% committed discount saves ${formatCurrency(result.meterline.savingUsd)}/mo`,
    );
  }

  if (parts.length === 0) {
    const currentName = getModelDisplayName(result.input.currentModelId);
    return `Keeping ${currentName} is already lowest-cost under your quality, caching, and batch settings at ${formatCurrency(result.currentMonthlyCostUsd)}/mo.`;
  }

  const prefix = result.downgrade.applied
    ? ''
    : `Keeping ${getModelDisplayName(result.input.currentModelId)}, `;

  let joined: string;
  if (parts.length === 1) {
    joined = parts[0];
  } else if (parts.length === 2) {
    joined = `${parts[0]} and ${parts[1]}`;
  } else {
    joined = `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
  }

  const raw = `${prefix}${joined}.`;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/**
 * Collects unique active models in the line's recommendation whose BENCHMARKS
 * entry has judgment: true (including downgrade targets, kept current models,
 * or routing targets).
 */
export function getJudgmentFlaggedModelsForRecommendation(
  result: LeverEngineResult,
): string[] {
  const activeIds = new Set<string>();
  activeIds.add(result.downgrade.selectedModelId);

  if (result.routing.applied) {
    for (const allocation of result.routing.allocations) {
      if (allocation.requestsPerMonth > 0) {
        activeIds.add(allocation.modelId);
      }
    }
  }

  const flagged: string[] = [];
  for (const modelId of activeIds) {
    const benchmark = BENCHMARKS[modelId];
    if (benchmark?.judgment) {
      flagged.push(getModelDisplayName(modelId));
    }
  }
  return flagged;
}

export function getEnrichedTopOptions(
  result: LeverEngineResult,
): EnrichedDowngradeOption[] {
  return result.downgrade.options.map((option) => {
    const pricing = getCatalogModelById(option.modelId);
    const placement = tierFor(option.modelId, result.input.taskType);

    return {
      ...option,
      priceSourceUrl: pricing?.sourceUrl ?? option.tierSourceUrl,
      priceCheckedOn: pricing?.checkedOn ?? placement.checkedOn,
      benchmarkScore: placement.score,
      benchmarkSetting: placement.setting,
      benchmarkName: placement.benchmarkName,
      benchmarkSourceUrl: placement.sourceUrl,
      benchmarkCheckedOn: placement.checkedOn,
      benchmarkJudgment: placement.judgment,
      benchmarkNote: placement.note,
    };
  });
}
