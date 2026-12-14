import { useEffect, useMemo, useState } from 'react';
import { WorkloadForm } from './components/WorkloadForm';
import { formatPer1MRate } from './lib/format';
import {
  MODEL_CATALOG,
  PRICING_SNAPSHOT_DATE,
} from './lib/pricing';
import {
  MAX_WORKLOAD_LINES,
  MIN_WORKLOAD_LINES,
  type WorkloadLineDraft,
  type WorkloadLineField,
  validateWorkloadLines,
} from './lib/schema';
import {
  createDefaultWorkloadLines,
  createNewWorkloadLine,
  createSampleWorkloadLines,
  duplicateWorkloadLine,
  loadWorkloadLinesFromStorage,
  saveWorkloadLinesToStorage,
} from './lib/workload-storage';

export default function App() {
  const [lines, setLines] = useState<WorkloadLineDraft[]>(() =>
    loadWorkloadLinesFromStorage(),
  );

  useEffect(() => {
    saveWorkloadLinesToStorage(lines);
  }, [lines]);

  const validation = useMemo(() => validateWorkloadLines(lines), [lines]);

  const invalidLineCount = useMemo(
    () =>
      Object.values(validation.errorsByLineId).filter(
        (errors) => Object.keys(errors).length > 0,
      ).length,
    [validation.errorsByLineId],
  );

  const handleUpdateLine = <K extends WorkloadLineField>(
    lineId: string,
    field: K,
    value: WorkloadLineDraft[K],
  ) => {
    setLines((prev) =>
      prev.map((line) =>
        line.id === lineId ? { ...line, [field]: value } : line,
      ),
    );
  };

  const handleAddLine = () => {
    setLines((prev) => {
      if (prev.length >= MAX_WORKLOAD_LINES) {
        return prev;
      }
      return [...prev, createNewWorkloadLine(prev.length + 1)];
    });
  };

  const handleDuplicateLine = (lineId: string) => {
    setLines((prev) => {
      if (prev.length >= MAX_WORKLOAD_LINES) {
        return prev;
      }
      const targetIndex = prev.findIndex((line) => line.id === lineId);
      if (targetIndex === -1) {
        return prev;
      }
      const duplicated = duplicateWorkloadLine(prev[targetIndex]);
      return [
        ...prev.slice(0, targetIndex + 1),
        duplicated,
        ...prev.slice(targetIndex + 1),
      ];
    });
  };

  const handleRemoveLine = (lineId: string) => {
    setLines((prev) => {
      if (prev.length <= MIN_WORKLOAD_LINES) {
        return prev;
      }
      return prev.filter((line) => line.id !== lineId);
    });
  };

  const handleLoadSample = () => {
    setLines(createSampleWorkloadLines());
  };

  const handleReset = () => {
    setLines(createDefaultWorkloadLines());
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
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Load Sample Workload
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section id="workloads" className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-12">
          <div className="max-w-2xl mb-6">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              LLM Workload Portfolio
            </h1>
            <p className="mt-2.5 text-base text-slate-700 leading-relaxed">
              Define up to 10 production LLM workloads—models, monthly request volumes, token shapes, quality targets, repeated-prefix caching eligibility, and 24-hour batch tolerance. Your entries are saved automatically in this browser.
            </p>
          </div>

          <WorkloadForm
            lines={lines}
            errorsByLineId={validation.errorsByLineId}
            formError={validation.formError}
            onUpdateLine={handleUpdateLine}
            onAddLine={handleAddLine}
            onDuplicateLine={handleDuplicateLine}
            onRemoveLine={handleRemoveLine}
            onLoadSample={handleLoadSample}
            onReset={handleReset}
          />

          <div
            aria-live="polite"
            className="mt-6 bg-white border border-slate-200 rounded-xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {validation.valid
                  ? 'Workload configuration valid and saved'
                  : `Attention needed on ${invalidLineCount} workload line${invalidLineCount === 1 ? '' : 's'}`}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {validation.valid
                  ? 'All fields pass schema validation and persist across page reloads. Cost breakdown and optimization results will appear here once enabled.'
                  : 'Fix the highlighted fields above to validate your workload portfolio.'}
              </p>
            </div>
            <span className="text-xs font-medium text-slate-700 font-mono-tabular whitespace-nowrap shrink-0">
              {lines.length} / {MAX_WORKLOAD_LINES} lines
            </span>
          </div>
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
