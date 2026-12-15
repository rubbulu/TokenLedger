import {
  CatalogTier,
  METERLINE_COMMITTED_CAPACITY_DISCOUNT,
  ModelPricingEntry,
  PRICING_CATALOG,
  PRICING_CHECKED_ON,
  PricingProvider,
  getCatalogModelById,
} from '../data/pricing.ts';

export type { CatalogTier, ModelPricingEntry as ModelPricing, PricingProvider };

export enum TaskType {
  Classification = 'classification',
  Summarization = 'summarization',
  Extraction = 'extraction',
  SupportChat = 'support_chat',
  CodeGeneration = 'code_generation',
  Reasoning = 'reasoning',
}

export const MODEL_CATALOG = PRICING_CATALOG;
export const PRICING_SNAPSHOT_DATE = PRICING_CHECKED_ON;
export { METERLINE_COMMITTED_CAPACITY_DISCOUNT };

export function getModelById(id: string): ModelPricingEntry | undefined {
  return getCatalogModelById(id);
}

export interface EffectiveModelRates {
  input: number;
  output: number;
  cacheRead: number | null;
  cacheWrite: number | null;
  batchInput: number | null;
  batchOutput: number | null;
  usesLongContextTier: boolean;
}

export function resolveEffectiveRates(
  model: ModelPricingEntry,
  avgInputTokens: number,
): EffectiveModelRates {
  if (model.longContext && avgInputTokens > model.longContext.thresholdInputTokens) {
    return {
      input: model.longContext.input,
      output: model.longContext.output,
      cacheRead: model.longContext.cacheRead,
      cacheWrite: model.longContext.cacheWrite,
      batchInput: model.longContext.batchInput,
      batchOutput: model.longContext.batchOutput,
      usesLongContextTier: true,
    };
  }

  return {
    input: model.input,
    output: model.output,
    cacheRead: model.cacheRead,
    cacheWrite: model.cacheWrite,
    batchInput: model.batchInput,
    batchOutput: model.batchOutput,
    usesLongContextTier: false,
  };
}

export const TIER_LABELS: Record<CatalogTier, string> = {
  flagship: 'Flagship',
  mid: 'Mid',
  smallest: 'Smallest',
  unclassified: 'Standard',
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  [TaskType.Classification]: 'Classification & Routing',
  [TaskType.Summarization]: 'Summarization',
  [TaskType.Extraction]: 'Structured Extraction',
  [TaskType.SupportChat]: 'Customer Support Chat',
  [TaskType.CodeGeneration]: 'Code Generation',
  [TaskType.Reasoning]: 'Deep Reasoning & Analysis',
};
