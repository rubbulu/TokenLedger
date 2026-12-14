import { describe, expect, it } from 'vitest';
import {
  LOW_SAVINGS_THRESHOLD_USD,
  METERLINE_PANEL_THRESHOLD_USD,
  PriceDropAlertEmailSchema,
  getSavingsCalloutState,
} from '../results-callouts';
import { calculateWorkloadSavings } from '../workload-savings';

describe('results callouts state and validation', () => {
  it('shows the Meterline panel only when total monthly savings exceed $1,000', () => {
    const highSavingsReport = calculateWorkloadSavings({
      lines: [
        {
          id: 'high-1',
          name: 'Support Chat Bot',
          currentModelId: 'gpt-6.2-astra',
          requestsPerMonth: 100_000,
          avgInputTokens: 3_000,
          avgOutputTokens: 400,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 60,
          batchablePct: 10,
        },
      ],
    });

    expect(highSavingsReport.totals.totalMonthlySavingUsd).toBeGreaterThan(
      METERLINE_PANEL_THRESHOLD_USD,
    );
    const highState = getSavingsCalloutState(highSavingsReport);
    expect(highState.showMeterlinePanel).toBe(true);
    expect(highState.isAlreadyEfficient).toBe(false);

    const midSavingsReport = calculateWorkloadSavings({
      lines: [
        {
          id: 'mid-1',
          name: 'Medium Workload',
          currentModelId: 'gpt-6.2-sol',
          requestsPerMonth: 15_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 400,
          taskType: 'chat',
          qualityRequirement: 'good_enough',
          repeatedPrefixPct: 50,
          batchablePct: 20,
        },
      ],
    });

    expect(midSavingsReport.totals.totalMonthlySavingUsd).toBeGreaterThanOrEqual(
      LOW_SAVINGS_THRESHOLD_USD,
    );
    expect(midSavingsReport.totals.totalMonthlySavingUsd).toBeLessThanOrEqual(
      METERLINE_PANEL_THRESHOLD_USD,
    );
    const midState = getSavingsCalloutState(midSavingsReport);
    expect(midState.showMeterlinePanel).toBe(false);
    expect(midState.isAlreadyEfficient).toBe(false);
  });

  it('activates the honest low-savings state when monthly savings are under $50 or alreadyEfficient is true', () => {
    const lowReport = calculateWorkloadSavings({
      lines: [
        {
          id: 'low-1',
          name: 'Tiny Luna Bot',
          currentModelId: 'gpt-6-luna',
          requestsPerMonth: 10_000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: 'chat',
          qualityRequirement: 'cheapest',
          repeatedPrefixPct: 20,
          batchablePct: 20,
        },
      ],
    });

    expect(lowReport.totals.totalMonthlySavingUsd).toBeLessThan(
      LOW_SAVINGS_THRESHOLD_USD,
    );
    expect(lowReport.lineResults[0].result.alreadyEfficient).toBe(true);

    const lowState = getSavingsCalloutState(lowReport);
    expect(lowState.isAlreadyEfficient).toBe(true);
    expect(lowState.showMeterlinePanel).toBe(false);
    expect(lowState.watchedModels.map((m) => m.id)).toContain('gpt-6-luna');
  });

  it('validates price-drop alert emails cleanly with Zod', () => {
    expect(PriceDropAlertEmailSchema.safeParse('alex@acme.dev').success).toBe(true);
    expect(PriceDropAlertEmailSchema.safeParse('  ').success).toBe(false);
    expect(PriceDropAlertEmailSchema.safeParse('not-an-email').success).toBe(false);
  });
});
