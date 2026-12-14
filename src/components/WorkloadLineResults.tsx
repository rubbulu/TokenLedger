import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { BENCHMARKS } from '../data/benchmarks';
import { getCatalogModelById } from '../data/pricing';
import { formatCurrency } from '../lib/format';
import {
  JUDGMENT_WARNING_NOTE,
  buildLineReasonSentence,
  formatCapabilityTierLabel,
  getEnrichedTopOptions,
  getJudgmentFlaggedModelsForRecommendation,
} from '../lib/line-breakdown';
import { tierFor } from '../lib/levers';
import {
  LEVER_TASK_TYPE_OPTIONS,
  QUALITY_REQUIREMENT_OPTIONS,
} from '../lib/schema';
import type { WorkloadLineSavingsResult } from '../lib/workload-savings';

interface WorkloadLineResultsProps {
  lineResults: readonly WorkloadLineSavingsResult[];
}

const TASK_LABELS = Object.fromEntries(
  LEVER_TASK_TYPE_OPTIONS.map((o) => [o.value, o.label]),
);

const QUALITY_LABELS = Object.fromEntries(
  QUALITY_REQUIREMENT_OPTIONS.map((o) => [o.value, o.label]),
);

export const WorkloadLineResults: React.FC<WorkloadLineResultsProps> = ({
  lineResults,
}) => {
  const [expandedLineIds, setExpandedLineIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (lineId: string) => {
    setExpandedLineIds((prev) => ({
      ...prev,
      [lineId]: !prev[lineId],
    }));
  };

  return (
    <section
      aria-labelledby="line-breakdown-heading"
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <h3
          id="line-breakdown-heading"
          className="text-lg font-semibold text-slate-900"
        >
          Per-Workload Recommendations
        </h3>
        <p className="text-xs text-slate-600">
          Each price and benchmark score links directly to its verified source
        </p>
      </div>

      <div className="space-y-4">
        {lineResults.map(({ lineId, lineName, result }, index) => {
          const currentModel = getCatalogModelById(result.input.currentModelId);
          const currentPlacement = tierFor(
            result.input.currentModelId,
            result.input.taskType,
          );
          const targetModel = getCatalogModelById(result.downgrade.selectedModelId);
          const targetPlacement = tierFor(
            result.downgrade.selectedModelId,
            result.input.taskType,
          );

          const routedSecondaryAllocation = result.routing.applied
            ? result.routing.allocations.find(
                (a) => a.modelId !== result.input.currentModelId && a.requestsPerMonth > 0,
              )
            : undefined;
          const routedSecondaryModel = routedSecondaryAllocation
            ? getCatalogModelById(routedSecondaryAllocation.modelId)
            : undefined;

          const reasonSentence = buildLineReasonSentence(result);
          const judgmentModels = getJudgmentFlaggedModelsForRecommendation(result);
          const topOptions = getEnrichedTopOptions(result);
          const isExpanded = Boolean(expandedLineIds[lineId]);
          const panelId = `top-options-panel-${lineId}`;

          const recommendedHeadline = result.downgrade.applied
            ? `Switch to ${targetModel?.name ?? result.downgrade.selectedModelId}`
            : 'keep current model';

          return (
            <article
              key={lineId}
              aria-labelledby={`line-result-heading-${lineId}`}
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="min-w-0">
                  <h4
                    id={`line-result-heading-${lineId}`}
                    className="text-base font-semibold text-slate-900"
                  >
                    {String(index + 1).padStart(2, '0')}. {lineName}
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-600 font-mono-tabular">
                    {TASK_LABELS[result.input.taskType] ?? result.input.taskType} ·{' '}
                    {QUALITY_LABELS[result.input.qualityRequirement] ?? result.input.qualityRequirement} ·{' '}
                    {result.input.requestsPerMonth.toLocaleString('en-US')} req/mo
                    {result.alreadyEfficient ? ' · Already efficient' : ''}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-xs font-medium text-slate-600">
                    Monthly Saving
                  </div>
                  <div className="text-xl font-bold text-emerald-700 font-mono-tabular">
                    {formatCurrency(result.totalMonthlySavingUsd)}
                    <span className="text-xs font-medium text-slate-600"> / mo</span>
                  </div>
                  <div className="text-xs text-slate-600 font-mono-tabular">
                    {formatCurrency(result.totalAnnualSavingUsd)} / yr
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="text-xs font-medium text-slate-600">
                    Current Setup
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-slate-900">
                      {currentModel?.name ?? result.input.currentModelId}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 font-mono-tabular">
                      {formatCurrency(result.currentMonthlyCostUsd)}/mo
                    </span>
                    {currentModel && (
                      <a
                        href={currentModel.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Pricing source for ${currentModel.name}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        Price source
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span>{currentModel?.provider ?? 'Unknown provider'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatCapabilityTierLabel(currentPlacement.tier)} tier</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Score:{' '}
                      {currentPlacement.score !== null
                        ? currentPlacement.score
                        : 'Not benchmarked'}
                    </span>
                    <a
                      href={currentPlacement.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Benchmark score source for ${currentModel?.name ?? result.input.currentModelId}`}
                      className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      Score source
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="md:border-l md:border-slate-200 md:pl-6">
                  <div className="text-xs font-medium text-slate-600">
                    Recommended Change
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-blue-700">
                      {recommendedHeadline}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 font-mono-tabular">
                      {formatCurrency(result.optimisedMonthlyCostUsd)}/mo
                    </span>
                    {targetModel && (
                      <a
                        href={targetModel.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Pricing source for recommended model ${targetModel.name}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        Price source
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    {routedSecondaryModel && (
                      <a
                        href={routedSecondaryModel.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Pricing source for routed model ${routedSecondaryModel.name}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                      >
                        Routed price source ({routedSecondaryModel.name})
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span>{targetModel?.provider ?? 'Unknown provider'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatCapabilityTierLabel(targetPlacement.tier)} tier</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Score:{' '}
                      {targetPlacement.score !== null
                        ? targetPlacement.score
                        : 'Not benchmarked'}
                    </span>
                    <a
                      href={targetPlacement.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Benchmark score source for recommended model ${targetModel?.name ?? result.downgrade.selectedModelId}`}
                      className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      Score source
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <p className="text-sm text-slate-800 leading-relaxed">
                  {reasonSentence}
                </p>

                {judgmentModels.length > 0 && (
                  <div
                    role="note"
                    className="flex items-start gap-2 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950"
                  >
                    <AlertTriangle
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <span className="font-semibold">
                        {judgmentModels.join(', ')}:
                      </span>{' '}
                      {JUDGMENT_WARNING_NOTE}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-600 font-mono-tabular">
                    Downgrade {formatCurrency(result.downgrade.savingUsd)} · Routing{' '}
                    {formatCurrency(result.routing.savingUsd)} · Caching{' '}
                    {formatCurrency(result.caching.savingUsd)} · Batch{' '}
                    {formatCurrency(result.batch.savingUsd)} · Meterline 20%{' '}
                    {formatCurrency(result.meterline.savingUsd)}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleExpanded(lineId)}
                    aria-expanded={isExpanded}
                    aria-controls={panelId}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                    Top 3 options ({topOptions.length})
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div
                  id={panelId}
                  className="pt-4 border-t border-slate-200 space-y-3"
                >
                  {topOptions.length === 0 ? (
                    <p className="text-xs text-slate-600">
                      No cheaper model in the catalog meets the selected quality requirement for this workload ({result.downgrade.reason}).
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs font-semibold text-slate-700">
                            <th scope="col" className="py-2 pr-4">Model</th>
                            <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">
                              Monthly Price
                            </th>
                            <th scope="col" className="py-2 px-3 whitespace-nowrap">
                              Quality Tier
                            </th>
                            <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">
                              Benchmark Score
                            </th>
                            <th scope="col" className="py-2 pl-3">
                              Trade-off
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {topOptions.map((option, optIdx) => {
                            const optionBenchmark = BENCHMARKS[option.modelId];
                            const hasJudgment =
                              option.benchmarkJudgment || Boolean(optionBenchmark?.judgment);

                            return (
                              <tr key={option.modelId} className="align-top">
                                <td className="py-3 pr-4">
                                  <div className="font-medium text-slate-900">
                                    {optIdx + 1}. {option.modelName}
                                  </div>
                                  <div className="text-xs text-slate-600">
                                    {option.provider}
                                    {option.modelId === result.downgrade.selectedModelId
                                      ? ' · Recommended'
                                      : ''}
                                  </div>
                                </td>

                                <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                                  <div className="font-semibold text-slate-900">
                                    {formatCurrency(option.monthlyCostUsd)}/mo
                                  </div>
                                  <a
                                    href={option.priceSourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Pricing source for ${option.modelName}`}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                  >
                                    Price source
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                </td>

                                <td className="py-3 px-3 text-slate-800 whitespace-nowrap">
                                  {formatCapabilityTierLabel(option.tier)}
                                </td>

                                <td className="py-3 px-3 text-right font-mono-tabular whitespace-nowrap">
                                  <div className="font-medium text-slate-900">
                                    {option.benchmarkScore !== null
                                      ? option.benchmarkScore
                                      : 'Not benchmarked'}
                                  </div>
                                  <a
                                    href={option.benchmarkSourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Benchmark score source for ${option.modelName}`}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                  >
                                    Score source
                                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                </td>

                                <td className="py-3 pl-3 text-xs text-slate-700 leading-relaxed min-w-[220px]">
                                  <p>{option.tradeOff}</p>
                                  {hasJudgment && (
                                    <p className="mt-1.5 font-medium text-amber-900">
                                      {JUDGMENT_WARNING_NOTE}
                                      {option.benchmarkNote
                                        ? ` (${option.benchmarkNote})`
                                        : ''}
                                    </p>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
};
