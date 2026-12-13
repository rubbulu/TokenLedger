import { PRICING_CATALOG } from './pricing';
import type { CapabilityTier, LeverTaskType, TierPlacement } from '../lib/levers/types';

// NOTE: All tier placements below are temporary mappings derived solely from each
// provider's own flagship / mid / smallest naming (and relative list price tier for
// unclassified models). Replace every `sourced: false` and `sourceUrl: "NEEDS SOURCE"`
// with real benchmark or evaluation sources before publishing tier claims.

const TASK_TYPES: readonly LeverTaskType[] = [
  'chat',
  'classification',
  'summarisation',
  'code',
  'rag',
  'agentic',
];

const TEMPORARY_PROVIDER_TIER_MAP: Record<string, CapabilityTier> = {
  // OpenAI
  'gpt-6.3-astra': 'frontier',
  'gpt-6.2-astra': 'frontier',
  'gpt-6.2-sol': 'strong',
  'gpt-6-luna': 'small',

  // Anthropic
  'claude-fable-5.2': 'frontier',
  'claude-opus-5.5': 'frontier',
  'claude-sonnet-5.5': 'strong',
  'claude-haiku-5.5': 'small',

  // Google
  'gemini-4-carbon': 'frontier',
  'gemini-4-neon': 'strong',
  'gemini-4-hydrogen': 'strong',
  'gemini-3.5-flash-lite': 'small',

  // Mistral
  'mistral-large-4': 'frontier',
  'mistral-small-4': 'strong',
  'ministral-3-3b': 'small',

  // DeepSeek
  'deepseek-v4-pro': 'frontier',
  'deepseek-flash': 'small',

  // Groq
  'openai/gpt-oss-120b': 'frontier',
  'openai/gpt-oss-20b': 'small',
};

function buildTaskTierPlacements(): Record<string, TierPlacement> {
  const placements: Record<string, TierPlacement> = {};
  for (const model of PRICING_CATALOG) {
    const mappedTier: CapabilityTier =
      TEMPORARY_PROVIDER_TIER_MAP[model.id] ??
      (model.tier === 'flagship'
        ? 'frontier'
        : model.tier === 'mid'
          ? 'strong'
          : model.tier === 'smallest'
            ? 'small'
            : 'strong');

    placements[model.id] = {
      tier: mappedTier,
      sourceUrl: 'NEEDS SOURCE',
      sourced: false,
    };
  }
  return placements;
}

export const MODEL_TASK_TIERS: Record<LeverTaskType, Record<string, TierPlacement>> = {
  chat: buildTaskTierPlacements(),
  classification: buildTaskTierPlacements(),
  summarisation: buildTaskTierPlacements(),
  code: buildTaskTierPlacements(),
  rag: buildTaskTierPlacements(),
  agentic: buildTaskTierPlacements(),
};

export const SUPPORTED_LEVER_TASK_TYPES: readonly LeverTaskType[] = TASK_TYPES;

export function getModelTierPlacement(
  taskType: LeverTaskType,
  modelId: string,
): TierPlacement | undefined {
  return MODEL_TASK_TIERS[taskType]?.[modelId];
}
