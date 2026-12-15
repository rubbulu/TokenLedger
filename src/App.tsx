import { useCallback, useEffect, useMemo, useState } from 'react';
import { ReportSharePanel } from './components/ReportSharePanel';
import { SavingsCallouts } from './components/SavingsCallouts';
import { SavingsOverview } from './components/SavingsOverview';
import { WorkloadForm } from './components/WorkloadForm';
import { WorkloadIntake } from './components/WorkloadIntake';
import { WorkloadLineResults } from './components/WorkloadLineResults';
import { formatPer1MRate } from './lib/format';
import {
  MODEL_CATALOG,
  PRICING_SNAPSHOT_DATE,
} from './lib/pricing';
import {
  type InferredFieldFlags,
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

function extractReportIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/r\/([A-Za-z0-9]{10})\/?$/);
  return match ? match[1] : null;
}

export default function App() {
  const [formState, setFormState] = useState<WorkloadFormState>(() =>
    loadWorkloadFormStateFromStorage(),
  );
  const [savingsReport, setSavingsReport] = useState<WorkloadSavingsReport | null>(
    null,
  );
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [sharedReportLoading, setSharedReportLoading] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? Boolean(extractReportIdFromPath(window.location.pathname))
      : false,
  );
  const [sharedReportError, setSharedReportError] = useState<string | null>(null);
  const [inferredByLineId, setInferredByLineId] = useState<
    Record<string, InferredFieldFlags>
  >({});
  const [submitAttemptError, setSubmitAttemptError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    saveWorkloadFormStateToStorage(formState);
  }, [formState]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const loadRouteReport = async (pathname: string) => {
      const routeId = extractReportIdFromPath(pathname);
      if (!routeId) {
        return;
      }

      setSharedReportLoading(true);
      setSharedReportError(null);
      try {
        const response = await fetch(`/api/reports/${encodeURIComponent(routeId)}`);
        const payload = (await response.json().catch(() => null)) as
          | { id?: string; report?: WorkloadSavingsReport; error?: string }
          | null;

        if (!response.ok || !payload?.report) {
          setSharedReportError(
            payload?.error ?? 'That saved report could not be found.',
          );
          return;
        }

        const loadedReport = payload.report;
        setFormState({
          version: 1,
          lines: loadedReport.input.lines.map((line) => ({
            id: line.id,
            name: line.name,
            currentModelId: line.currentModelId,
            requestsPerMonth: String(line.requestsPerMonth),
            avgInputTokens: String(line.avgInputTokens),
            avgOutputTokens: String(line.avgOutputTokens),
            taskType: line.taskType,
            qualityRequirement: line.qualityRequirement,
            repeatedPrefixPct: line.repeatedPrefixPct,
            batchablePct: line.batchablePct,
          })),
        });
        setInferredByLineId({});
        setSavingsReport(loadedReport);
        setSavedReportId(payload.id ?? routeId);
      } catch {
        setSharedReportError('Could not load that saved report right now.');
      } finally {
        setSharedReportLoading(false);
      }
    };

    void loadRouteReport(window.location.pathname);
    const onPopState = () => {
      void loadRouteReport(window.location.pathname);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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
    setInferredByLineId((prev) => {
      if (!prev[lineId]?.[field]) {
        return prev;
      }
      return {
        ...prev,
        [lineId]: {
          ...prev[lineId],
          [field]: false,
        },
      };
    });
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
    setInferredByLineId((prev) => {
      if (!prev[lineId]) {
        return prev;
      }
      const next = { ...prev };
      delete next[lineId];
      return next;
    });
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
    setInferredByLineId({});
    setFormState(createSampleWorkloadFormState());
  };

  const handleReset = () => {
    setSubmitAttemptError(null);
    setInferredByLineId({});
    setFormState(createDefaultWorkloadFormState());
    setSavingsReport(null);
    setSavedReportId(null);
    setSharedReportError(null);
    if (
      typeof window !== 'undefined' &&
      extractReportIdFromPath(window.location.pathname)
    ) {
      window.history.pushState(null, '', '/');
    }
  };

  const handleApplyExtractedLines = (
    drafts: WorkloadLineDraft[],
    nextInferredByLineId: Record<string, InferredFieldFlags>,
  ) => {
    setSubmitAttemptError(null);
    setFormState({
      version: 1,
      lines: drafts,
    });
    setInferredByLineId(nextInferredByLineId);
    // Do not calculate anything until the user clicks Calculate savings.
    setSavingsReport(null);
    setSavedReportId(null);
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
    setSavedReportId(null);
    setSharedReportError(null);
  };

  const handleEnsureReportSaved = useCallback(async (): Promise<string> => {
    if (!savingsReport) {
      throw new Error('Calculate savings before saving or emailing a report.');
    }
    if (savedReportId && !isReportStale) {
      return savedReportId;
    }

    const response = await fetch('/api/save-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: savingsReport.input }),
    });

    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const errMsg =
        payload &&
        typeof payload === 'object' &&
        'error' in payload &&
        typeof (payload as { error?: unknown }).error === 'string'
          ? (payload as { error: string }).error
          : 'Could not save report right now.';
      throw new Error(errMsg);
    }

    const data = payload as { id?: string };
    if (!data.id) {
      throw new Error('Server did not return a report ID.');
    }

    setSavedReportId(data.id);
    return data.id;
  }, [isReportStale, savedReportId, savingsReport]);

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

          <WorkloadIntake onApplyExtractedLines={handleApplyExtractedLines} />

          <WorkloadForm
            lines={formState.lines}
            errorsByLineId={validation.errorsByLineId}
            inferredByLineId={inferredByLineId}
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
          {sharedReportLoading && (
            <div
              role="status"
              className="mb-6 bg-white border border-slate-200 rounded-xl px-5 py-4 text-sm text-slate-700"
            >
              Loading saved report…
            </div>
          )}

          {sharedReportError && (
            <div
              role="alert"
              className="mb-6 bg-red-50 border border-red-300 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-800"
            >
              <span>{sharedReportError}</span>
              <button
                type="button"
                onClick={handleReset}
                className="text-sm font-semibold text-red-900 underline self-start sm:self-auto"
              >
                Start fresh
              </button>
            </div>
          )}

          {savingsReport ? (
            <div className="space-y-6">
              <SavingsOverview
                report={savingsReport}
                isReportStale={isReportStale}
                onRecalculate={handleCalculateSavings}
              />

              <ReportSharePanel
                savedReportId={isReportStale ? null : savedReportId}
                onEnsureReportSaved={handleEnsureReportSaved}
              />

              <SavingsCallouts
                report={savingsReport}
                savedReportId={isReportStale ? null : savedReportId}
                onEnsureReportSaved={handleEnsureReportSaved}
              />

              <WorkloadLineResults lineResults={savingsReport.lineResults} />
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
