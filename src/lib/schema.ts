import { z } from 'zod';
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
