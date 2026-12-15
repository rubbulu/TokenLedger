import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Mail,
} from 'lucide-react';
import {
  LeadSubmissionSchema,
  MONTHLY_SPEND_BAND_OPTIONS,
} from '../lib/reports-schema';

interface ReportSharePanelProps {
  savedReportId: string | null;
  onEnsureReportSaved: () => Promise<string>;
}

export const ReportSharePanel: React.FC<ReportSharePanelProps> = ({
  savedReportId,
  onEnsureReportSaved,
}) => {
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [saveLinkError, setSaveLinkError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [spendBand, setSpendBand] = useState('');
  const [website, setWebsite] = useState('');

  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadOutcome, setLeadOutcome] = useState<{
    message: string;
    reportPath: string | null;
  } | null>(null);

  const reportPath = savedReportId ? `/r/${savedReportId}` : null;
  const fullReportUrl =
    reportPath && typeof window !== 'undefined'
      ? `${window.location.origin}${reportPath}`
      : reportPath;

  const handleSaveLink = async () => {
    setSaveLinkError(null);
    setIsSavingLink(true);
    try {
      await onEnsureReportSaved();
    } catch (err) {
      setSaveLinkError(
        err instanceof Error
          ? err.message
          : 'Could not save a shareable report link right now.',
      );
    } finally {
      setIsSavingLink(false);
    }
  };

  const handleCopyLink = async () => {
    if (!fullReportUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(fullReportUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleSubmitLead = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLeadError(null);
    setLeadOutcome(null);

    const parsed = LeadSubmissionSchema.safeParse({
      email,
      company,
      role,
      spendBand,
      kind: 'report_email',
      website,
    });

    if (!parsed.success) {
      setLeadError(
        parsed.error.issues[0]?.message ?? 'Please check your email and fields.',
      );
      return;
    }

    setIsSubmittingLead(true);
    try {
      const reportId = await onEnsureReportSaved();

      const response = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId,
          email: parsed.data.email,
          company: parsed.data.company,
          role: parsed.data.role,
          spendBand: parsed.data.spendBand,
          kind: 'report_email',
          website: parsed.data.website,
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
            : 'Could not send your report right now. Please try again shortly.';
        setLeadError(errMsg);
        return;
      }

      const data = payload as {
        saved?: boolean;
        reportPath?: string | null;
        message?: string;
      };

      setLeadOutcome({
        message:
          data.message ??
          "We've also emailed it to you (email delivery works for the demo account only).",
        reportPath: data.reportPath ?? `/r/${reportId}`,
      });
    } catch (err) {
      setLeadError(
        err instanceof Error
          ? err.message
          : 'Could not reach the server right now. Your results remain visible above.',
      );
    } finally {
      setIsSubmittingLead(false);
    }
  };

  return (
    <section
      aria-labelledby="save-and-email-report-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3
            id="save-and-email-report-heading"
            className="text-lg font-semibold text-slate-900"
          >
            Save &amp; Email This Report
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Save a shareable snapshot of these server-verified numbers or send the link to your inbox—no account required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {reportPath ? (
            <>
              <a
                href={reportPath}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 text-sm font-semibold text-blue-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                {reportPath}
              </a>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                {copiedLink ? 'Copied' : 'Copy link'}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleSaveLink}
              disabled={isSavingLink}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              {isSavingLink ? 'Saving link…' : 'Get shareable link'}
            </button>
          )}
        </div>
      </div>

      {saveLinkError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-300 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{saveLinkError}</span>
        </div>
      )}

      <form onSubmit={handleSubmitLead} noValidate className="space-y-4">
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="lead-website-honeypot">Website</label>
          <input
            id="lead-website-honeypot"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="report-lead-email"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Work Email <span className="text-red-700">*</span>
            </label>
            <input
              id="report-lead-email"
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (leadError) setLeadError(null);
              }}
              placeholder="you@company.com"
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="report-lead-company"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Company (optional)
            </label>
            <input
              id="report-lead-company"
              type="text"
              maxLength={120}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Acme AI"
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="report-lead-role"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Role (optional)
            </label>
            <input
              id="report-lead-role"
              type="text"
              maxLength={120}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g. CTO, ML Lead"
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="report-lead-spend-band"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Monthly LLM Spend (optional)
            </label>
            <select
              id="report-lead-spend-band"
              value={spendBand}
              onChange={(e) => setSpendBand(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            >
              <option value="">Prefer not to say</option>
              {MONTHLY_SPEND_BAND_OPTIONS.map((band) => (
                <option key={band} value={band}>
                  {band}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={isSubmittingLead}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            {isSubmittingLead ? 'Sending report…' : 'Email me this report'}
          </button>
        </div>

        {leadError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-300 px-4 py-3 text-sm font-medium text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{leadError}</span>
          </div>
        )}

        {leadOutcome && (
          <div
            role="status"
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900"
          >
            <div className="flex items-start gap-2">
              <CheckCircle2
                className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                {leadOutcome.reportPath && (
                  <p className="font-medium text-slate-900">
                    Report link:{' '}
                    <a
                      href={leadOutcome.reportPath}
                      className="font-semibold text-blue-700 hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      {leadOutcome.reportPath}
                    </a>
                  </p>
                )}
                <p className="text-slate-700">{leadOutcome.message}</p>
              </div>
            </div>
            {leadOutcome.reportPath && (
              <a
                href={leadOutcome.reportPath}
                className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Open {leadOutcome.reportPath}
              </a>
            )}
          </div>
        )}
      </form>
    </section>
  );
};
