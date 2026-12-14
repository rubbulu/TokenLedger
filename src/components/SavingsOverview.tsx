import React, { Suspense, lazy, useMemo } from 'react';
import { formatCurrency } from '../lib/format';
import {
  buildLeverContributionData,
  buildResultsScreenReaderSummary,
} from '../lib/lever-chart';
import type { WorkloadSavingsReport } from '../lib/workload-savings';

const LeverContributionChart = lazy(() => import('./LeverContributionChart'));

interface SavingsOverviewProps {
  report: WorkloadSavingsReport;
  isReportStale: boolean;
  onRecalculate: () => void;
}

export const SavingsOverview: React.FC<SavingsOverviewProps> = ({
  report,
  isReportStale,
  onRecalculate,
}) => {
  const { totals } = report;

  const leverData = useMemo(
    () => buildLeverContributionData(totals),
    [totals],
  );

  const screenReaderSummary = useMemo(
    () => buildResultsScreenReaderSummary(totals),
    [totals],
  );

  const reductionPct =
    totals.currentMonthlyCostUsd > 0
      ? (totals.totalMonthlySavingUsd / totals.currentMonthlyCostUsd) * 100
      : 0;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
      <div className="sr-only" role="region" aria-label="Savings summary">
        {screenReaderSummary}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2
            id="savings-totals-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Savings Summary
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {totals.lineCount} workload {totals.lineCount === 1 ? 'line' : 'lines'} evaluated across the 5-step optimization pipeline ·{' '}
            {isReportStale
              ? 'Inputs changed since last calculation — recalculate to refresh.'
              : 'Matches your current workload inputs.'}
          </p>
        </div>

        {isReportStale && (
          <button
            type="button"
            onClick={onRecalculate}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Recalculate savings
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
        <div className="md:col-span-3">
          <div className="text-sm font-medium text-slate-600">
            Current Monthly Spend
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-mono-tabular">
            {formatCurrency(totals.currentMonthlyCostUsd)}
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-tabular">
            {formatCurrency(totals.currentMonthlyCostUsd * 12)} / year unoptimised
          </div>
        </div>

        <div className="md:col-span-4 md:border-l md:border-slate-200 md:pl-6">
          <div className="text-sm font-medium text-slate-600">
            Optimised Monthly Spend
          </div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-mono-tabular">
            {formatCurrency(totals.optimisedMonthlyCostUsd)}
          </div>
          <div className="mt-1 text-xs text-slate-600 font-mono-tabular">
            {formatCurrency(totals.totalMonthlySavingUsd)} / mo saved ({reductionPct.toFixed(1)}% lower)
          </div>
        </div>

        <div className="md:col-span-5 md:border-l md:border-slate-200 md:pl-6">
          <div className="text-sm font-semibold text-blue-700">
            Annual Savings
          </div>
          <div className="mt-1 text-4xl sm:text-5xl font-bold tracking-tight text-blue-700 font-mono-tabular">
            {formatCurrency(totals.totalAnnualSavingUsd)}
          </div>
          <div className="mt-1.5 text-xs text-slate-600 font-mono-tabular">
            {formatCurrency(totals.totalMonthlySavingUsd)} / month × 12 months
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 leading-relaxed">
        Estimates use list prices as of 2026-12-13 and the token counts you entered; reasoning models may bill more output tokens.
      </p>

      <div className="pt-6 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Contribution by Optimization Lever
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Monthly USD saved at each step from Downgrade through Meterline 20%
            </p>
          </div>
          <div className="text-xs font-medium text-slate-700 font-mono-tabular">
            Total monthly saving: {formatCurrency(totals.totalMonthlySavingUsd)}
          </div>
        </div>

        <Suspense
          fallback={
            <div
              className="h-[300px] w-full rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-600"
              aria-hidden="true"
            >
              Loading lever contribution chart…
            </div>
          }
        >
          <LeverContributionChart data={leverData} />
        </Suspense>

        {totals.totalMonthlySavingUsd <= 0 && (
          <p className="mt-2 text-xs text-slate-600">
            No additional cost savings found under your current model, caching, batch, and quality settings.
          </p>
        )}
      </div>
    </div>
  );
};
