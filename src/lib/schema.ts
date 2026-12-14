import { z } from 'zod';
import type { LeverTaskType, QualityRequirement } from './levers/types';
import { TaskType, getModelById } from './pricing';

export const WorkloadInputSchema = z.object({
  workloadName: z
    .string()
    .trim()
    .min(1, 'Workload name is required.')
    .max(80, 'Workload name must be 80 characters or fewer.'),
  taskType: z.nativeEnum(TaskType),
  currentModelId: z
    .string()
    .refine((id) => Boolean(getModelById(id)), {
      message: 'Please choose a valid model from the catalog.',
    }),
  requestsPerDay: z
    .number({ message: 'Enter a valid number for requests per day.' })
    .int('Requests per day must be a whole number.')
    .min(1, 'Requests per day must be at least 1.')
    .max(100_000_000, 'Requests per day cannot exceed 100,000,000.'),
  avgInputTokens: z
    .number({ message: 'Enter a valid number for input tokens.' })
    .int('Input tokens must be a whole number.')
    .min(1, 'Average input tokens must be at least 1.')
    .max(2_000_000, 'Average input tokens cannot exceed 2,000,000.'),
  avgOutputTokens: z
    .number({ message: 'Enter a valid number for output tokens.' })
    .int('Output tokens must be a whole number.')
    .min(1, 'Average output tokens must be at least 1.')
    .max(200_000, 'Average output tokens cannot exceed 200,000.'),
  daysPerMonth: z
    .number({ message: 'Enter a valid number of active days.' })
    .int('Active days per month must be a whole number.')
    .min(1, 'Active days per month must be at least 1.')
    .max(31, 'Active days per month cannot exceed 31.')
    .default(30),
});

export type WorkloadInput = z.infer<typeof WorkloadInputSchema>;
export type WorkloadFormInput = z.input<typeof WorkloadInputSchema>;

export interface WorkloadPreset {
  id: string;
  label: string;
  input: WorkloadInput;
}

export const WORKLOAD_PRESETS: readonly WorkloadPreset[] = [
  {
    id: 'support-triage',
    label: 'Support Triage',
    input: {
      workloadName: 'Customer Ticket Triage & Drafting',
      taskType: TaskType.SupportChat,
      currentModelId: 'gpt-6.2-sol',
      requestsPerDay: 25_000,
      avgInputTokens: 1_800,
      avgOutputTokens: 320,
      daysPerMonth: 30,
    },
  },
  {
    id: 'invoice-extraction',
    label: 'Doc Extraction',
    input: {
      workloadName: 'Invoice & Receipt JSON Extraction',
      taskType: TaskType.Extraction,
      currentModelId: 'claude-sonnet-5.5',
      requestsPerDay: 8_000,
      avgInputTokens: 4_200,
      avgOutputTokens: 450,
      daysPerMonth: 30,
    },
  },
  {
    id: 'code-review',
    label: 'PR Code Review',
    input: {
      workloadName: 'Pull Request Diff Reviewer',
      taskType: TaskType.CodeGeneration,
      currentModelId: 'claude-opus-5.5',
      requestsPerDay: 1_200,
      avgInputTokens: 14_000,
      avgOutputTokens: 1_100,
      daysPerMonth: 22,
    },
  },
];

export const MIN_WORKLOAD_LINES = 1;
export const MAX_WORKLOAD_LINES = 10;

export const LeverTaskTypeSchema = z.enum(
  ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'],
  { message: 'Choose a valid task type.' },
);

export const QualityRequirementSchema = z.enum(
  ['frontier', 'good_enough', 'cheapest'],
  { message: 'Choose a valid quality requirement.' },
);

export const LEVER_TASK_TYPE_OPTIONS: ReadonlyArray<{
  value: LeverTaskType;
  label: string;
}> = [
  { value: 'chat', label: 'Chat' },
  { value: 'classification', label: 'Classification / Extraction' },
  { value: 'summarisation', label: 'Summarisation' },
  { value: 'code', label: 'Code Generation' },
  { value: 'rag', label: 'RAG / Q&A' },
  { value: 'agentic', label: 'Agentic / Multi-step' },
];

export const QUALITY_REQUIREMENT_OPTIONS: ReadonlyArray<{
  value: QualityRequirement;
  label: string;
}> = [
  { value: 'frontier', label: 'Must stay frontier' },
  { value: 'good_enough', label: 'Good enough is fine' },
  { value: 'cheapest', label: 'Cheapest that works' },
];

