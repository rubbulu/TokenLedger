import React from 'react';
import { RotateCcw } from 'lucide-react';
import { formatPer1MRate } from '../lib/format';
import { MODEL_CATALOG, TASK_TYPE_LABELS, TaskType } from '../lib/pricing';
import { WORKLOAD_PRESETS, WorkloadFormInput, WorkloadInput } from '../lib/schema';

export interface WorkloadFormValues {
  workloadName: string;
  taskType: TaskType;
  currentModelId: string;
  requestsPerDay: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  daysPerMonth: string;
}

export type FieldErrors = Partial<Record<keyof WorkloadFormInput, string>>;

interface WorkloadFormProps {
  values: WorkloadFormValues;
  errors: FieldErrors;
  onChange: (next: WorkloadFormValues) => void;
  onApplyPreset: (preset: WorkloadInput) => void;
  onReset: () => void;
}

export const WorkloadForm: React.FC<WorkloadFormProps> = ({
  values,
  errors,
  onChange,
  onApplyPreset,
  onReset,
}) => {
  const updateField = <K extends keyof WorkloadFormValues>(
    field: K,
    value: WorkloadFormValues[K],
  ) => {
    onChange({
      ...values,
      [field]: value,
    });
  };

  return (
    <section
      aria-labelledby="workload-form-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2
            id="workload-form-heading"
            className="text-base font-semibold text-slate-900"
          >
            Workload Parameters
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter daily traffic and average token lengths
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="mt-4">
        <span className="block text-xs font-medium text-slate-600 mb-2">
          Sample Workloads
        </span>
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          {WORKLOAD_PRESETS.map((preset) => {
            const isActive = values.workloadName === preset.input.workloadName;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.input)}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors truncate whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <form
        className="mt-5 space-y-4"
        onSubmit={(e) => e.preventDefault()}
        noValidate
      >
        <div>
          <label
            htmlFor="workload-name"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Workload Name
          </label>
          <input
            id="workload-name"
            type="text"
            value={values.workloadName}
            onChange={(e) => updateField('workloadName', e.target.value)}
            placeholder="e.g. Customer Ticket Triage"
            className={`w-full px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
              errors.workloadName ? 'border-red-500' : 'border-slate-200'
            }`}
          />
          {errors.workloadName && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.workloadName}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <div>
            <label
              htmlFor="task-type"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Task Category
            </label>
            <select
              id="task-type"
              value={values.taskType}
              onChange={(e) => updateField('taskType', e.target.value as TaskType)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              {Object.values(TaskType).map((type) => (
                <option key={type} value={type}>
                  {TASK_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="current-model"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Current Baseline Model
            </label>
            <select
              id="current-model"
              value={values.currentModelId}
              onChange={(e) => updateField('currentModelId', e.target.value)}
              className={`w-full px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.currentModelId ? 'border-red-500' : 'border-slate-200'
              }`}
            >
              {MODEL_CATALOG.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name} ({model.provider} — {formatPer1MRate(model.input)} / {formatPer1MRate(model.output)})
                </option>
              ))}
            </select>
            {errors.currentModelId && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.currentModelId}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label
              htmlFor="requests-per-day"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Requests / Day
            </label>
            <input
              id="requests-per-day"
              type="number"
              min={1}
              step={100}
              value={values.requestsPerDay}
              onChange={(e) => updateField('requestsPerDay', e.target.value)}
              className={`w-full px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.requestsPerDay ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            {errors.requestsPerDay && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.requestsPerDay}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="days-per-month"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Active Days / Mo
            </label>
            <input
              id="days-per-month"
              type="number"
              min={1}
              max={31}
              step={1}
              value={values.daysPerMonth}
              onChange={(e) => updateField('daysPerMonth', e.target.value)}
              className={`w-full px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.daysPerMonth ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            {errors.daysPerMonth && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.daysPerMonth}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="avg-input-tokens"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Avg Input Tokens
            </label>
            <input
              id="avg-input-tokens"
              type="number"
              min={1}
              step={100}
              value={values.avgInputTokens}
              onChange={(e) => updateField('avgInputTokens', e.target.value)}
              className={`w-full px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.avgInputTokens ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            {errors.avgInputTokens && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.avgInputTokens}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="avg-output-tokens"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Avg Output Tokens
            </label>
            <input
              id="avg-output-tokens"
              type="number"
              min={1}
              step={50}
              value={values.avgOutputTokens}
              onChange={(e) => updateField('avgOutputTokens', e.target.value)}
              className={`w-full px-3 py-2 text-sm font-mono-tabular bg-white border rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 ${
                errors.avgOutputTokens ? 'border-red-500' : 'border-slate-200'
              }`}
            />
            {errors.avgOutputTokens && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.avgOutputTokens}
              </p>
            )}
          </div>
        </div>
      </form>
    </section>
  );
};
