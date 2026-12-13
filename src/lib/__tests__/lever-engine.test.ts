import { describe, expect, it } from 'vitest';
import { PRICING_CATALOG } from '../../data/pricing';
import {
  CACHE_WRITES_PER_PREFIX_PER_MONTH,
  METERLINE_DISCOUNT,
  ROUTING_SPLIT,
  evaluateBatchLever,
  evaluateCachingLever,
  evaluateDowngradeLever,
  evaluateMeterlineLever,
  evaluateRoutingLever,
  optimizeWorkloadLine,
} from '../levers';
import type { QualityRequirement, WorkloadLineInput } from '../levers/types';

describe('downgrade lever invariants across full PRICING_CATALOG', () => {
  const qualityRequirements: readonly QualityRequirement[] = [
    'frontier',
    'good_enough',
    'cheapest',
  ];

  it.each(qualityRequirements)(
    'never recommends a pricier model for any catalog model under "%s" quality',
    (qualityRequirement) => {
      for (const model of PRICING_CATALOG) {
        const result = evaluateDowngradeLever({
          currentModelId: model.id,
          requestsPerMonth: 100_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 500,
          taskType: 'chat',
          qualityRequirement,
          repeatedPrefixShare: 0,
          batchableShare: 0,
        });

        // 1. Every recommended option's monthly cost is <= the current model's cost
        for (const option of result.options) {
          expect(
            option.monthlyCostUsd,
            `${model.id} (${qualityRequirement}) recommended pricier ${option.modelId}`,
          ).toBeLessThanOrEqual(result.costBeforeUsd);
        }

        // 2. Downgrade saving is >= 0
        expect(result.savingUsd).toBeGreaterThanOrEqual(0);
        expect(result.costAfterUsd).toBeLessThanOrEqual(result.costBeforeUsd);

        // 3. If no cheaper qualifying model exists, saving is exactly 0 and recommendation is "keep current model"
        if (result.options.length === 0) {
          expect(result.savingUsd).toBe(0);
          expect(result.applied).toBe(false);
          expect(result.selectedModelId).toBe(model.id);
          expect(result.recommendation).toBe('keep current model');
        }
      }
    },
  );
});

