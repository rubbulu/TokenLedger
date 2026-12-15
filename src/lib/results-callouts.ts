import { z } from 'zod';
import { getCatalogModelById } from '../data/pricing.ts';
import type { WorkloadSavingsReport } from './workload-savings.ts';

export const METERLINE_PANEL_THRESHOLD_USD = 1_000;
export const LOW_SAVINGS_THRESHOLD_USD = 50;

export const PriceDropAlertEmailSchema = z
  .string()
  .trim()
  .min(1, 'Enter an email address to receive price-drop updates.')
  .email('Enter a valid email address.');

export interface SavingsCalloutState {
  showMeterlinePanel: boolean;
  isAlreadyEfficient: boolean;
  watchedModels: Array<{ id: string; name: string; provider: string }>;
  preMeterlineMonthlySpendUsd: number;
}

export function getSavingsCalloutState(
  report: WorkloadSavingsReport,
): SavingsCalloutState {
  const { totals, lineResults } = report;

  const showMeterlinePanel =
    totals.totalMonthlySavingUsd > METERLINE_PANEL_THRESHOLD_USD;

  const allLinesFlaggedEfficient =
    lineResults.length > 0 &&
    lineResults.every((item) => item.result.alreadyEfficient);

  const isAlreadyEfficient =
    totals.totalMonthlySavingUsd < LOW_SAVINGS_THRESHOLD_USD ||
    allLinesFlaggedEfficient;

  const seenModelIds = new Set<string>();
  const watchedModels: Array<{ id: string; name: string; provider: string }> = [];

  for (const item of lineResults) {
    const modelIds = [
      item.result.input.currentModelId,
      item.result.downgrade.selectedModelId,
    ];
    for (const modelId of modelIds) {
      if (seenModelIds.has(modelId)) {
        continue;
      }
      seenModelIds.add(modelId);
      const catalogEntry = getCatalogModelById(modelId);
      watchedModels.push({
        id: modelId,
        name: catalogEntry?.name ?? modelId,
        provider: catalogEntry?.provider ?? 'Provider',
      });
    }
  }

  const preMeterlineMonthlySpendUsd =
    totals.optimisedMonthlyCostUsd + totals.meterlineSavingUsd;

  return {
    showMeterlinePanel,
    isAlreadyEfficient,
    watchedModels,
    preMeterlineMonthlySpendUsd,
  };
}
