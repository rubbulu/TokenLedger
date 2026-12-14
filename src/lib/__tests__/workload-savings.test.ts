import { describe, expect, it } from 'vitest';
import type { ValidatedMultiLineWorkload } from '../schema';
import { calculateWorkloadSavings } from '../workload-savings';

describe('calculateWorkloadSavings purity and determinism', () => {
  const sampleInput: ValidatedMultiLineWorkload = {
    lines: [
      {
        id: 'line-support',
        name: 'Support Chat Bot',
        currentModelId: 'gpt-6.2-astra',
        requestsPerMonth: 40_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 400,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixPct: 60,
        batchablePct: 10,
      },
      {
        id: 'line-tagging',
        name: 'Nightly Ticket Tagging',
        currentModelId: 'gpt-6.2-astra',
        requestsPerMonth: 200_000,
        avgInputTokens: 500,
        avgOutputTokens: 20,
        taskType: 'classification',
        qualityRequirement: 'cheapest',
        repeatedPrefixPct: 0,
        batchablePct: 100,
      },
    ],
  };

  it('always produces the exact same output for the same serializable input object', () => {
    const snapshotBefore = JSON.stringify(sampleInput);

    const firstRun = calculateWorkloadSavings(sampleInput);
    const secondRun = calculateWorkloadSavings(sampleInput);
    const replayedFromJson = calculateWorkloadSavings(
      JSON.parse(snapshotBefore) as ValidatedMultiLineWorkload,
    );

    expect(firstRun).toEqual(secondRun);
    expect(firstRun).toEqual(replayedFromJson);
    expect(JSON.stringify(sampleInput)).toBe(snapshotBefore);
  });

  it('aggregates raw line totals accurately across all five levers', () => {
    const report = calculateWorkloadSavings(sampleInput);

    expect(report.lineResults).toHaveLength(2);
    expect(report.totals.lineCount).toBe(2);

    const sumCurrent = report.lineResults.reduce(
      (sum, item) => sum + item.result.currentMonthlyCostUsd,
      0,
    );
    const sumOptimised = report.lineResults.reduce(
      (sum, item) => sum + item.result.optimisedMonthlyCostUsd,
      0,
    );
    const sumMonthlySaving = report.lineResults.reduce(
      (sum, item) => sum + item.result.totalMonthlySavingUsd,
      0,
    );

    expect(report.totals.currentMonthlyCostUsd).toBeCloseTo(sumCurrent, 8);
    expect(report.totals.optimisedMonthlyCostUsd).toBeCloseTo(sumOptimised, 8);
    expect(report.totals.totalMonthlySavingUsd).toBeCloseTo(sumMonthlySaving, 8);
    expect(report.totals.totalAnnualSavingUsd).toBeCloseTo(
      sumMonthlySaving * 12,
      8,
    );

    const sumLeverSavings =
      report.totals.downgradeSavingUsd +
      report.totals.routingSavingUsd +
      report.totals.cachingSavingUsd +
      report.totals.batchSavingUsd +
      report.totals.meterlineSavingUsd;
    expect(sumLeverSavings).toBeCloseTo(
      report.totals.totalMonthlySavingUsd,
      8,
    );
  });
});
