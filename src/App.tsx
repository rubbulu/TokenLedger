import { useEffect, useMemo, useState } from 'react';
import { WorkloadForm } from './components/WorkloadForm';
import { formatPer1MRate, formatUsd } from './lib/format';
import {
  MODEL_CATALOG,
  PRICING_SNAPSHOT_DATE,
} from './lib/pricing';
import {
  MAX_WORKLOAD_LINES,
  MIN_WORKLOAD_LINES,
  type WorkloadFormState,
  type WorkloadLineDraft,
  type WorkloadLineField,
  validateWorkloadForm,
} from './lib/schema';
import {
  calculateWorkloadSavings,
  type WorkloadSavingsReport,
} from './lib/workload-savings';
import {
  createDefaultWorkloadFormState,
  createNewWorkloadLine,
  createSampleWorkloadFormState,
  duplicateWorkloadLine,
  loadWorkloadFormStateFromStorage,
  saveWorkloadFormStateToStorage,
} from './lib/workload-storage';

export default function App() {
  const [formState, setFormState] = useState<WorkloadFormState>(() =>
    loadWorkloadFormStateFromStorage(),
  );
  const [savingsReport, setSavingsReport] = useState<WorkloadSavingsReport | null>(
    null,
  );
  const [submitAttemptError, setSubmitAttemptError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    saveWorkloadFormStateToStorage(formState);
  }, [formState]);

  const validation = useMemo(
    () => validateWorkloadForm(formState),
    [formState],
  );

  const invalidLineCount = useMemo(
    () =>
      Object.values(validation.errorsByLineId).filter(
        (errors) => Object.keys(errors).length > 0,
      ).length,
    [validation.errorsByLineId],
  );

  const isReportStale = useMemo(() => {
    if (!savingsReport) {
      return false;
    }
    if (!validation.valid || !validation.workload) {
      return true;
    }
    return (
      JSON.stringify(savingsReport.input) !== JSON.stringify(validation.workload)
    );
  }, [savingsReport, validation]);

  const handleUpdateLine = <K extends WorkloadLineField>(
    lineId: string,
    field: K,
    value: WorkloadLineDraft[K],
  ) => {
    setSubmitAttemptError(null);
    setFormState((prev) => ({
      ...prev,
      lines: prev.lines.map((line) =>
        line.id === lineId ? { ...line, [field]: value } : line,
      ),
    }));
  };

  const handleAddLine = () => {
    setSubmitAttemptError(null);
    setFormState((prev) => {
      if (prev.lines.length >= MAX_WORKLOAD_LINES) {
        return prev;
      }
      return {
        ...prev,
        lines: [...prev.lines, createNewWorkloadLine(prev.lines.length + 1)],
      };
    });
  };

  const handleDuplicateLine = (lineId: string) => {
    setSubmitAttemptError(null);
    setFormState((prev) => {
      if (prev.lines.length >= MAX_WORKLOAD_LINES) {
        return prev;
      }
      const targetIndex = prev.lines.findIndex((line) => line.id === lineId);
      if (targetIndex === -1) {
        return prev;
      }
      const duplicated = duplicateWorkloadLine(prev.lines[targetIndex]);
      return {
        ...prev,
        lines: [
          ...prev.lines.slice(0, targetIndex + 1),
          duplicated,
          ...prev.lines.slice(targetIndex + 1),
        ],
      };
    });
  };

  const handleRemoveLine = (lineId: string) => {
    setSubmitAttemptError(null);
    setFormState((prev) => {
      if (prev.lines.length <= MIN_WORKLOAD_LINES) {
        return prev;
      }
      return {
        ...prev,
        lines: prev.lines.filter((line) => line.id !== lineId),
      };
    });
  };

  const handleLoadSample = () => {
    setSubmitAttemptError(null);
    setFormState(createSampleWorkloadFormState());
  };

  const handleReset = () => {
    setSubmitAttemptError(null);
    setFormState(createDefaultWorkloadFormState());
    setSavingsReport(null);
  };

  const handleCalculateSavings = () => {
    const currentValidation = validateWorkloadForm(formState);
    if (!currentValidation.valid || !currentValidation.workload) {
      setSubmitAttemptError(
        'Fix the highlighted fields in your workload lines before calculating savings.',
      );
      return;
    }

    setSubmitAttemptError(null);
    const nextReport = calculateWorkloadSavings(currentValidation.workload);
    setSavingsReport(nextReport);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#workloads"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
          >
            TokenLedger
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700"
          >
            <a
              href="#workloads"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
            >
              Workloads
            </a>
            <a
              href="#savings-totals"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
            >
              Savings Totals
            </a>
            <a
              href="#pricing-sources"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
            >
              Pricing Sources
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Load Sample Workload
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section
          id="workloads"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-10"
        >
          <div className="max-w-2xl mb-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              LLM Workload Portfolio
            </h1>
            <p className="mt-2.5 text-base text-slate-700 leading-relaxed">
              Define up to 10 production LLM workloads—models, monthly request volumes, token shapes, quality targets, repeated-prefix caching eligibility, and 24-hour batch tolerance. Click Calculate savings to run the optimization lever engine.
            </p>
          </div>

          <WorkloadForm
            lines={formState.lines}
            errorsByLineId={validation.errorsByLineId}
            formError={submitAttemptError ?? validation.formError}
            onUpdateLine={handleUpdateLine}
            onAddLine={handleAddLine}
            onDuplicateLine={handleDuplicateLine}
            onRemoveLine={handleRemoveLine}
            onLoadSample={handleLoadSample}
            onReset={handleReset}
            onCalculate={handleCalculateSavings}
          />
        </section>

        <section
          id="savings-totals"
          aria-labelledby="savings-totals-heading"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-14"
        >
          {savingsReport ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-200">
                <div>
                  <h2
                    id="savings-totals-heading"
                    className="text-lg font-semibold text-slate-900"
                  >
                    Raw Savings Totals
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {savingsReport.totals.lineCount} workload line{savingsReport.totals.lineCount === 1 ? '' : 's'} evaluated by optimizeWorkloadLine ·{' '}
                    {isReportStale
                      ? 'Inputs changed since last run — click Calculate savings to update.'
                      : 'Results match current workload inputs.'}
                  </p>
                </div>
                {isReportStale && (
                  <button
                    type="button"
                    onClick={handleCalculateSavings}
                    className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Recalculate savings
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="py-1">
                  <div className="text-xs font-medium text-slate-600">
                    Current Monthly Cost
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.currentMonthlyCostUsd)}
                  </div>
                </div>

                <div className="py-1">
                  <div className="text-xs font-medium text-slate-600">
                    Optimised Monthly Cost
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.optimisedMonthlyCostUsd)}
                  </div>
                </div>

                <div className="py-1">
                  <div className="text-xs font-medium text-slate-600">
                    Total Monthly Saving
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-emerald-700 font-mono-tabular">
                    {formatUsd(savingsReport.totals.totalMonthlySavingUsd)}
                  </div>
                </div>

                <div className="py-1">
                  <div className="text-xs font-medium text-slate-600">
                    Total Annual Saving
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-emerald-700 font-mono-tabular">
                    {formatUsd(savingsReport.totals.totalAnnualSavingUsd)}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
                <div>
                  <div className="text-xs text-slate-600">1. Downgrade</div>
                  <div className="mt-0.5 font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.downgradeSavingUsd)}/mo
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-600">2. Routing</div>
                  <div className="mt-0.5 font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.routingSavingUsd)}/mo
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-600">3. Caching</div>
                  <div className="mt-0.5 font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.cachingSavingUsd)}/mo
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-600">4. Batch</div>
                  <div className="mt-0.5 font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.batchSavingUsd)}/mo
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-600">5. Meterline 20%</div>
                  <div className="mt-0.5 font-semibold text-slate-900 font-mono-tabular">
                    {formatUsd(savingsReport.totals.meterlineSavingUsd)}/mo
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th scope="col" className="py-2 pr-4">Line</th>
                      <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">Current / mo</th>
                      <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">Optimised / mo</th>
                      <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">Monthly Saving</th>
                      <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">Annual Saving</th>
                      <th scope="col" className="py-2 pl-3 text-right whitespace-nowrap">Already Efficient</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {savingsReport.lineResults.map(({ lineId, lineName, result }) => (
                      <tr key={lineId}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {lineName}
                          <div className="text-xs font-normal text-slate-600 font-mono-tabular">
                            {result.input.currentModelId} · {result.downgrade.recommendation}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                          {formatUsd(result.currentMonthlyCostUsd)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800 whitespace-nowrap">
                          {formatUsd(result.optimisedMonthlyCostUsd)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-emerald-700 whitespace-nowrap">
                          {formatUsd(result.totalMonthlySavingUsd)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-emerald-700 whitespace-nowrap">
                          {formatUsd(result.totalAnnualSavingUsd)}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                          {result.alreadyEfficient ? 'Yes' : 'No'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div
              aria-live="polite"
              className="bg-white border border-slate-200 rounded-xl px-5 py-5 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <h2
                  id="savings-totals-heading"
                  className="text-sm font-semibold text-slate-900"
                >
                  {validation.valid
                    ? 'Ready to calculate savings'
                    : `Attention needed on ${invalidLineCount} workload line${invalidLineCount === 1 ? '' : 's'}`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {validation.valid
                    ? 'Click "Calculate savings" above to run the 5-lever engine across your configured workload lines.'
                    : 'Fix the highlighted fields above, then click "Calculate savings".'}
                </p>
              </div>
              <span className="text-xs font-medium text-slate-700 font-mono-tabular whitespace-nowrap shrink-0">
                {formState.lines.length} / {MAX_WORKLOAD_LINES} lines
              </span>
            </div>
          )}
        </section>

        <section
          id="pricing-sources"
          className="border-t border-slate-200 bg-white py-12"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Pricing Sources
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Verified list prices per 1M tokens from PRICING_CATALOG · Checked {PRICING_SNAPSHOT_DATE} (gpt-6.3-astra checked 2026-12-13)
              </p>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700">
                    <th scope="col" className="py-2.5 pl-6 pr-3">Model</th>
                    <th scope="col" className="py-2.5 px-3">Provider</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Input / 1M</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Cache Read / 1M</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Output / 1M</th>
                    <th scope="col" className="py-2.5 px-3 text-right">Batch (In / Out)</th>
                    <th scope="col" className="py-2.5 pl-3 pr-6 text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {MODEL_CATALOG.map((model) => (
                    <tr key={model.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pl-6 pr-3 font-medium text-slate-900">
                        {model.name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{model.provider}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800">
                        {formatPer1MRate(model.input)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {formatPer1MRate(model.cacheRead)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-800">
                        {formatPer1MRate(model.output)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700">
                        {model.batchInput !== null && model.batchOutput !== null
                          ? `${formatPer1MRate(model.batchInput)} / ${formatPer1MRate(model.batchOutput)}`
                          : model.unverifiedNotes?.some((n) => n.includes('batch'))
                            ? 'UNVERIFIED'
                            : 'Not listed'}
                      </td>
                      <td className="py-2.5 pl-3 pr-6 text-right">
                        <a
                          href={model.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <span>TokenLedger · Deterministic LLM Cost Optimizer</span>
          <span>List prices checked {PRICING_SNAPSHOT_DATE} · Saved locally in browser storage</span>
        </div>
      </footer>
    </div>
  );
}
