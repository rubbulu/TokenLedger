import {
  EffectiveModelRates,
  MODEL_CATALOG,
  ModelPricing,
  TIER_LABELS,
  getModelById,
  resolveEffectiveRates,
} from './pricing.ts';
import { WorkloadFormInput, WorkloadInput, WorkloadInputSchema } from './schema.ts';

export interface ModelCostBreakdown {
  model: ModelPricing;
  effectiveRates: EffectiveModelRates;
  monthlyRequests: number;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  monthlyInputCostUsd: number;
  monthlyOutputCostUsd: number;
  monthlyTotalCostUsd: number;
  dailyCostUsd: number;
  annualCostUsd: number;
  costPer1kRequestsUsd: number;
}

export interface ModelComparisonRow extends ModelCostBreakdown {
  isCurrentModel: boolean;
  monthlyDeltaUsd: number;
  annualDeltaUsd: number;
  percentDelta: number;
}

export interface CostComparisonResult {
  input: WorkloadInput;
  baseline: ModelCostBreakdown;
  comparisons: ModelComparisonRow[];
  lowestCostModel: ModelComparisonRow;
  maxAnnualSavingsUsd: number;
}

export function calculateModelCost(
  input: WorkloadInput,
  model: ModelPricing,
): ModelCostBreakdown {
  const effectiveRates = resolveEffectiveRates(model, input.avgInputTokens);
  const monthlyRequests = input.requestsPerDay * input.daysPerMonth;
  const monthlyInputTokens = monthlyRequests * input.avgInputTokens;
  const monthlyOutputTokens = monthlyRequests * input.avgOutputTokens;

  const monthlyInputCostUsd = (monthlyInputTokens / 1_000_000) * effectiveRates.input;
  const monthlyOutputCostUsd = (monthlyOutputTokens / 1_000_000) * effectiveRates.output;
  const monthlyTotalCostUsd = monthlyInputCostUsd + monthlyOutputCostUsd;

  const dailyCostUsd = monthlyTotalCostUsd / input.daysPerMonth;
  const annualCostUsd = monthlyTotalCostUsd * 12;
  const costPer1kRequestsUsd = (monthlyTotalCostUsd / monthlyRequests) * 1_000;

  return {
    model,
    effectiveRates,
    monthlyRequests,
    monthlyInputTokens,
    monthlyOutputTokens,
    monthlyInputCostUsd,
    monthlyOutputCostUsd,
    monthlyTotalCostUsd,
    dailyCostUsd,
    annualCostUsd,
    costPer1kRequestsUsd,
  };
}

export function compareAllModels(rawInput: WorkloadFormInput): CostComparisonResult {
  const input = WorkloadInputSchema.parse(rawInput);
  const currentModel = getModelById(input.currentModelId);

  if (!currentModel) {
    throw new Error(`Unknown model ID: ${input.currentModelId}`);
  }

  const baseline = calculateModelCost(input, currentModel);

  const comparisons: ModelComparisonRow[] = MODEL_CATALOG.map((model) => {
    const breakdown = calculateModelCost(input, model);
    const monthlyDeltaUsd = breakdown.monthlyTotalCostUsd - baseline.monthlyTotalCostUsd;
    const annualDeltaUsd = monthlyDeltaUsd * 12;
    const percentDelta =
      baseline.monthlyTotalCostUsd > 0
        ? (monthlyDeltaUsd / baseline.monthlyTotalCostUsd) * 100
        : 0;

    return {
      ...breakdown,
      isCurrentModel: model.id === currentModel.id,
      monthlyDeltaUsd,
      annualDeltaUsd,
      percentDelta,
    };
  }).sort((a, b) => a.monthlyTotalCostUsd - b.monthlyTotalCostUsd);

  const lowestCostModel = comparisons[0];
  const maxAnnualSavingsUsd = Math.max(
    0,
    baseline.annualCostUsd - lowestCostModel.annualCostUsd,
  );

  return {
    input,
    baseline,
    comparisons,
    lowestCostModel,
    maxAnnualSavingsUsd,
  };
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportComparisonCsv(result: CostComparisonResult): string {
  const headers = [
    'Workload',
    'Model ID',
    'Model',
    'Provider',
    'Tier',
    'Current Baseline',
    'Input Rate / 1M (USD)',
    'Output Rate / 1M (USD)',
    'Cache Read / 1M (USD)',
    'Batch Input / 1M (USD)',
    'Batch Output / 1M (USD)',
    'Monthly Input Cost (USD)',
    'Monthly Output Cost (USD)',
    'Monthly Total Cost (USD)',
    'Annual Cost (USD)',
    'Cost per 1k Requests (USD)',
    'Monthly Delta vs Baseline (USD)',
    'Delta (%)',
    'Source URL',
    'Checked On',
  ];

  const rows = result.comparisons.map((row) => [
    result.input.workloadName,
    row.model.id,
    row.model.name,
    row.model.provider,
    TIER_LABELS[row.model.tier],
    row.isCurrentModel ? 'Yes' : 'No',
    row.effectiveRates.input,
    row.effectiveRates.output,
    row.effectiveRates.cacheRead ?? 'UNVERIFIED / Not listed',
    row.effectiveRates.batchInput ?? 'UNVERIFIED / Not listed',
    row.effectiveRates.batchOutput ?? 'UNVERIFIED / Not listed',
    row.monthlyInputCostUsd.toFixed(2),
    row.monthlyOutputCostUsd.toFixed(2),
    row.monthlyTotalCostUsd.toFixed(2),
    row.annualCostUsd.toFixed(2),
    row.costPer1kRequestsUsd.toFixed(4),
    row.monthlyDeltaUsd.toFixed(2),
    row.percentDelta.toFixed(1),
    row.model.sourceUrl,
    row.model.checkedOn,
  ]);

  return [headers, ...rows]
    .map((line) => line.map(escapeCsvCell).join(','))
    .join('\n');
}
