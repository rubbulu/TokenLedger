import React, { useMemo } from 'react';
import { Calculator, Copy, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { PRICING_CATALOG, type PricingProvider } from '../data/pricing';
import { formatPer1MRate } from '../lib/format';
import type { LeverTaskType, QualityRequirement } from '../lib/levers/types';
import { getModelById } from '../lib/pricing';
import {
  type InferredFieldFlags,
  LEVER_TASK_TYPE_OPTIONS,
  MAX_WORKLOAD_LINES,
  MIN_WORKLOAD_LINES,
  QUALITY_REQUIREMENT_OPTIONS,
  type WorkloadLineDraft,
  type WorkloadLineField,
  type WorkloadLineFieldErrors,
} from '../lib/schema';

interface WorkloadFormProps {
  lines: readonly WorkloadLineDraft[];
  errorsByLineId: Record<string, WorkloadLineFieldErrors>;
  inferredByLineId?: Record<string, InferredFieldFlags>;
  formError: string | null;
  onUpdateLine: <K extends WorkloadLineField>(
    lineId: string,
    field: K,
    value: WorkloadLineDraft[K],
  ) => void;
  onAddLine: () => void;
  onDuplicateLine: (lineId: string) => void;
  onRemoveLine: (lineId: string) => void;
  onLoadSample: () => void;
  onReset: () => void;
  onCalculate: () => void;
}

const PROVIDER_ORDER: readonly PricingProvider[] = [
  'OpenAI',
  'Anthropic',
  'Google',
  'Mistral',
  'DeepSeek',
  'Groq',
];

export const WorkloadForm: React.FC<WorkloadFormProps> = ({
  lines,
  errorsByLineId,
  inferredByLineId = {},
  formError,
  onUpdateLine,
  onAddLine,
  onDuplicateLine,
  onRemoveLine,
  onLoadSample,
  onReset,
  onCalculate,
}) => {
  const renderInferredBadge = (isInferred?: boolean) => {
    if (!isInferred) {
      return null;
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
        Inferred
      </span>
    );
  };
  const modelsByProvider = useMemo(() => {
    return PROVIDER_ORDER.map((provider) => ({
      provider,
      models: PRICING_CATALOG.filter((model) => model.provider === provider),
    })).filter((group) => group.models.length > 0);
  }, []);

  const canAddOrDuplicate = lines.length < MAX_WORKLOAD_LINES;
  const canRemove = lines.length > MIN_WORKLOAD_LINES;

  return (
    <section aria-labelledby="workload-form-heading" className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2
            id="workload-form-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Workload Lines
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 tabular-nums">
            {lines.length} of {MAX_WORKLOAD_LINES} lines configured · Minimum {MIN_WORKLOAD_LINES}, maximum {MAX_WORKLOAD_LINES}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Sparkles className="w-4 h-4 text-blue-700" aria-hidden="true" />
            Sample Workload
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset
          </button>

          <button
            type="button"
            onClick={onAddLine}
            disabled={!canAddOrDuplicate}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Line
          </button>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="bg-red-50 border border-red-300 rounded-xl px-5 py-3 text-sm font-medium text-red-800"
        >
          {formError}
        </div>
      )}

      <div className="space-y-4">
        {lines.map((line, index) => {
          const lineErrors = errorsByLineId[line.id] ?? {};
          const lineInferred = inferredByLineId[line.id] ?? {};
          const inferredFieldCount = Object.values(lineInferred).filter(Boolean).length;
          const selectedModel = getModelById(line.currentModelId);
          const lineNumber = index + 1;
          const accessibleLabel = line.name.trim() || `Line ${lineNumber}`;

          const nameId = `line-${line.id}-name`;
          const nameErrorId = `${nameId}-error`;
          const modelId = `line-${line.id}-model`;
          const modelHelpId = `${modelId}-help`;
          const modelErrorId = `${modelId}-error`;
          const taskId = `line-${line.id}-task`;
          const taskErrorId = `${taskId}-error`;
          const requestsId = `line-${line.id}-requests`;
          const requestsErrorId = `${requestsId}-error`;
          const inputTokensId = `line-${line.id}-input-tokens`;
          const inputTokensErrorId = `${inputTokensId}-error`;
          const outputTokensId = `line-${line.id}-output-tokens`;
          const outputTokensErrorId = `${outputTokensId}-error`;
          const qualityId = `line-${line.id}-quality`;
          const qualityErrorId = `${qualityId}-error`;
          const prefixSliderId = `line-${line.id}-prefix-share`;
          const prefixHelpId = `${prefixSliderId}-help`;
          const prefixErrorId = `${prefixSliderId}-error`;
          const batchSliderId = `line-${line.id}-batch-share`;
          const batchHelpId = `${batchSliderId}-help`;
          const batchErrorId = `${batchSliderId}-error`;

          return (
            <article
              key={line.id}
              aria-labelledby={`line-${line.id}-heading`}
              className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="min-w-0">
                  <h3
                    id={`line-${line.id}-heading`}
                    className="text-base font-semibold text-slate-900 truncate"
                  >
                    {String(lineNumber).padStart(2, '0')}. {line.name.trim() || 'Untitled Workload Line'}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 font-mono-tabular truncate">
                    {selectedModel
                      ? `${selectedModel.provider} · ${selectedModel.name} · ${formatPer1MRate(selectedModel.input)} in / ${formatPer1MRate(selectedModel.output)} out per 1M`
                      : 'Select a provider and model from PRICING_CATALOG'}
                    {inferredFieldCount > 0
                      ? ` · ${inferredFieldCount} inferred ${inferredFieldCount === 1 ? 'field' : 'fields'} to review`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDuplicateLine(line.id)}
                    disabled={!canAddOrDuplicate}
                    aria-label={`Duplicate ${accessibleLabel}`}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Duplicate
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveLine(line.id)}
                    disabled={!canRemove}
                    aria-label={`Remove ${accessibleLabel}`}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-slate-300 hover:bg-red-50 hover:border-red-300 disabled:text-slate-500 disabled:hover:bg-white disabled:hover:border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={nameId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Line Name
                    </label>
                    {renderInferredBadge(lineInferred.name)}
                  </div>
                  <input
                    id={nameId}
                    type="text"
                    value={line.name}
                    onChange={(e) => onUpdateLine(line.id, 'name', e.target.value)}
                    placeholder="e.g. Support Chat Bot"
                    aria-invalid={Boolean(lineErrors.name)}
                    aria-describedby={lineErrors.name ? nameErrorId : undefined}
                    className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.name ? 'border-red-600' : 'border-slate-300'
                    }`}
                  />
                  {lineErrors.name && (
                    <p
                      id={nameErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {lineErrors.name}
                    </p>
                  )}
                </div>

                <div className="md:col-span-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={modelId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Current Provider &amp; Model
                    </label>
                    {renderInferredBadge(lineInferred.currentModelId)}
                  </div>
                  <select
                    id={modelId}
                    value={line.currentModelId}
                    onChange={(e) =>
                      onUpdateLine(line.id, 'currentModelId', e.target.value)
                    }
                    aria-invalid={Boolean(lineErrors.currentModelId)}
                    aria-describedby={
                      lineErrors.currentModelId
                        ? `${modelHelpId} ${modelErrorId}`
                        : modelHelpId
                    }
                    className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.currentModelId ? 'border-red-600' : 'border-slate-300'
                    }`}
                  >
                    {modelsByProvider.map((group) => (
                      <optgroup key={group.provider} label={group.provider}>
                        {group.models.map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.provider} — {model.name} ({formatPer1MRate(model.input)} /{' '}
                            {formatPer1MRate(model.output)})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <p id={modelHelpId} className="mt-1.5 text-xs text-slate-600">
                    {selectedModel
                      ? `Provider: ${selectedModel.provider} · Model ID: ${selectedModel.id}`
                      : 'Choose from verified catalog models.'}
                  </p>
                  {lineErrors.currentModelId && (
                    <p
                      id={modelErrorId}
                      role="alert"
                      className="mt-1 text-xs font-medium text-red-700"
                    >
                      {lineErrors.currentModelId}
                    </p>
                  )}
                </div>

                <div className="md:col-span-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={taskId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Task Type
                    </label>
                    {renderInferredBadge(lineInferred.taskType)}
                  </div>
                  <select
                    id={taskId}
                    value={line.taskType}
                    onChange={(e) =>
                      onUpdateLine(
                        line.id,
                        'taskType',
                        e.target.value as LeverTaskType,
                      )
                    }
                    aria-invalid={Boolean(lineErrors.taskType)}
                    aria-describedby={lineErrors.taskType ? taskErrorId : undefined}
                    className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.taskType ? 'border-red-600' : 'border-slate-300'
                    }`}
                  >
                    {LEVER_TASK_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {lineErrors.taskType && (
                    <p
                      id={taskErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {lineErrors.taskType}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={requestsId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Requests / Month
                    </label>
                    {renderInferredBadge(lineInferred.requestsPerMonth)}
                  </div>
                  <input
                    id={requestsId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      onUpdateLine(line.id, 'requestsPerMonth', e.target.value)
                    }
                    aria-invalid={Boolean(lineErrors.requestsPerMonth)}
                    aria-describedby={
                      lineErrors.requestsPerMonth ? requestsErrorId : undefined
                    }
                    className={`w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.requestsPerMonth
                        ? 'border-red-600'
                        : 'border-slate-300'
                    }`}
                  />
                  {lineErrors.requestsPerMonth && (
                    <p
                      id={requestsErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {lineErrors.requestsPerMonth}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={inputTokensId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Avg Input Tokens
                    </label>
                    {renderInferredBadge(lineInferred.avgInputTokens)}
                  </div>
                  <input
                    id={inputTokensId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={100}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      onUpdateLine(line.id, 'avgInputTokens', e.target.value)
                    }
                    aria-invalid={Boolean(lineErrors.avgInputTokens)}
                    aria-describedby={
                      lineErrors.avgInputTokens ? inputTokensErrorId : undefined
                    }
                    className={`w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.avgInputTokens ? 'border-red-600' : 'border-slate-300'
                    }`}
                  />
                  {lineErrors.avgInputTokens && (
                    <p
                      id={inputTokensErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {lineErrors.avgInputTokens}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={outputTokensId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Avg Output Tokens
                    </label>
                    {renderInferredBadge(lineInferred.avgOutputTokens)}
                  </div>
                  <input
                    id={outputTokensId}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={50}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      onUpdateLine(line.id, 'avgOutputTokens', e.target.value)
                    }
                    aria-invalid={Boolean(lineErrors.avgOutputTokens)}
                    aria-describedby={
                      lineErrors.avgOutputTokens ? outputTokensErrorId : undefined
                    }
                    className={`w-full min-h-[44px] px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.avgOutputTokens
                        ? 'border-red-600'
                        : 'border-slate-300'
                    }`}
                  />
                  {lineErrors.avgOutputTokens && (
                    <p
                      id={outputTokensErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {lineErrors.avgOutputTokens}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={qualityId}
                      className="text-sm font-medium text-slate-800"
                    >
                      Quality Requirement
                    </label>
                    {renderInferredBadge(lineInferred.qualityRequirement)}
                  </div>
                  <select
                    id={qualityId}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      onUpdateLine(
                        line.id,
                        'qualityRequirement',
                        e.target.value as QualityRequirement,
                      )
                    }
                    aria-invalid={Boolean(lineErrors.qualityRequirement)}
                    aria-describedby={
                      lineErrors.qualityRequirement ? qualityErrorId : undefined
                    }
                    className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      lineErrors.qualityRequirement
                        ? 'border-red-600'
                        : 'border-slate-300'
                    }`}
                  >
                    {QUALITY_REQUIREMENT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {lineErrors.qualityRequirement && (
                    <p
                      id={qualityErrorId}
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-700"
                    >
                      {lineErrors.qualityRequirement}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={prefixSliderId}
                        className="text-sm font-medium text-slate-800"
                      >
                        Repeated-Prefix Share
                      </label>
                      {renderInferredBadge(lineInferred.repeatedPrefixPct)}
                    </div>
                    <span className="text-sm font-semibold text-slate-900 font-mono-tabular">
                      {line.repeatedPrefixPct}%
                    </span>
                  </div>
                  <div className="mt-2 py-1">
                    <input
                      id={prefixSliderId}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={line.repeatedPrefixPct}
                      onChange={(e) =>
                        onUpdateLine(
                          line.id,
                          'repeatedPrefixPct',
                          Number(e.target.value),
                        )
                      }
                      aria-invalid={Boolean(lineErrors.repeatedPrefixPct)}
                      aria-describedby={
                        lineErrors.repeatedPrefixPct
                          ? `${prefixHelpId} ${prefixErrorId}`
                          : prefixHelpId
                      }
                      className="w-full h-2 accent-blue-700 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
                    />
                  </div>
                  <p id={prefixHelpId} className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Portion of each prompt made up of fixed instructions, schemas, or examples that repeat across calls and are eligible for prompt caching.
                  </p>
                  {lineErrors.repeatedPrefixPct && (
                    <p
                      id={prefixErrorId}
                      role="alert"
                      className="mt-1 text-xs font-medium text-red-700"
                    >
                      {lineErrors.repeatedPrefixPct}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={batchSliderId}
                        className="text-sm font-medium text-slate-800"
                      >
                        Requests That Can Wait Up to 24 Hours
                      </label>
                      {renderInferredBadge(lineInferred.batchablePct)}
                    </div>
                    <span className="text-sm font-semibold text-slate-900 font-mono-tabular">
                      {line.batchablePct}%
                    </span>
                  </div>
                  <div className="mt-2 py-1">
                    <input
                      id={batchSliderId}
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={line.batchablePct}
                      onChange={(e) =>
                        onUpdateLine(
                          line.id,
                          'batchablePct',
                          Number(e.target.value),
                        )
                      }
                      aria-invalid={Boolean(lineErrors.batchablePct)}
                      aria-describedby={
                        lineErrors.batchablePct
                          ? `${batchHelpId} ${batchErrorId}`
                          : batchHelpId
                      }
                      className="w-full h-2 accent-blue-700 cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
                    />
                  </div>
                  <p id={batchHelpId} className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Portion of traffic without a real-time user waiting—such as nightly jobs or async backfills—that can use 24-hour batch APIs.
                  </p>
                  {lineErrors.batchablePct && (
                    <p
                      id={batchErrorId}
                      role="alert"
                      className="mt-1 text-xs font-medium text-red-700"
                    >
                      {lineErrors.batchablePct}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-slate-600">
          {canAddOrDuplicate
            ? `You can add up to ${MAX_WORKLOAD_LINES - lines.length} more workload line${MAX_WORKLOAD_LINES - lines.length === 1 ? '' : 's'}.`
            : `Maximum of ${MAX_WORKLOAD_LINES} workload lines reached. Remove a line to add another.`}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAddLine}
            disabled={!canAddOrDuplicate}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Another Workload Line
          </button>

          <button
            type="button"
            onClick={onCalculate}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
            Calculate savings
          </button>
        </div>
      </div>
    </section>
  );
};
