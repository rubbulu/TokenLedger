import React, { useMemo, useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, Layers } from 'lucide-react';
import { formatCurrency } from '../lib/format';
import {
  PriceDropAlertEmailSchema,
  getSavingsCalloutState,
} from '../lib/results-callouts';
import type { WorkloadSavingsReport } from '../lib/workload-savings';

interface SavingsCalloutsProps {
  report: WorkloadSavingsReport;
  savedReportId?: string | null;
  onEnsureReportSaved?: () => Promise<string>;
}

export const SavingsCallouts: React.FC<SavingsCalloutsProps> = ({
  report,
  savedReportId = null,
  onEnsureReportSaved,
}) => {
  const state = useMemo(() => getSavingsCalloutState(report), [report]);
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alertOutcome, setAlertOutcome] = useState<{
    email: string;
    emailSent: boolean;
    message: string;
    reportPath: string | null;
  } | null>(null);

  if (!state.showMeterlinePanel && !state.isAlreadyEfficient) {
    return null;
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = PriceDropAlertEmailSchema.safeParse(email);
    if (!parsed.success) {
      setEmailError(
        parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
      );
      return;
    }

    setEmailError(null);
    setIsSubmitting(true);

    try {
      let reportId = savedReportId;
      if (!reportId && onEnsureReportSaved) {
        reportId = await onEnsureReportSaved();
      }

      const response = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          email: parsed.data,
          kind: 'price_alert',
          website,
        }),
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
            : 'Could not save your price-drop alert right now.';
        setEmailError(errMsg);
        return;
      }

      const data = payload as {
        emailSent?: boolean;
        message?: string;
        reportPath?: string | null;
      };

      setAlertOutcome({
        email: parsed.data,
        emailSent: Boolean(data.emailSent),
        message:
          data.message ??
          `Price-drop alerts saved for ${parsed.data}.`,
        reportPath: data.reportPath ?? (reportId ? `/r/${reportId}` : null),
      });
    } catch (err) {
      setEmailError(
        err instanceof Error
          ? err.message
          : 'Could not reach the server right now. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const stackSummary = state.watchedModels
    .map((m) => `${m.name} (${m.provider})`)
    .join(' · ');

  return (
    <div className="space-y-4">
      {state.showMeterlinePanel && (
        <section
          aria-labelledby="meterline-callout-heading"
          className="bg-white border border-blue-300 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="flex items-center gap-2 text-blue-700">
                <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold tracking-wide">
                  Meterline Committed Capacity
                </span>
              </div>
              <h3
                id="meterline-callout-heading"
                className="text-lg font-semibold text-slate-900"
              >
                Capture more from your steady monthly baseline with committed capacity
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                After model downgrade, routing, prompt caching, and batching, your portfolio still spends{' '}
                <span className="font-semibold text-slate-900 font-mono-tabular">
                  {formatCurrency(state.preMeterlineMonthlySpendUsd)}/mo
                </span>{' '}
                at list rates. Meterline&apos;s baseline 20% committed-capacity discount captures{' '}
                <span className="font-semibold text-blue-700 font-mono-tabular">
                  {formatCurrency(report.totals.meterlineSavingUsd)}/mo
                </span>{' '}
                ({formatCurrency(report.totals.meterlineSavingUsd * 12)}/yr) on top of architectural savings—and reserving steady-state throughput across predictable baseline volume can lock in lower effective unit rates without changing prompts or output quality.
              </p>
            </div>

            <div className="lg:border-l lg:border-slate-200 lg:pl-6 shrink-0 space-y-1">
              <div className="text-xs font-medium text-slate-600">
                Meterline 20% Contribution
              </div>
              <div className="text-2xl font-bold text-blue-700 font-mono-tabular">
                {formatCurrency(report.totals.meterlineSavingUsd)}/mo
              </div>
              <div className="text-xs text-slate-600 font-mono-tabular">
                {formatCurrency(report.totals.meterlineSavingUsd * 12)}/yr · Remaining spend{' '}
                {formatCurrency(report.totals.optimisedMonthlyCostUsd)}/mo
              </div>
            </div>
          </div>
        </section>
      )}

      {state.isAlreadyEfficient && (
        <section
          aria-labelledby="low-savings-heading"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold">
                Honest Stack Assessment
              </span>
            </div>
            <h3
              id="low-savings-heading"
              className="text-lg font-semibold text-slate-900"
            >
              You&apos;re already running efficiently
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
              Estimated monthly savings across your workload total{' '}
              <span className="font-semibold text-slate-900 font-mono-tabular">
                {formatCurrency(report.totals.totalMonthlySavingUsd)}/mo
              </span>{' '}
              ({formatCurrency(report.totals.totalAnnualSavingUsd)}/yr). At your current model mix, token shapes, and quality requirements, switching models or adding engineering complexity would save little on today&apos;s verified list prices—so we won&apos;t invent extra savings.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2 text-slate-900">
              <Bell className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
              <h4 className="text-sm font-semibold">
                Tell me when prices drop for my stack
              </h4>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Watching: {stackSummary}
            </p>

            {alertOutcome ? (
              <div
                role="status"
                className={`mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
                  alertOutcome.emailSent
                    ? 'bg-slate-50 border-slate-200 text-slate-800'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-2">
                  {alertOutcome.emailSent ? (
                    <CheckCircle2
                      className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle
                      className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {alertOutcome.message}{' '}
                    {alertOutcome.reportPath && (
                      <a
                        href={alertOutcome.reportPath}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        View saved report ({alertOutcome.reportPath})
                      </a>
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertOutcome(null)}
                  className="text-xs font-semibold text-blue-700 hover:underline self-start sm:self-auto whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Change email
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-3 flex flex-col sm:flex-row sm:items-start gap-3 max-w-xl"
              >
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="price-drop-website">Website</label>
                  <input
                    id="price-drop-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <label
                    htmlFor="price-drop-email"
                    className="block text-xs font-medium text-slate-800 mb-1"
                  >
                    Email address
                  </label>
                  <input
                    id="price-drop-email"
                    type="email"
                    maxLength={254}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) {
                        setEmailError(null);
                      }
                    }}
                    placeholder="you@company.com"
                    aria-invalid={Boolean(emailError)}
                    aria-describedby={
                      emailError ? 'price-drop-email-error' : 'price-drop-email-help'
                    }
                    className={`w-full min-h-[44px] px-3 py-2 text-sm bg-white border rounded-lg text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                      emailError ? 'border-red-600' : 'border-slate-300'
                    }`}
                  />
                  <p id="price-drop-email-help" className="mt-1 text-xs text-slate-600">
                    Saves your stack alert and emails a link to your report.
                  </p>
                  {emailError && (
                    <p
                      id="price-drop-email-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-red-700"
                    >
                      {emailError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="sm:mt-5 inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {isSubmitting ? 'Saving…' : 'Notify me'}
                </button>
              </form>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
