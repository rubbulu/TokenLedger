import { formatCurrency } from './format.ts';
import type { LeverName } from './levers/types.ts';
import type { WorkloadSavingsTotals } from './workload-savings.ts';

export interface LeverContributionItem {
  key: LeverName;
  label: string;
  monthlySavingUsd: number;
  annualSavingUsd: number;
  sharePct: number;
}

export function buildLeverContributionData(
  totals: WorkloadSavingsTotals,
): LeverContributionItem[] {
  const totalSaving = totals.totalMonthlySavingUsd;
  const toSharePct = (saving: number): number => {
    if (totalSaving <= 0 || !Number.isFinite(saving)) {
      return 0;
    }
    return (saving / totalSaving) * 100;
  };

  return [
    {
      key: 'downgrade',
      label: 'Downgrade',
      monthlySavingUsd: totals.downgradeSavingUsd,
      annualSavingUsd: totals.downgradeSavingUsd * 12,
      sharePct: toSharePct(totals.downgradeSavingUsd),
    },
    {
      key: 'routing',
      label: 'Routing',
      monthlySavingUsd: totals.routingSavingUsd,
      annualSavingUsd: totals.routingSavingUsd * 12,
      sharePct: toSharePct(totals.routingSavingUsd),
    },
    {
      key: 'caching',
      label: 'Caching',
      monthlySavingUsd: totals.cachingSavingUsd,
      annualSavingUsd: totals.cachingSavingUsd * 12,
      sharePct: toSharePct(totals.cachingSavingUsd),
    },
    {
      key: 'batch',
      label: 'Batch',
      monthlySavingUsd: totals.batchSavingUsd,
      annualSavingUsd: totals.batchSavingUsd * 12,
      sharePct: toSharePct(totals.batchSavingUsd),
    },
    {
      key: 'meterline',
      label: 'Meterline 20%',
      monthlySavingUsd: totals.meterlineSavingUsd,
      annualSavingUsd: totals.meterlineSavingUsd * 12,
      sharePct: toSharePct(totals.meterlineSavingUsd),
    },
  ];
}

export function buildResultsScreenReaderSummary(
  totals: WorkloadSavingsTotals,
): string {
  const reductionPct =
    totals.currentMonthlyCostUsd > 0
      ? ((totals.totalMonthlySavingUsd / totals.currentMonthlyCostUsd) * 100).toFixed(1)
      : '0.0';

  const contributions = buildLeverContributionData(totals)
    .map(
      (item) =>
        `${item.label}: ${formatCurrency(item.monthlySavingUsd)} per month (${item.sharePct.toFixed(1)}% of savings)`,
    )
    .join('; ');

  return (
    `Savings summary across ${totals.lineCount} workload ${totals.lineCount === 1 ? 'line' : 'lines'}. ` +
    `Current monthly spend: ${formatCurrency(totals.currentMonthlyCostUsd)}. ` +
    `Optimised monthly spend: ${formatCurrency(totals.optimisedMonthlyCostUsd)}. ` +
    `Annual savings: ${formatCurrency(totals.totalAnnualSavingUsd)} (${formatCurrency(totals.totalMonthlySavingUsd)} per month, ${reductionPct}% reduction). ` +
    `Monthly savings by lever: ${contributions}.`
  );
}
