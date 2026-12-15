import type { PricingProvider } from '../../data/pricing.ts';

export type LeverTaskType =
  | 'chat'
  | 'classification'
  | 'summarisation'
  | 'code'
  | 'rag'
  | 'agentic';

export type QualityRequirement = 'frontier' | 'good_enough' | 'cheapest';

export type CapabilityTier = 'frontier' | 'strong' | 'light' | 'basic';

export type LeverName = 'downgrade' | 'routing' | 'caching' | 'batch' | 'meterline';

export interface TierPlacement {
  tier: CapabilityTier;
  score: number | null;
  sourceUrl: string;
  checkedOn: string;
  benchmarkName: string;
  setting: string | null;
  sourced: boolean;
  judgment: boolean;
  note?: string;
}

export interface WorkloadLineInput {
  currentModelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: LeverTaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number;
  batchableShare: number;
}

export interface DowngradeOption {
  modelId: string;
  modelName: string;
  provider: PricingProvider;
  tier: CapabilityTier;
  monthlyCostUsd: number;
  monthlySavingUsd: number;
  tradeOff: string;
  tierSourced: boolean;
  tierSourceUrl: string;
}

export interface DowngradeLeverResult {
  lever: 'downgrade';
  applied: boolean;
  savingUsd: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  selectedModelId: string;
  recommendation: string;
  options: DowngradeOption[];
  reason: string;
}

export interface RoutingAllocation {
  modelId: string;
  requestsPerMonth: number;
  share: number;
  monthlyCostUsd: number;
}

export interface RoutingLeverResult {
  lever: 'routing';
  applied: boolean;
  savingUsd: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  splitUsed: number;
  allocations: RoutingAllocation[];
  reason: string;
}

export interface CachingLeverResult {
  lever: 'caching';
  applied: boolean;
  savingUsd: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  cacheWriteCostUsd: number;
  cacheReadSavingUsd: number;
  cachedModelIds: string[];
  reason: string;
}

export interface BatchLeverResult {
  lever: 'batch';
  applied: boolean;
  savingUsd: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  batchableShareApplied: number;
  reason: string;
}

export interface MeterlineLeverResult {
  lever: 'meterline';
  applied: boolean;
  savingUsd: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  discountRate: number;
  reason: string;
}

export interface LeverBreakdownItem {
  lever: LeverName;
  applied: boolean;
  savingUsd: number;
  costBeforeUsd: number;
  costAfterUsd: number;
  reason: string;
}

export interface LeverEngineResult {
  input: WorkloadLineInput;
  currentMonthlyCostUsd: number;
  optimisedMonthlyCostUsd: number;
  totalMonthlySavingUsd: number;
  totalAnnualSavingUsd: number;
  alreadyEfficient: boolean;
  downgrade: DowngradeLeverResult;
  routing: RoutingLeverResult;
  caching: CachingLeverResult;
  batch: BatchLeverResult;
  meterline: MeterlineLeverResult;
  leverBreakdown: LeverBreakdownItem[];
}