export const WorkloadLineSchema = z.object({
  id: z.string().min(1, 'Line identifier is required.'),
  name: z
    .string()
    .trim()
    .min(1, 'Line name is required.')
    .max(80, 'Line name must be 80 characters or fewer.'),
  currentModelId: z
    .string()
    .refine((id) => Boolean(getModelById(id)), {
      message: 'Choose a valid provider and model from the catalog.',
    }),
  requestsPerMonth: z
    .number({ message: 'Enter a valid number of requests per month.' })
    .int('Requests per month must be a whole number.')
    .min(1, 'Requests per month must be at least 1.')
    .max(10_000_000_000, 'Requests per month cannot exceed 10,000,000,000.'),
  avgInputTokens: z
    .number({ message: 'Enter a valid number of input tokens.' })
    .int('Average input tokens must be a whole number.')
    .min(1, 'Average input tokens must be at least 1.')
    .max(2_000_000, 'Average input tokens cannot exceed 2,000,000.'),
  avgOutputTokens: z
    .number({ message: 'Enter a valid number of output tokens.' })
    .int('Average output tokens must be a whole number.')
    .min(1, 'Average output tokens must be at least 1.')
    .max(200_000, 'Average output tokens cannot exceed 200,000.'),
  taskType: LeverTaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z
    .number({ message: 'Repeated-prefix share must be a number.' })
    .min(0, 'Repeated-prefix share must be between 0% and 100%.')
    .max(100, 'Repeated-prefix share must be between 0% and 100%.'),
  batchablePct: z
    .number({ message: '24-hour batchable share must be a number.' })
    .min(0, '24-hour batchable share must be between 0% and 100%.')
    .max(100, '24-hour batchable share must be between 0% and 100%.'),
});

export const MultiLineWorkloadSchema = z.object({
  lines: z
    .array(WorkloadLineSchema)
    .min(MIN_WORKLOAD_LINES, `Add at least ${MIN_WORKLOAD_LINES} workload line.`)
    .max(MAX_WORKLOAD_LINES, `You can add at most ${MAX_WORKLOAD_LINES} workload lines.`),
});

export type ValidatedWorkloadLine = z.infer<typeof WorkloadLineSchema>;
export type ValidatedMultiLineWorkload = z.infer<typeof MultiLineWorkloadSchema>;

export interface WorkloadLineDraft {
  id: string;
  name: string;
  currentModelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: LeverTaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number;
  batchablePct: number;
}

export const WorkloadLineDraftSchema = z.object({
  id: z.string().min(1),
  name: z.string().max(200),
  currentModelId: z.string().refine((id) => Boolean(getModelById(id))),
  requestsPerMonth: z.string().max(32),
  avgInputTokens: z.string().max(32),
  avgOutputTokens: z.string().max(32),
  taskType: LeverTaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  batchablePct: z.number().finite().min(0).max(100),
});

export const StoredWorkloadDraftSchema = z.object({
  version: z.literal(1),
  lines: z
    .array(WorkloadLineDraftSchema)
    .min(MIN_WORKLOAD_LINES)
    .max(MAX_WORKLOAD_LINES),
});

export type WorkloadFormState = z.infer<typeof StoredWorkloadDraftSchema>;

export type WorkloadLineField = Exclude<keyof WorkloadLineDraft, 'id'>;
export type WorkloadLineFieldErrors = Partial<Record<WorkloadLineField, string>>;

export interface MultiLineValidationResult {
  valid: boolean;
  workload: ValidatedMultiLineWorkload | null;
  lines: ValidatedWorkloadLine[] | null;
  errorsByLineId: Record<string, WorkloadLineFieldErrors>;
  formError: string | null;
}

function parseNumericDraftField(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return Number.NaN;
  }
  return Number(trimmed);
}

export function validateWorkloadLines(
  drafts: readonly WorkloadLineDraft[],
): MultiLineValidationResult {
  const candidates = drafts.map((draft) => ({
    id: draft.id,
    name: draft.name,
    currentModelId: draft.currentModelId,
    requestsPerMonth: parseNumericDraftField(draft.requestsPerMonth),
    avgInputTokens: parseNumericDraftField(draft.avgInputTokens),
    avgOutputTokens: parseNumericDraftField(draft.avgOutputTokens),
    taskType: draft.taskType,
    qualityRequirement: draft.qualityRequirement,
    repeatedPrefixPct: draft.repeatedPrefixPct,
    batchablePct: draft.batchablePct,
  }));

  const parsed = MultiLineWorkloadSchema.safeParse({ lines: candidates });
  if (parsed.success) {
    return {
      valid: true,
      workload: parsed.data,
      lines: parsed.data.lines,
      errorsByLineId: {},
      formError: null,
    };
  }

  const errorsByLineId: Record<string, WorkloadLineFieldErrors> = {};
  let formError: string | null = null;

  for (const issue of parsed.error.issues) {
    const [root, indexOrUndefined, fieldOrUndefined] = issue.path;
    if (
      root === 'lines' &&
      typeof indexOrUndefined === 'number' &&
      typeof fieldOrUndefined === 'string'
    ) {
      const targetLine = drafts[indexOrUndefined];
      if (targetLine && fieldOrUndefined !== 'id') {
        const field = fieldOrUndefined as WorkloadLineField;
        const lineErrors = (errorsByLineId[targetLine.id] ??= {});
        if (!lineErrors[field]) {
          lineErrors[field] = issue.message;
        }
      }
    } else if (!formError) {
      formError = issue.message;
    }
  }

  return {
    valid: false,
    workload: null,
    lines: null,
    errorsByLineId,
    formError,
  };
}

export function validateWorkloadForm(
  formState: WorkloadFormState,
): MultiLineValidationResult {
  return validateWorkloadLines(formState.lines);
}
