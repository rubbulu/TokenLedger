import { ModelPricingEntry, PRICING_CATALOG } from '../../data/pricing.ts';
import { ModelCostBreakdown, calculateModelCost } from '../cost-engine.ts';
import { TaskType } from '../pricing.ts';
import type { LeverTaskType, WorkloadLineInput } from './types.ts';

const LEVER_TO_PRICING_TASK: Record<LeverTaskType, TaskType> = {
  chat: TaskType.SupportChat,
  classification: TaskType.Classification,
  summarisation: TaskType.Summarization,
  code: TaskType.CodeGeneration,
  rag: TaskType.Extraction,
  agentic: TaskType.Reasoning,
};

export function requireCatalogModel(modelId: string): ModelPricingEntry {
  const model = PRICING_CATALOG.find((entry) => entry.id === modelId);
  if (!model) {
    throw new Error(`Unknown model ID in workload line: ${modelId}`);
  }
  return model;
}

export function calculateLineModelCost(
  line: WorkloadLineInput,
  model: ModelPricingEntry,
  requestsOverride?: number,
): ModelCostBreakdown {
  const requestsPerMonth = requestsOverride ?? line.requestsPerMonth;
  return calculateModelCost(
    {
      workloadName: `${line.taskType} (${model.id})`,
      taskType: LEVER_TO_PRICING_TASK[line.taskType],
      currentModelId: model.id,
      requestsPerDay: requestsPerMonth,
      avgInputTokens: line.avgInputTokens,
      avgOutputTokens: line.avgOutputTokens,
      daysPerMonth: 1,
    },
    model,
  );
}
