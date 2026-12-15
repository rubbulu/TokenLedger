import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import {
  INTAKE_MAX_DESCRIPTION_CHARS,
  IntakePayloadSchema,
  type InferredFieldFlags,
  mapIntakeLinesToFormDrafts,
} from '../lib/intake-schema';
import type { WorkloadLineDraft } from '../lib/schema';
import { createWorkloadLineId } from '../lib/workload-storage';

interface WorkloadIntakeProps {
  onApplyExtractedLines: (
    drafts: WorkloadLineDraft[],
    inferredByLineId: Record<string, InferredFieldFlags>,
  ) => void;
}

const CLIENT_TIMEOUT_MS = 12_000;

export const WorkloadIntake: React.FC<WorkloadIntakeProps> = ({
  onApplyExtractedLines,
}) => {
  const [description, setDescription] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'success';
    message: string;
  } | null>(null);

  const charCount = description.length;
  const trimmedLength = description.trim().length;

  const handleExtract = async () => {
    if (trimmedLength === 0) {
      setFeedback({
        kind: 'error',
        message:
          'Enter a short plain-English description first, or fill in the manual form below.',
      });
      return;
    }

    if (charCount > INTAKE_MAX_DESCRIPTION_CHARS) {
      setFeedback({
        kind: 'error',
        message: `Description must be ${INTAKE_MAX_DESCRIPTION_CHARS.toLocaleString('en-US')} characters or fewer.`,
      });
      return;
    }

    setIsExtracting(true);
    setFeedback(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    try {
      const response = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
        signal: controller.signal,
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const serverError =
          payload &&
          typeof payload === 'object' &&
          'error' in payload &&
          typeof (payload as { error?: unknown }).error === 'string'
            ? (payload as { error: string }).error
            : 'AI intake could not process that description right now. Please use the manual form below.';

        setFeedback({
          kind: 'error',
          message: serverError,
        });
        return;
      }

      const validated = IntakePayloadSchema.safeParse(payload);
      if (!validated.success) {
        setFeedback({
          kind: 'error',
          message:
            'AI intake returned unexpected data. Please review or fill in the manual form below.',
        });
        return;
      }

      const { drafts, inferredByLineId } = mapIntakeLinesToFormDrafts(
        validated.data.lines,
        createWorkloadLineId,
      );

      onApplyExtractedLines(drafts, inferredByLineId);
      setFeedback({
        kind: 'success',
        message: `Extracted ${drafts.length} workload ${drafts.length === 1 ? 'line' : 'lines'} into the form below. Fields marked "Inferred" were estimated—review or edit them, then click Calculate savings.`,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setFeedback({
          kind: 'error',
          message:
            'AI intake timed out after 10 seconds. Please try again or use the manual form below.',
        });
      } else {
        setFeedback({
          kind: 'error',
          message:
            'AI intake is unreachable right now. Use the manual form below—everything still works offline.',
        });
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsExtracting(false);
    }
  };

  const handleClear = () => {
    setDescription('');
    setFeedback(null);
  };

  return (
    <section
      aria-labelledby="plain-english-intake-heading"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4 mb-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div>
          <h2
            id="plain-english-intake-heading"
            className="text-xl font-semibold text-slate-900 dark:text-slate-50"
          >
            Plain-English Intake
          </h2>
          <p className="mt-1 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Optional: describe your LLM traffic in plain English to pre-fill the
            form below for review. Nothing is calculated until you click
            Calculate savings.
          </p>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label
            htmlFor="plain-english-intake"
            className="text-sm font-medium text-slate-800 dark:text-slate-200"
          >
            Workload description
          </label>
          <span
            aria-live="polite"
            className="text-sm text-slate-600 dark:text-slate-300 tabular-nums"
          >
            {charCount.toLocaleString('en-US')} /{' '}
            {INTAKE_MAX_DESCRIPTION_CHARS.toLocaleString('en-US')} characters
          </span>
        </div>

        <textarea
          id="plain-english-intake"
          rows={3}
          maxLength={INTAKE_MAX_DESCRIPTION_CHARS}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (feedback?.kind === 'error') {
              setFeedback(null);
            }
          }}
          placeholder="e.g. We handle 40,000 customer support chats a month on gpt-6.3-astra (~3k input, 400 output tokens, 60% shared system prompt) plus 200k nightly tagging calls that can wait 24h."
          className="w-full px-4 py-2 text-base bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-50 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handleExtract}
          disabled={isExtracting || trimmedLength === 0}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2 text-base font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
        >
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {isExtracting ? 'Extracting workloads…' : 'Fill form from text'}
        </button>

        {(charCount > 0 || feedback !== null) && (
          <button
            type="button"
            onClick={handleClear}
            disabled={isExtracting}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-400"
          >
            Clear text
          </button>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={
            feedback.kind === 'error'
              ? 'flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 p-4 text-base font-medium text-red-800 dark:text-red-300'
              : 'flex items-start gap-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-4 text-base text-slate-900 dark:text-slate-100'
          }
        >
          {feedback.kind === 'error' ? (
            <AlertCircle
              className="w-5 h-5 shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="w-5 h-5 shrink-0 mt-0.5 text-slate-700 dark:text-slate-300"
              aria-hidden="true"
            />
          )}
          <span>
            {feedback.kind === 'error'
              ? `Notice: ${feedback.message}`
              : feedback.message}
          </span>
        </div>
      )}
    </section>
  );
};
