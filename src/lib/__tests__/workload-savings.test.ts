import { describe, expect, it } from 'vitest';
import { formatCurrency } from '../format';
import {
  buildLeverContributionData,
  buildResultsScreenReaderSummary,
} from '../lever-chart';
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

  it('builds 5 ordered lever contributions and a screen-reader plain-text summary with consistent currency', () => {
    const report = calculateWorkloadSavings(sampleInput);
    const data = buildLeverContributionData(report.totals);

    expect(data.map((d) => d.label)).toEqual([
      'Downgrade',
      'Routing',
      'Caching',
      'Batch',
      'Meterline 20%',
    ]);

    const totalShare = data.reduce((sum, item) => sum + item.sharePct, 0);
    expect(totalShare).toBeCloseTo(100, 6);

    const summary = buildResultsScreenReaderSummary(report.totals);
    expect(summary).toContain(formatCurrency(report.totals.currentMonthlyCostUsd));
    expect(summary).toContain(formatCurrency(report.totals.optimisedMonthlyCostUsd));
    expect(summary).toContain(formatCurrency(report.totals.totalAnnualSavingUsd));
    expect(summary).toContain('Downgrade:');
    expect(summary).toContain('Routing:');
    expect(summary).toContain('Caching:');
    expect(summary).toContain('Batch:');
    expect(summary).toContain('Meterline 20%:');

    const zeroData = buildLeverContributionData({
      lineCount: 1,
      currentMonthlyCostUsd: 100,
      optimisedMonthlyCostUsd: 100,
      totalMonthlySavingUsd: 0,
      totalAnnualSavingUsd: 0,
      downgradeSavingUsd: 0,
      routingSavingUsd: 0,
      cachingSavingUsd: 0,
      batchSavingUsd: 0,
      meterlineSavingUsd: 0,
      alreadyEfficientLineCount: 1,
    });
    expect(zeroData.every((item) => item.sharePct === 0)).toBe(true);
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
    expect(formatCurrency(0)).toBe('$0.00');
  });
});
