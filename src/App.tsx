import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ComparisonTable } from './components/ComparisonTable';
import { FieldErrors, WorkloadForm, WorkloadFormValues } from './components/WorkloadForm';
import { compareAllModels, exportComparisonCsv } from './lib/cost-engine';
import { formatCompactNumber, formatPer1MRate, formatUsd } from './lib/format';
import {
  CatalogTier,
  METERLINE_COMMITTED_CAPACITY_DISCOUNT,
  MODEL_CATALOG,
  PRICING_SNAPSHOT_DATE,
  TIER_LABELS,
} from './lib/pricing';
import { WORKLOAD_PRESETS, WorkloadInput, WorkloadInputSchema } from './lib/schema';

function toFormValues(input: WorkloadInput): WorkloadFormValues {
  return {
    workloadName: input.workloadName,
    taskType: input.taskType,
    currentModelId: input.currentModelId,
    requestsPerDay: String(input.requestsPerDay),
    avgInputTokens: String(input.avgInputTokens),
    avgOutputTokens: String(input.avgOutputTokens),
    daysPerMonth: String(input.daysPerMonth),
  };
}

const DEFAULT_INPUT = WORKLOAD_PRESETS[0].input;

export default function App() {
  const [formValues, setFormValues] = useState<WorkloadFormValues>(() =>
    toFormValues(DEFAULT_INPUT),
  );

  const parsedValidation = useMemo(() => {
    const rawCandidate = {
      workloadName: formValues.workloadName,
      taskType: formValues.taskType,
      currentModelId: formValues.currentModelId,
      requestsPerDay:
        formValues.requestsPerDay.trim() === ''
          ? Number.NaN
          : Number(formValues.requestsPerDay),
      avgInputTokens:
        formValues.avgInputTokens.trim() === ''
          ? Number.NaN
          : Number(formValues.avgInputTokens),
      avgOutputTokens:
        formValues.avgOutputTokens.trim() === ''
          ? Number.NaN
          : Number(formValues.avgOutputTokens),
      daysPerMonth:
        formValues.daysPerMonth.trim() === ''
          ? Number.NaN
          : Number(formValues.daysPerMonth),
    };

    const parsed = WorkloadInputSchema.safeParse(rawCandidate);
    if (parsed.success) {
      return {
        valid: true as const,
        errors: {} as FieldErrors,
        comparison: compareAllModels(parsed.data),
      };
    }

    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof WorkloadFormValues | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return {
      valid: false as const,
      errors: fieldErrors,
      comparison: null,
    };
  }, [formValues]);

  const handleApplyPreset = (preset: WorkloadInput) => {
    setFormValues(toFormValues(preset));
  };

  const handleReset = () => {
    setFormValues(toFormValues(DEFAULT_INPUT));
  };

  const handleSelectBaseline = (modelId: string) => {
    setFormValues((prev) => ({
      ...prev,
      currentModelId: modelId,
    }));
  };

  const handleExportCsv = () => {
    if (!parsedValidation.valid) {
      return;
    }
    const csv = exportComparisonCsv(parsedValidation.comparison);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = parsedValidation.comparison.input.workloadName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    link.href = url;
    link.download = `${slug || 'llm-cost-comparison'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const comparison = parsedValidation.comparison;

  const tierSummary = useMemo(() => {
    const tiers: CatalogTier[] = ['flagship', 'mid', 'smallest'];
    return tiers.map((tier) => {
      const models = MODEL_CATALOG.filter((m) => m.tier === tier);
      const minIn = Math.min(...models.map((m) => m.input));
      const maxIn = Math.max(...models.map((m) => m.input));
      return {
        tier,
        label: TIER_LABELS[tier],
        models,
        priceRange: `${formatPer1MRate(minIn)}–${formatPer1MRate(maxIn)} / 1M in`,
      };
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1240px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#calculator"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            TokenLedger
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#calculator"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Calculator
            </a>
            <a
              href="#model-tiers"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Model Tiers
            </a>
            <a
              href="#methodology"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Methodology
            </a>
            <a
              href="#pricing-sources"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing Sources
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!parsedValidation.valid}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section id="calculator" className="max-w-[1240px] mx-auto px-6 pt-10 pb-14">
          <div className="max-w-2xl mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              Deterministic LLM Cost Optimizer
            </h1>
            <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
              Model your monthly token spend and compare verified list rates across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq using transparent TypeScript math.
            </p>
          </div>

          <div className="flex flex-col lg:flex-row items-start gap-6">
            <div className="w-full lg:w-[380px] shrink-0">
              <WorkloadForm
                values={formValues}
                errors={parsedValidation.errors}
                onChange={setFormValues}
                onApplyPreset={handleApplyPreset}
                onReset={handleReset}
              />
            </div>

            <div className="flex-1 min-w-0 w-full space-y-6">
              {comparison ? (
                <>
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Monthly Baseline Spend
                      </div>
                      <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono-tabular">
                        {formatUsd(comparison.baseline.monthlyTotalCostUsd)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 font-mono-tabular truncate">
                        {comparison.baseline.model.name}
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Annual Run-Rate
                      </div>
                      <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono-tabular">
                        {formatUsd(comparison.baseline.annualCostUsd)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 font-mono-tabular">
                        {formatUsd(comparison.baseline.dailyCostUsd)} / active day
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Cost / 1k Requests
                      </div>
                      <div className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono-tabular">
                        {formatUsd(comparison.baseline.costPer1kRequestsUsd)}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 font-mono-tabular">
                        {formatCompactNumber(comparison.baseline.monthlyRequests)} req / mo
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs font-medium text-slate-500">
                        Lowest-Cost Alternative
                      </div>
                      <div className="mt-1.5 text-2xl font-semibold text-emerald-700 font-mono-tabular">
                        {comparison.maxAnnualSavingsUsd > 0
                          ? `-${formatUsd(comparison.maxAnnualSavingsUsd)}/yr`
                          : 'Optimal'}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 truncate">
                        {comparison.lowestCostModel.model.name} ({formatUsd(comparison.lowestCostModel.monthlyTotalCostUsd)}/mo)
                      </div>
                    </div>
                  </div>

                  <ComparisonTable
                    rows={comparison.comparisons}
                    onSelectBaseline={handleSelectBaseline}
                  />
                </>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <h2 className="text-base font-semibold text-slate-900">
                    Fix highlighted workload fields to calculate spend
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
                    All traffic volumes and token counts must be positive whole numbers validated by the Zod workload schema.
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    Restore Default Workload
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          id="model-tiers"
          className="border-t border-slate-200 bg-white py-14"
        >
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="max-w-2xl mb-8">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Model Tiers
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Verified models grouped by vendor tier classifications from PRICING_SOURCES.md (DeepSeek has no mid tier; unclassified models appear in the comparison table).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {tierSummary.map((group) => (
                <div
                  key={group.tier}
                  className="border border-slate-200 rounded-xl p-6 bg-slate-50/50"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {group.label}
                    </h3>
                    <span className="text-xs font-mono-tabular text-slate-500">
                      {group.priceRange}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-3 divide-y divide-slate-200/70">
                    {group.models.map((model) => (
                      <li key={model.id} className="pt-3 first:pt-0">
                        <div className="flex items-center justify-between text-sm font-medium text-slate-900">
                          <span>{model.name}</span>
                          <span className="text-xs font-normal text-slate-500">
                            {model.provider}
                          </span>
                        </div>
                        <div className="mt-1 text-xs font-mono-tabular text-slate-600">
                          {formatPer1MRate(model.input)} in · {formatPer1MRate(model.output)} out
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="methodology"
          className="border-t border-slate-200 bg-slate-50 py-14"
        >
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  Deterministic Cost Methodology
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Every dollar figure in TokenLedger is calculated directly in TypeScript from verified list prices checked {PRICING_SNAPSHOT_DATE}. No LLM is ever used for arithmetic or cost estimation.
                </p>
              </div>
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm text-slate-700">
                <div>
                  <h3 className="font-semibold text-slate-900">
                    1. Monthly Token Volume
                  </h3>
                  <p className="mt-1 font-mono-tabular text-xs text-slate-600">
                    Monthly Input Tokens = Requests/Day × Active Days/Month × Avg Input Tokens
                  </p>
                  <p className="mt-0.5 font-mono-tabular text-xs text-slate-600">
                    Monthly Output Tokens = Requests/Day × Active Days/Month × Avg Output Tokens
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="font-semibold text-slate-900">
                    2. Spend & Prompt-Length Tiering
                  </h3>
                  <p className="mt-1 font-mono-tabular text-xs text-slate-600">
                    Monthly Spend = (Input Tokens / 1M × Input Rate) + (Output Tokens / 1M × Output Rate)
                  </p>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Models with prompt-length pricing tiers (such as Claude Haiku 5.5 above 100k input tokens) automatically switch to the verified long-context rate.
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="font-semibold text-slate-900">
                    3. Committed Capacity Assumption
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Meterline committed capacity is modeled as a flat {(METERLINE_COMMITTED_CAPACITY_DISCOUNT * 100).toFixed(0)}% discount off list prices as of {PRICING_SNAPSHOT_DATE}.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="pricing-sources"
          className="border-t border-slate-200 bg-white py-14"
        >
          <div className="max-w-[1240px] mx-auto px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  Pricing Sources
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Verified list prices per 1M tokens · Checked {PRICING_SNAPSHOT_DATE}
                </p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th scope="col" className="py-2.5 pl-6 pr-3">Model</th>
                    <th scope="col" className="py-2.5 px-3">Provider</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Input / 1M</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Cache Read / 1M</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Output / 1M</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Batch (In / Out)</th>
                    <th scope="col" className="py-2.5 pl-3 pr-6 text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {MODEL_CATALOG.map((model) => (
                    <tr key={model.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pl-6 pr-3 font-medium text-slate-900">
                        {model.name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{model.provider}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {formatPer1MRate(model.input)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-500">
                        {formatPer1MRate(model.cacheRead)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {formatPer1MRate(model.output)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-500">
                        {model.batchInput !== null && model.batchOutput !== null
                          ? `${formatPer1MRate(model.batchInput)} / ${formatPer1MRate(model.batchOutput)}`
                          : model.provider === 'Mistral'
                            ? 'UNVERIFIED'
                            : 'Not listed'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right">
                        <a
                          href={model.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          Official Pricing
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6">
        <div className="max-w-[1240px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>TokenLedger · Deterministic LLM Cost Optimizer</span>
          <span>List prices checked {PRICING_SNAPSHOT_DATE} · Meterline committed capacity = 20% off list</span>
        </div>
      </footer>
    </div>
  );
}
