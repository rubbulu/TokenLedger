import { BENCHMARKS } from '../../data/benchmarks.ts';
import type {
  CapabilityTier,
  LeverTaskType,
  QualityRequirement,
  TierPlacement,
} from './types.ts';

export const BENCHMARK_TIER_THRESHOLDS = {
  frontier: 59,
  strong: 45,
  light: 20,
} as const;

// This is a judgment call: classification is simple enough that basic-tier models
// (including unscored basic models) are permitted when qualityRequirement is 'cheapest'.
export const CLASSIFICATION_ALLOWS_BASIC = true;

export function scoreToTier(score: number | null): {
  tier: CapabilityTier;
  judgment: boolean;
} {
  if (score === null) {
    return { tier: 'basic', judgment: true };
  }
  if (score >= BENCHMARK_TIER_THRESHOLDS.frontier) {
    return { tier: 'frontier', judgment: false };
  }
  if (score >= BENCHMARK_TIER_THRESHOLDS.strong) {
    return { tier: 'strong', judgment: false };
  }
  if (score >= BENCHMARK_TIER_THRESHOLDS.light) {
    return { tier: 'light', judgment: false };
  }
  return { tier: 'basic', judgment: false };
}

export function tierFor(
  modelId: string,
  _taskType?: LeverTaskType,
): TierPlacement {
  const benchmark = BENCHMARKS[modelId];
  if (!benchmark) {
    throw new Error(`Missing benchmark entry for model ID: ${modelId}`);
  }

  const derived = scoreToTier(benchmark.score);

  return {
    tier: derived.tier,
    score: benchmark.score,
    sourceUrl: benchmark.sourceUrl,
    checkedOn: benchmark.checkedOn,
    benchmarkName: benchmark.benchmarkName,
    setting: benchmark.setting,
    sourced: benchmark.score !== null,
    judgment: benchmark.judgment || derived.judgment,
    note: benchmark.note,
  };
}

export function getAllowedTiers(
  qualityRequirement: QualityRequirement,
  taskType: LeverTaskType,
): readonly CapabilityTier[] {
  if (qualityRequirement === 'frontier') {
    return ['frontier'];
  }
  if (qualityRequirement === 'good_enough') {
    return ['frontier', 'strong'];
  }
  if (taskType === 'classification' && CLASSIFICATION_ALLOWS_BASIC) {
    return ['frontier', 'strong', 'light', 'basic'];
  }
  return ['frontier', 'strong', 'light'];
}
