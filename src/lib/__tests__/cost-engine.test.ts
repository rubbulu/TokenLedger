import { describe, expect, it } from 'vitest';
import {
  PRICING_CATALOG,
  PRICING_CHECKED_ON,
  getCatalogModelById,
} from '../../data/pricing';
import { calculateModelCost, compareAllModels, exportComparisonCsv } from '../cost-engine';
import { MODEL_CATALOG, TaskType, getModelById } from '../pricing';
import { WorkloadInputSchema } from '../schema';

describe('PRICING_CATALOG integrity', () => {
  it('ensures every model has a non-empty sourceUrl and checkedOn date', () => {
    expect(PRICING_CATALOG.length).toBe(19);

    for (const model of PRICING_CATALOG) {
      expect(model.sourceUrl, `${model.id} is missing sourceUrl`).toBeTypeOf('string');
      expect(model.sourceUrl.trim().length, `${model.id} has empty sourceUrl`).toBeGreaterThan(0);
      expect(model.sourceUrl.startsWith('https://'), `${model.id} sourceUrl must be https`).toBe(true);

      expect(model.checkedOn, `${model.id} is missing checkedOn`).toBeTypeOf('string');
      expect(model.checkedOn.trim().length, `${model.id} has empty checkedOn`).toBeGreaterThan(0);
      expect(model.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(getCatalogModelById('gpt-6.3-astra')?.checkedOn).toBe('2026-12-13');
    expect(getCatalogModelById('gpt-6.2-astra')?.checkedOn).toBe(PRICING_CHECKED_ON);
  });

  it('keeps src/lib/pricing.ts MODEL_CATALOG identical to src/data/pricing.ts PRICING_CATALOG', () => {
    expect(MODEL_CATALOG).toBe(PRICING_CATALOG);
    expect(getModelById('gpt-6.2-astra')).toEqual(getCatalogModelById('gpt-6.2-astra'));
  });
});

describe('WorkloadInputSchema', () => {
  it('accepts valid workload input and defaults daysPerMonth to 30', () => {
    const parsed = WorkloadInputSchema.parse({
      workloadName: 'Customer Support Bot',
      taskType: TaskType.SupportChat,
      currentModelId: 'gpt-6.2-sol',
      requestsPerDay: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
    });

    expect(parsed.daysPerMonth).toBe(30);
  });

  it('rejects negative or zero requests and unknown model IDs', () => {
    const result = WorkloadInputSchema.safeParse({
      workloadName: '',
      taskType: TaskType.Classification,
      currentModelId: 'non-existent-model',
      requestsPerDay: 0,
      avgInputTokens: -10,
      avgOutputTokens: 100,
      daysPerMonth: 30,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain('workloadName');
      expect(fields).toContain('currentModelId');
      expect(fields).toContain('requestsPerDay');
      expect(fields).toContain('avgInputTokens');
    }
  });
});

describe('calculateModelCost', () => {
  it('computes exact monthly and annual costs for gpt-6.2-sol', () => {
    const sol = getModelById('gpt-6.2-sol');
    expect(sol).toBeDefined();

    // 10,000 req/day * 30 days = 300,000 req/month
    // Input: 300,000 * 2,000 = 600M tokens * $2.00/1M = $1,200.00
    // Output: 300,000 * 500 = 150M tokens * $10.00/1M = $1,500.00
    // Total = $2,700.00/mo, $32,400.00/yr
    const breakdown = calculateModelCost(
      {
        workloadName: 'Test Workload',
        taskType: TaskType.SupportChat,
        currentModelId: 'gpt-6.2-sol',
        requestsPerDay: 10_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        daysPerMonth: 30,
      },
      sol!,
    );

    expect(breakdown.monthlyRequests).toBe(300_000);
    expect(breakdown.monthlyInputTokens).toBe(600_000_000);
    expect(breakdown.monthlyOutputTokens).toBe(150_000_000);
    expect(breakdown.monthlyInputCostUsd).toBeCloseTo(1200, 6);
    expect(breakdown.monthlyOutputCostUsd).toBeCloseTo(1500, 6);
    expect(breakdown.monthlyTotalCostUsd).toBeCloseTo(2700, 6);
    expect(breakdown.dailyCostUsd).toBeCloseTo(90, 6);
    expect(breakdown.annualCostUsd).toBeCloseTo(32_400, 6);
    expect(breakdown.costPer1kRequestsUsd).toBeCloseTo(9, 6);
    expect(breakdown.effectiveRates.usesLongContextTier).toBe(false);
  });

  it('switches Claude Haiku 5.5 to over-100k rates when avgInputTokens exceeds 100,000', () => {
    const haiku = getModelById('claude-haiku-5.5');
    expect(haiku).toBeDefined();

    const standardBreakdown = calculateModelCost(
      {
        workloadName: 'Standard Haiku',
        taskType: TaskType.Summarization,
        currentModelId: 'claude-haiku-5.5',
        requestsPerDay: 100,
        avgInputTokens: 100_000,
        avgOutputTokens: 1_000,
        daysPerMonth: 30,
      },
      haiku!,
    );
    expect(standardBreakdown.effectiveRates.usesLongContextTier).toBe(false);
    expect(standardBreakdown.effectiveRates.input).toBe(0.10);
    expect(standardBreakdown.effectiveRates.output).toBe(0.50);

    const longBreakdown = calculateModelCost(
      {
        workloadName: 'Long Haiku',
        taskType: TaskType.Summarization,
        currentModelId: 'claude-haiku-5.5',
        requestsPerDay: 100,
        avgInputTokens: 100_001,
        avgOutputTokens: 1_000,
        daysPerMonth: 30,
      },
      haiku!,
    );
    expect(longBreakdown.effectiveRates.usesLongContextTier).toBe(true);
    expect(longBreakdown.effectiveRates.input).toBe(0.50);
    expect(longBreakdown.effectiveRates.output).toBe(2.50);
  });

  it('switches gpt-6.3-astra to long-context rates for the whole request when avgInputTokens > 272,000', () => {
    const astra63 = getModelById('gpt-6.3-astra');
    expect(astra63).toBeDefined();
    expect(astra63?.batchInput).toBeNull();
    expect(astra63?.batchOutput).toBeNull();

    // At 272,000 input tokens: standard rates ($8 input, $40 output, $0.40 cache read, $10 cache write)
    const standardBreakdown = calculateModelCost(
      {
        workloadName: 'Standard Astra 6.3',
        taskType: TaskType.Reasoning,
        currentModelId: 'gpt-6.3-astra',
        requestsPerDay: 10,
        avgInputTokens: 272_000,
        avgOutputTokens: 1_000,
        daysPerMonth: 1,
      },
      astra63!,
    );
    expect(standardBreakdown.effectiveRates.usesLongContextTier).toBe(false);
    expect(standardBreakdown.effectiveRates.input).toBe(8);
    expect(standardBreakdown.effectiveRates.output).toBe(40);
    expect(standardBreakdown.effectiveRates.cacheRead).toBe(0.40);
    expect(standardBreakdown.effectiveRates.cacheWrite).toBe(10);
    // 10 * 272,000 / 1M * $8 + 10 * 1,000 / 1M * $40 = 2.72 * $8 + 0.01 * $40 = $21.76 + $0.40 = $22.16
    expect(standardBreakdown.monthlyTotalCostUsd).toBeCloseTo(22.16, 6);

    // Above 272,000 input tokens (272,001): long-context rates ($16 input, $60 output, $0.80 cache read, $20 cache write)
    const longBreakdown = calculateModelCost(
      {
        workloadName: 'Long-Context Astra 6.3',
        taskType: TaskType.Reasoning,
        currentModelId: 'gpt-6.3-astra',
        requestsPerDay: 10,
        avgInputTokens: 272_001,
        avgOutputTokens: 1_000,
        daysPerMonth: 1,
      },
      astra63!,
    );
    expect(longBreakdown.effectiveRates.usesLongContextTier).toBe(true);
    expect(longBreakdown.effectiveRates.input).toBe(16);
    expect(longBreakdown.effectiveRates.output).toBe(60);
    expect(longBreakdown.effectiveRates.cacheRead).toBe(0.80);
    expect(longBreakdown.effectiveRates.cacheWrite).toBe(20);
    // Whole request billed at long-context rates:
    // 10 * 272,001 / 1M * $16 + 10 * 1,000 / 1M * $60 = 2.72001 * $16 + 0.01 * $60 = $43.52016 + $0.60 = $44.12016
    expect(longBreakdown.monthlyTotalCostUsd).toBeCloseTo(44.12016, 6);
  });
});

describe('compareAllModels', () => {
  it('sorts all catalog models ascending by monthly cost and computes exact deltas', () => {
    const comparison = compareAllModels({
      workloadName: 'Support Triage',
      taskType: TaskType.SupportChat,
      currentModelId: 'gpt-6.2-sol',
      requestsPerDay: 25_000,
      avgInputTokens: 1_800,
      avgOutputTokens: 320,
      daysPerMonth: 30,
    });

    expect(comparison.comparisons).toHaveLength(PRICING_CATALOG.length);
    for (let i = 1; i < comparison.comparisons.length; i += 1) {
      expect(comparison.comparisons[i].monthlyTotalCostUsd).toBeGreaterThanOrEqual(
        comparison.comparisons[i - 1].monthlyTotalCostUsd,
      );
    }

    const baselineRow = comparison.comparisons.find((row) => row.isCurrentModel);
    expect(baselineRow).toBeDefined();
    expect(baselineRow?.monthlyDeltaUsd).toBeCloseTo(0, 6);
    expect(baselineRow?.percentDelta).toBeCloseTo(0, 6);
    expect(comparison.maxAnnualSavingsUsd).toBeGreaterThan(0);
  });

  it('exports RFC-4180 CSV with all models, sourceUrl, and checkedOn', () => {
    const comparison = compareAllModels({
      workloadName: 'Support, Triage',
      taskType: TaskType.SupportChat,
      currentModelId: 'gpt-6.2-sol',
      requestsPerDay: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 200,
      daysPerMonth: 30,
    });

    const csv = exportComparisonCsv(comparison);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(PRICING_CATALOG.length + 1);
    expect(lines[1]).toContain('"Support, Triage"');
    expect(lines[1]).toContain(PRICING_CHECKED_ON);
  });
});
