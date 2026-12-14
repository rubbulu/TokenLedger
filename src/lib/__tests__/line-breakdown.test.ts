import { describe, expect, it } from 'vitest';
import { optimizeWorkloadLine } from '../levers';
import {
  JUDGMENT_WARNING_NOTE,
  buildLineReasonSentence,
  formatCapabilityTierLabel,
  getEnrichedTopOptions,
  getJudgmentFlaggedModelsForRecommendation,
} from '../line-breakdown';

describe('per-line breakdown helpers', () => {
  it('builds a deterministic single-sentence reason reflecting active levers', () => {
    const downgradedResult = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.6,
      batchableShare: 0.1,
    });

    const reason = buildLineReasonSentence(downgradedResult);
    expect(reason.length).toBeGreaterThan(20);
    expect(reason.endsWith('.')).toBe(true);
    expect(reason.split('. ').length).toBe(1);
    expect(reason.toLowerCase()).toContain('downgrading to');
    expect(reason.toLowerCase()).toContain('meterline');

    const routedResult = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-sol',
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 400,
      taskType: 'classification',
      qualityRequirement: 'frontier',
      repeatedPrefixShare: 0.5,
      batchableShare: 0.2,
    });
    const routedReason = buildLineReasonSentence(routedResult);
    expect(routedReason).toContain('Keeping gpt-6.2-sol');
    expect(routedReason.toLowerCase()).toContain('routing');
  });

  it('flags judgment-marked models across downgrade targets, kept models, and routing allocations', () => {
    // 1. Cheapest classification downgrades to ministral-3-3b / openai/gpt-oss-20b (judgment: true)
    const unscoredDowngrade = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 200_000,
      avgInputTokens: 500,
      avgOutputTokens: 20,
      taskType: 'classification',
      qualityRequirement: 'cheapest',
      repeatedPrefixShare: 0,
      batchableShare: 1,
    });

    const flaggedFromDowngrade =
      getJudgmentFlaggedModelsForRecommendation(unscoredDowngrade);
    expect(flaggedFromDowngrade.length).toBeGreaterThan(0);
    expect(JUDGMENT_WARNING_NOTE).toBe(
      'Not independently benchmarked; test on your own data before switching.',
    );

    // 2. Keeping openai/gpt-oss-120b routes easy traffic to openai/gpt-oss-20b (judgment: true)
    const routedToUnbenchmarked = optimizeWorkloadLine({
      currentModelId: 'openai/gpt-oss-120b',
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: 'classification',
      qualityRequirement: 'frontier',
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });
    expect(routedToUnbenchmarked.routing.applied).toBe(true);
    const flaggedFromRouting =
      getJudgmentFlaggedModelsForRecommendation(routedToUnbenchmarked);
    expect(flaggedFromRouting).toContain('openai/gpt-oss-20b');

    // 3. Purely benchmarked downgrade (gpt-6.2-astra -> claude-haiku-5.5 on good_enough? No, gemini-4-hydrogen/neon) has no judgment warning
    const cleanResult = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.6,
      batchableShare: 0.1,
    });
    expect(getJudgmentFlaggedModelsForRecommendation(cleanResult)).toEqual([]);
  });

  it('enriches top 3 downgrade options with price and benchmark source URLs and scores', () => {
    const result = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.6,
      batchableShare: 0.1,
    });

    const options = getEnrichedTopOptions(result);
    expect(options.length).toBe(3);

    for (const option of options) {
      expect(option.priceSourceUrl.startsWith('https://')).toBe(true);
      expect(option.benchmarkSourceUrl.startsWith('https://')).toBe(true);
      expect(option.tradeOff.length).toBeGreaterThan(0);
      expect(formatCapabilityTierLabel(option.tier)).toMatch(
        /^(Frontier|Strong|Light|Basic)$/,
      );
    }
  });
});
