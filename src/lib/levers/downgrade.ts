import { ModelPricingEntry, PRICING_CATALOG } from '../../data/pricing';
import { getModelTierPlacement } from '../../data/tiers';
import { calculateLineModelCost, requireCatalogModel } from './helpers';
import type {
  CapabilityTier,
  DowngradeLeverResult,
  DowngradeOption,
  QualityRequirement,
  WorkloadLineInput,
} from './types';

const ALLOWED_TIERS_BY_REQUIREMENT: Record<QualityRequirement, readonly CapabilityTier[]> = {
  frontier: ['frontier'],
  good_enough: ['frontier', 'strong'],
  cheapest: ['frontier', 'strong', 'small'],
};

function buildTradeOffSentence(
  currentModel: ModelPricingEntry,
  currentTier: CapabilityTier,
  candidateModel: ModelPricingEntry,
  candidateTier: CapabilityTier,
  monthlySavingUsd: number,
): string {
  const savingLabel = `$${monthlySavingUsd.toFixed(2)}/mo`;
  const providerClause =
    candidateModel.provider !== currentModel.provider
      ? `across providers (${currentModel.provider} to ${candidateModel.provider})`
      : `within ${candidateModel.provider}`;

  if (candidateTier === currentTier) {
    return `Moves ${providerClause} within the ${candidateTier} tier to save ${savingLabel}, requiring prompt and latency re-validation.`;
  }

  return `Steps down from ${currentTier} to ${candidateTier} tier ${providerClause} to save ${savingLabel}, trading headroom on complex edge cases for lower token rates.`;
}

export function evaluateDowngradeLever(line: WorkloadLineInput): DowngradeLeverResult {
  const currentModel = requireCatalogModel(line.currentModelId);
  const currentPlacement = getModelTierPlacement(line.taskType, currentModel.id);

  if (!currentPlacement) {
    throw new Error(`Missing tier placement for model ${currentModel.id} on task ${line.taskType}`);
  }

  const currentCostUsd = calculateLineModelCost(line, currentModel).monthlyTotalCostUsd;
  const allowedTiers = ALLOWED_TIERS_BY_REQUIREMENT[line.qualityRequirement];

  const cheaperOptions: DowngradeOption[] = [];

  for (const candidate of PRICING_CATALOG) {
    if (candidate.id === currentModel.id) {
      continue;
    }

    const placement = getModelTierPlacement(line.taskType, candidate.id);
    if (!placement || !allowedTiers.includes(placement.tier)) {
      continue;
    }

    const candidateCostUsd = calculateLineModelCost(line, candidate).monthlyTotalCostUsd;
    if (candidateCostUsd >= currentCostUsd) {
      continue;
    }

    const monthlySavingUsd = currentCostUsd - candidateCostUsd;
    cheaperOptions.push({
      modelId: candidate.id,
      modelName: candidate.name,
      provider: candidate.provider,
      tier: placement.tier,
      monthlyCostUsd: candidateCostUsd,
      monthlySavingUsd,
      tradeOff: buildTradeOffSentence(
        currentModel,
        currentPlacement.tier,
        candidate,
        placement.tier,
        monthlySavingUsd,
      ),
      tierSourced: placement.sourced,
      tierSourceUrl: placement.sourceUrl,
    });
  }

  cheaperOptions.sort((a, b) => {
    if (a.monthlyCostUsd !== b.monthlyCostUsd) {
      return a.monthlyCostUsd - b.monthlyCostUsd;
    }
    return a.modelId.localeCompare(b.modelId);
  });

  const topOptions = cheaperOptions.slice(0, 3);

  if (topOptions.length === 0) {
    return {
      lever: 'downgrade',
      applied: false,
      savingUsd: 0,
      costBeforeUsd: currentCostUsd,
      costAfterUsd: currentCostUsd,
      selectedModelId: currentModel.id,
      recommendation: 'keep current model',
      options: [],
      reason: `No model meeting the "${line.qualityRequirement}" quality requirement is cheaper than ${currentModel.name}.`,
    };
  }

  const bestOption = topOptions[0];

  return {
    lever: 'downgrade',
    applied: true,
    savingUsd: bestOption.monthlySavingUsd,
    costBeforeUsd: currentCostUsd,
    costAfterUsd: bestOption.monthlyCostUsd,
    selectedModelId: bestOption.modelId,
    recommendation: `switch to ${bestOption.modelId}`,
    options: topOptions,
    reason: `Switches workload to ${bestOption.modelName} (${bestOption.tier} tier), the lowest-cost model meeting "${line.qualityRequirement}" quality.`,
  };
}