describe('lever engine end-to-end and edge cases', () => {
  it('1. computes exact per-lever deltas on known lines with explicit arithmetic', () => {
    // Part A: Downgrade + Caching + Batch + Meterline on gpt-6.2-astra (frontier quality, classification)
    // - Current model: gpt-6.2-astra ($8.00/1M in, $40.00/1M out)
    // - Volume: 1,000,000 req/mo * 2,000 in = 2,000M in; * 500 out = 500M out
    // - Current monthly cost = (2000 * $8.00) + (500 * $40.00) = $16,000 + $20,000 = $36,000.00
    // - Cheapest frontier model (score >= 59): gemini-4-neon (score 62, $3.00/1M in, $15.00/1M out)
    //   Cost after downgrade = (2000 * $3.00) + (500 * $15.00) = $6,000 + $7,500 = $13,500.00
    //   Downgrade delta = $36,000.00 - $13,500.00 = $22,500.00
    // - Routing skipped because downgrade moved the line: delta = $0.00
    // - Caching on gemini-4-neon (implicit caching, no write fee, cacheRead $0.15):
    //   1,000M cached input * ($3.00 - $0.15) = $2,850.00 -> remaining = $10,650.00
    // - Batch on gemini-4-neon (batchableShare = 0.5 -> 500k req, stacked via batchCacheRead $0.075):
    //   uncached in 500M * ($3.00 - $1.50) = $750.00
    //   cached in 500M * ($0.15 - $0.075) = $37.50
    //   out 250M * ($15.00 - $7.50) = $1,875.00 -> Batch delta = $2,662.50 -> remaining = $7,987.50
    // - Meterline 20% off remaining $7,987.50:
    //   Meterline delta = $7,987.50 * 0.2 = $1,597.50 -> final = $6,390.00
    const downgradeLine: WorkloadLineInput = {
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 1_000_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: 'classification',
      qualityRequirement: 'frontier',
      repeatedPrefixShare: 0.5,
      batchableShare: 0.5,
    };

    const engineResult = optimizeWorkloadLine(downgradeLine);
    expect(engineResult.currentMonthlyCostUsd).toBeCloseTo(36_000, 6);
    expect(engineResult.downgrade.selectedModelId).toBe('gemini-4-neon');
    expect(engineResult.downgrade.savingUsd).toBeCloseTo(22_500, 6);
    expect(engineResult.routing.savingUsd).toBe(0);
    expect(engineResult.caching.savingUsd).toBeCloseTo(2_850, 6);
    expect(engineResult.batch.savingUsd).toBeCloseTo(2_662.5, 6);
    expect(engineResult.meterline.savingUsd).toBeCloseTo(1_597.5, 6);
    expect(engineResult.optimisedMonthlyCostUsd).toBeCloseTo(6_390, 6);

    // Part B: Routing + Caching + Batch + Meterline on gpt-6.2-sol (without downgrade)
    // - Baseline gpt-6.2-sol ($2.00/1M in, $10.00/1M out):
    //   2,000M in * $2.00 + 500M out * $10.00 = $4,000 + $5,000 = $9,000.00
    // - Routing (classification split = 0.8 -> 800k req to gpt-6-luna, 200k req on gpt-6.2-sol):
    //   gpt-6.2-sol (200k req) = 0.2 * $9,000 = $1,800.00
    //   gpt-6-luna (800k req = 1,600M in * $0.10 + 400M out * $0.50) = $160 + $200 = $360.00
    //   Cost after routing = $1,800 + $360 = $2,160.00 -> Routing delta = $9,000 - $2,160 = $6,840.00
    // - Caching (repeatedPrefixShare = 0.5 -> 1,000 prefix tokens/req, 720 writes/mo):
    //   sol read saving = (200,000 * 1,000 / 1e6) * ($2.00 - $0.10) = 200 * $1.90 = $380.00
    //   sol write cost = (1,000 / 1e6) * 720 * $2.50 = $1.80 -> sol net = $378.20
    //   luna read saving = (800,000 * 1,000 / 1e6) * ($0.10 - $0.01) = 800 * $0.09 = $72.00
    //   luna write cost = (1,000 / 1e6) * 720 * $0.125 = $0.09 -> luna net = $71.91
    //   Caching delta = $378.20 + $71.91 = $450.11 -> remaining = $2,160.00 - $450.11 = $1,709.89
    // - Batch (batchableShare = 0.4, stacked with caching via catalog batchCacheRead):
    //   sol batchable (80k req = 160M in, 40M out):
    //     uncached in 80M * ($2.00 - $1.00) = $80.00
    //     cached in 80M * ($0.10 - $0.05) = $4.00
    //     out 40M * ($10.00 - $5.00) = $200.00 -> sol batch delta = $284.00
    //   luna batchable (320k req = 640M in, 160M out):
    //     uncached in 320M * ($0.10 - $0.05) = $16.00
    //     cached in 320M * ($0.01 - $0.005) = $1.60
    //     out 160M * ($0.50 - $0.25) = $40.00 -> luna batch delta = $57.60
    //   Batch delta = $284.00 + $57.60 = $341.60 -> remaining = $1,709.89 - $341.60 = $1,368.29
    // - Meterline (20% off $1,368.29):
    //   Meterline delta = $1,368.29 * 0.2 = $273.658 -> final = $1,094.632
    const routingLine: WorkloadLineInput = {
      currentModelId: 'gpt-6.2-sol',
      requestsPerMonth: 1_000_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: 'classification',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.5,
      batchableShare: 0.4,
    };
    const noDowngradeStub = {
      lever: 'downgrade' as const,
      applied: false,
      savingUsd: 0,
      costBeforeUsd: 9_000,
      costAfterUsd: 9_000,
      selectedModelId: 'gpt-6.2-sol',
      recommendation: 'keep current model',
      options: [],
      reason: 'stubbed for routing math test',
    };

    expect(ROUTING_SPLIT.classification).toBe(0.8);
    expect(CACHE_WRITES_PER_PREFIX_PER_MONTH).toBe(720);
    expect(METERLINE_DISCOUNT).toBe(0.2);

    const routing = evaluateRoutingLever(routingLine, noDowngradeStub);
    expect(routing.savingUsd).toBeCloseTo(6_840, 6);

    const caching = evaluateCachingLever(routingLine, routing);
    expect(caching.savingUsd).toBeCloseTo(450.11, 6);

    const batch = evaluateBatchLever(routingLine, routing, caching);
    expect(batch.savingUsd).toBeCloseTo(341.60, 6);

    const meterline = evaluateMeterlineLever(batch.costAfterUsd);
    expect(meterline.savingUsd).toBeCloseTo(273.658, 6);
    expect(meterline.costAfterUsd).toBeCloseTo(1_094.632, 6);
  });

  it('2. ensures the sum of per-lever savings equals totalMonthlySavingUsd exactly', () => {
    const sampleLines: WorkloadLineInput[] = [
      {
        currentModelId: 'claude-opus-5.5',
        requestsPerMonth: 250_000,
        avgInputTokens: 3_500,
        avgOutputTokens: 700,
        taskType: 'code',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0.65,
        batchableShare: 0.35,
      },
      {
        currentModelId: 'gemini-4-carbon',
        requestsPerMonth: 400_000,
        avgInputTokens: 5_000,
        avgOutputTokens: 400,
        taskType: 'rag',
        qualityRequirement: 'frontier',
        repeatedPrefixShare: 0.75,
        batchableShare: 0.25,
      },
      {
        currentModelId: 'openai/gpt-oss-120b',
        requestsPerMonth: 500_000,
        avgInputTokens: 1_200,
        avgOutputTokens: 300,
        taskType: 'summarisation',
        qualityRequirement: 'frontier',
        repeatedPrefixShare: 0.5,
        batchableShare: 0.5,
      },
    ];

    for (const line of sampleLines) {
      const result = optimizeWorkloadLine(line);
      const sum = result.leverBreakdown.reduce((acc, item) => acc + item.savingUsd, 0);
      expect(sum).toBe(result.totalMonthlySavingUsd);
      expect(result.totalAnnualSavingUsd).toBeCloseTo(result.totalMonthlySavingUsd * 12, 8);
      expect(result.optimisedMonthlyCostUsd).toBeCloseTo(
        result.currentMonthlyCostUsd - result.totalMonthlySavingUsd,
        8,
      );
    }
  });

  it('3. DOUBLE-COUNTING TEST: a downgraded line gets no caching credit on the old model', () => {
    // gpt-6.2-astra has cacheRead = $0.40 ($7.60/1M caching discount -> $13,667.04 if computed on old model).
    // Under "cheapest" for chat, basic models are disallowed and downgrade moves this line to
    // claude-haiku-5.5 (light tier, $0.10/$0.50, cacheRead $0.01, cacheWrite $0.125).
    // Caching MUST run on claude-haiku-5.5 ($161.838), NOT on the old gpt-6.2-astra rates.
    const result = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 1_000_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: 'chat',
      qualityRequirement: 'cheapest',
      repeatedPrefixShare: 0.9,
      batchableShare: 0,
    });

    expect(result.downgrade.applied).toBe(true);
    expect(result.downgrade.selectedModelId).toBe('claude-haiku-5.5');
    expect(result.routing.applied).toBe(false);
    expect(result.routing.savingUsd).toBe(0);
    expect(result.caching.applied).toBe(true);
    expect(result.caching.cachedModelIds).toEqual(['claude-haiku-5.5']);
    expect(result.caching.savingUsd).toBeCloseTo(161.838, 6);
    expect(result.caching.savingUsd).toBeLessThan(result.downgrade.costAfterUsd);
  });

  it('4. ensures total savings never exceed current monthly cost across extreme inputs', () => {
    for (const model of PRICING_CATALOG) {
      const result = optimizeWorkloadLine({
        currentModelId: model.id,
        requestsPerMonth: 2_000_000,
        avgInputTokens: 120_000,
        avgOutputTokens: 4_000,
        taskType: 'classification',
        qualityRequirement: 'cheapest',
        repeatedPrefixShare: 1,
        batchableShare: 1,
      });

      expect(result.totalMonthlySavingUsd).toBeLessThanOrEqual(result.currentMonthlyCostUsd);
      expect(result.optimisedMonthlyCostUsd).toBeGreaterThanOrEqual(0);
    }
  });

  it('5. skips any lever that would increase cost and returns saving 0', () => {
    // Low-volume gpt-6.2-sol workload where cache write cost exceeds cache read savings:
    // Read saving: 100 req * 500 prefix tokens / 1M * ($2.00 - $0.10) = $0.095/mo
    // Write cost: 720 writes * 500 prefix tokens / 1M * $2.50 = $0.90/mo
    // Net caching saving would be -$0.805 -> skipped with savingUsd = 0.
    const lowVolumeLine: WorkloadLineInput = {
      currentModelId: 'gpt-6.2-sol',
      requestsPerMonth: 100,
      avgInputTokens: 1_000,
      avgOutputTokens: 100,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.5,
      batchableShare: 0,
    };

    const routing = evaluateRoutingLever(lowVolumeLine, {
      lever: 'downgrade',
      applied: false,
      savingUsd: 0,
      costBeforeUsd: 0.3,
      costAfterUsd: 0.3,
      selectedModelId: 'gpt-6.2-sol',
      recommendation: 'keep current model',
      options: [],
      reason: 'stub',
    });

    const caching = evaluateCachingLever(lowVolumeLine, routing);
    expect(caching.applied).toBe(false);
    expect(caching.savingUsd).toBe(0);
    expect(caching.costAfterUsd).toBe(caching.costBeforeUsd);

    // Also verify batch skips models without batch pricing (e.g. Mistral) without assuming 50%
    const mistralResult = optimizeWorkloadLine({
      currentModelId: 'mistral-small-4',
      requestsPerMonth: 50_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: 'classification',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.5,
      batchableShare: 1,
    });
    expect(mistralResult.batch.applied).toBe(false);
    expect(mistralResult.batch.savingUsd).toBe(0);
  });

  it('6. sets alreadyEfficient to true for a cheap workload and false for an expensive one', () => {
    const cheapWorkload = optimizeWorkloadLine({
      currentModelId: 'gpt-6-luna',
      requestsPerMonth: 10_000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: 'chat',
      qualityRequirement: 'cheapest',
      repeatedPrefixShare: 0.2,
      batchableShare: 0.2,
    });

    expect(cheapWorkload.totalMonthlySavingUsd).toBeLessThan(50);
    expect(cheapWorkload.alreadyEfficient).toBe(true);

    const expensiveWorkload = optimizeWorkloadLine({
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 500_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: 'chat',
      qualityRequirement: 'frontier',
      repeatedPrefixShare: 0.5,
      batchableShare: 0.5,
    });

    expect(expensiveWorkload.totalMonthlySavingUsd).toBeGreaterThanOrEqual(50);
    expect(expensiveWorkload.alreadyEfficient).toBe(false);
  });
});
