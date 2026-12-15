import { ModelPricingEntry, PRICING_CATALOG } from '../../data/pricing.ts';
import { calculateLineModelCost, requireCatalogModel } from './helpers.ts';
import type {
  DowngradeLeverResult,
  LeverTaskType,
  RoutingLeverResult,
  WorkloadLineInput,
} from './types.ts';

// NOTE: These per-task routing splits represent the assumed share of easy requests
// that can be routed to the smallest model of the same provider. These are
// starting assumptions that must be justified with task-level quality benchmarks.
export const ROUTING_SPLIT: Record<LeverTaskType, number> = {
  classification: 0.8,
  summarisation: 0.6,
  chat: 0.5,
  rag: 0.5,
  code: 0.2,
  agentic: 0.1,
};

function findSmallestProviderModel(
  line: WorkloadLineInput,
  currentModel: ModelPricingEntry,
): ModelPricingEntry | undefined {
  const sameProviderSmallest = PRICING_CATALOG.filter(
    (model) => model.provider === currentModel.provider && model.tier === 'smallest',
  );

  if (sameProviderSmallest.length === 0) {
    return undefined;
  }

  return sameProviderSmallest.sort(
    (a, b) =>
      calculateLineModelCost(line, a).monthlyTotalCostUsd -
      calculateLineModelCost(line, b).monthlyTotalCostUsd,
  )[0];
}

export function evaluateRoutingLever(
  line: WorkloadLineInput,
  downgradeResult: DowngradeLeverResult,
): RoutingLeverResult {
  const costBeforeUsd = downgradeResult.costAfterUsd;

  if (downgradeResult.applied) {
    return {
      lever: 'routing',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: downgradeResult.selectedModelId,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd,
        },
      ],
      reason: 'Skipped because the workload line was already moved by the downgrade lever.',
    };
  }

  const currentModel = requireCatalogModel(line.currentModelId);
  const smallestModel = findSmallestProviderModel(line, currentModel);

  if (!smallestModel || smallestModel.id === currentModel.id) {
    return {
      lever: 'routing',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: currentModel.id,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd,
        },
      ],
      reason: `${currentModel.name} is already the smallest model for ${currentModel.provider}.`,
    };
  }

  const easyShare = ROUTING_SPLIT[line.taskType];
  if (easyShare <= 0) {
    return {
      lever: 'routing',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: currentModel.id,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd,
        },
      ],
      reason: `No routing split configured for task type "${line.taskType}".`,
    };
  }

  const easyRequests = line.requestsPerMonth * easyShare;
  const primaryRequests = line.requestsPerMonth - easyRequests;
  const primaryShare = 1 - easyShare;

  const primaryCostUsd = calculateLineModelCost(
    line,
    currentModel,
    primaryRequests,
  ).monthlyTotalCostUsd;
  const easyCostUsd = calculateLineModelCost(
    line,
    smallestModel,
    easyRequests,
  ).monthlyTotalCostUsd;

  const costAfterUsd = primaryCostUsd + easyCostUsd;
  const savingUsd = costBeforeUsd - costAfterUsd;

  if (savingUsd <= 0) {
    return {
      lever: 'routing',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      splitUsed: 0,
      allocations: [
        {
          modelId: currentModel.id,
          requestsPerMonth: line.requestsPerMonth,
          share: 1,
          monthlyCostUsd: costBeforeUsd,
        },
      ],
      reason: `Routing to ${smallestModel.name} would not reduce cost for this workload.`,
    };
  }

  return {
    lever: 'routing',
    applied: true,
    savingUsd,
    costBeforeUsd,
    costAfterUsd,
    splitUsed: easyShare,
    allocations: [
      {
        modelId: currentModel.id,
        requestsPerMonth: primaryRequests,
        share: primaryShare,
        monthlyCostUsd: primaryCostUsd,
      },
      {
        modelId: smallestModel.id,
        requestsPerMonth: easyRequests,
        share: easyShare,
        monthlyCostUsd: easyCostUsd,
      },
    ],
    reason: `Routes ${(easyShare * 100).toFixed(0)}% of "${line.taskType}" requests to ${smallestModel.name} (${smallestModel.provider}) while keeping ${(primaryShare * 100).toFixed(0)}% on ${currentModel.name}.`,
  };
}
