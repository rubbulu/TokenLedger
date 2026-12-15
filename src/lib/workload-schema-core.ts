import { z } from 'zod';
import { getCatalogModelById } from '../data/pricing.ts';
import type { LeverTaskType, QualityRequirement } from './levers/types.ts';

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
    .refine((id) => Boolean(getCatalogModelById(id)), {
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

export type WorkloadLineField = Exclude<keyof WorkloadLineDraft, 'id'>;
export type WorkloadLineFieldErrors = Partial<Record<WorkloadLineField, string>>;
