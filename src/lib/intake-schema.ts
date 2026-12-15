import { z } from 'zod';
import { PRICING_CATALOG } from '../data/pricing.ts';
import {
  MAX_WORKLOAD_LINES,
  MIN_WORKLOAD_LINES,
  WorkloadLineSchema,
  type WorkloadLineDraft,
  type WorkloadLineField,
} from './workload-schema-core.ts';

export const INTAKE_MAX_DESCRIPTION_CHARS = 1_000;

export const IntakeRequestSchema = z.object({
  description: z
    .string({ message: 'Enter a plain-English description of your workloads.' })
    .trim()
    .min(1, 'Describe at least one LLM workload before extracting.')
    .max(
      INTAKE_MAX_DESCRIPTION_CHARS,
      `Description must be ${INTAKE_MAX_DESCRIPTION_CHARS.toLocaleString('en-US')} characters or fewer.`,
    ),
});

function withInferredFlag<T extends z.ZodTypeAny>(fieldSchema: T) {
  return z.object({
    value: fieldSchema,
    inferred: z.boolean(),
  });
}

// Extends WorkloadLineSchema field-by-field so every extracted field carries
// identical validation rules alongside an explicit `inferred: boolean` flag.
export const IntakeWorkloadLineSchema = z.object({
  name: withInferredFlag(WorkloadLineSchema.shape.name),
  currentModelId: withInferredFlag(WorkloadLineSchema.shape.currentModelId),
  requestsPerMonth: withInferredFlag(WorkloadLineSchema.shape.requestsPerMonth),
  avgInputTokens: withInferredFlag(WorkloadLineSchema.shape.avgInputTokens),
  avgOutputTokens: withInferredFlag(WorkloadLineSchema.shape.avgOutputTokens),
  taskType: withInferredFlag(WorkloadLineSchema.shape.taskType),
  qualityRequirement: withInferredFlag(WorkloadLineSchema.shape.qualityRequirement),
  repeatedPrefixPct: withInferredFlag(WorkloadLineSchema.shape.repeatedPrefixPct),
  batchablePct: withInferredFlag(WorkloadLineSchema.shape.batchablePct),
});

export const IntakePayloadSchema = z.object({
  lines: z
    .array(IntakeWorkloadLineSchema)
    .min(MIN_WORKLOAD_LINES, `Extract at least ${MIN_WORKLOAD_LINES} workload line.`)
    .max(MAX_WORKLOAD_LINES, `Extract at most ${MAX_WORKLOAD_LINES} workload lines.`),
});

export type IntakeWorkloadLine = z.infer<typeof IntakeWorkloadLineSchema>;
export type IntakePayload = z.infer<typeof IntakePayloadSchema>;
export type InferredFieldFlags = Partial<Record<WorkloadLineField, boolean>>;

export const INTAKE_LINE_FIELDS: readonly WorkloadLineField[] = [
  'name',
  'currentModelId',
  'requestsPerMonth',
  'avgInputTokens',
  'avgOutputTokens',
  'taskType',
  'qualityRequirement',
  'repeatedPrefixPct',
  'batchablePct',
];

export type IntakeValidationErrorCode =
  | 'malformed_json'
  | 'schema_validation_failed';

export type IntakeValidationResult =
  | {
      ok: true;
      data: IntakePayload;
    }
  | {
      ok: false;
      fallbackToManual: true;
      errorCode: IntakeValidationErrorCode;
      message: string;
      issues?: z.ZodIssue[];
    };

function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

export function parseIntakeModelOutput(rawText: string): IntakeValidationResult {
  const candidate = stripMarkdownJsonFence(rawText);
  if (!candidate) {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'malformed_json',
      message:
        'AI intake returned an empty response. Please enter your workload details in the manual form below.',
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(candidate);
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'malformed_json',
      message:
        'AI intake returned malformed JSON. Please enter your workload details in the manual form below.',
    };
  }

  const validated = IntakePayloadSchema.safeParse(parsedJson);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    const issueDetail = firstIssue
      ? `${firstIssue.path.join('.') || 'payload'}: ${firstIssue.message}`
      : 'Validation failed.';
    return {
      ok: false,
      fallbackToManual: true,
      errorCode: 'schema_validation_failed',
      message: `AI intake output did not match the workload schema (${issueDetail}). Please review or fill in the manual form below.`,
      issues: validated.error.issues,
    };
  }

  return {
    ok: true,
    data: validated.data,
  };
}

export function mapIntakeLinesToFormDrafts(
  intakeLines: readonly IntakeWorkloadLine[],
  createId: () => string,
): {
  drafts: WorkloadLineDraft[];
  inferredByLineId: Record<string, InferredFieldFlags>;
} {
  const inferredByLineId: Record<string, InferredFieldFlags> = {};
  const drafts: WorkloadLineDraft[] = intakeLines.map((line) => {
    const id = createId();
    inferredByLineId[id] = {
      name: line.name.inferred,
      currentModelId: line.currentModelId.inferred,
      requestsPerMonth: line.requestsPerMonth.inferred,
      avgInputTokens: line.avgInputTokens.inferred,
      avgOutputTokens: line.avgOutputTokens.inferred,
      taskType: line.taskType.inferred,
      qualityRequirement: line.qualityRequirement.inferred,
      repeatedPrefixPct: line.repeatedPrefixPct.inferred,
      batchablePct: line.batchablePct.inferred,
    };

    return {
      id,
      name: line.name.value,
      currentModelId: line.currentModelId.value,
      requestsPerMonth: String(line.requestsPerMonth.value),
      avgInputTokens: String(line.avgInputTokens.value),
      avgOutputTokens: String(line.avgOutputTokens.value),
      taskType: line.taskType.value,
      qualityRequirement: line.qualityRequirement.value,
      repeatedPrefixPct: line.repeatedPrefixPct.value,
      batchablePct: line.batchablePct.value,
    };
  });

  return { drafts, inferredByLineId };
}

function buildInferredStringProperty(
  description: string,
  enumValues?: readonly string[],
) {
  return {
    type: 'object',
    properties: {
      value: enumValues
        ? { type: 'string', enum: [...enumValues], description }
        : { type: 'string', description },
      inferred: { type: 'boolean' },
    },
    required: ['value', 'inferred'],
  };
}

function buildInferredIntegerProperty(
  description: string,
  minimum: number,
  maximum: number,
) {
  return {
    type: 'object',
    properties: {
      value: { type: 'integer', minimum, maximum, description },
      inferred: { type: 'boolean' },
    },
    required: ['value', 'inferred'],
  };
}

export const INTAKE_RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    lines: {
      type: 'array',
      description: 'Up to 10 structured LLM workload lines extracted from the user text.',
      items: {
        type: 'object',
        properties: {
          name: buildInferredStringProperty(
            'Short descriptive workload line name (1-80 chars).',
          ),
          currentModelId: buildInferredStringProperty(
            'Exact catalog model id from PRICING_CATALOG.',
            PRICING_CATALOG.map((m) => m.id),
          ),
          requestsPerMonth: buildInferredIntegerProperty(
            'Total monthly API requests as a positive whole integer (convert daily * 30).',
            1,
            10_000_000_000,
          ),
          avgInputTokens: buildInferredIntegerProperty(
            'Average input tokens per request as a positive whole integer.',
            1,
            2_000_000,
          ),
          avgOutputTokens: buildInferredIntegerProperty(
            'Average output tokens per request as a positive whole integer.',
            1,
            200_000,
          ),
          taskType: buildInferredStringProperty(
            'Task category.',
            ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'],
          ),
          qualityRequirement: buildInferredStringProperty(
            'Quality tolerance.',
            ['frontier', 'good_enough', 'cheapest'],
          ),
          repeatedPrefixPct: buildInferredIntegerProperty(
            'Percentage of prompt tokens that repeat across calls (0-100).',
            0,
            100,
          ),
          batchablePct: buildInferredIntegerProperty(
            'Percentage of requests that can wait up to 24 hours for batch pricing (0-100).',
            0,
            100,
          ),
        },
        required: [
          'name',
          'currentModelId',
          'requestsPerMonth',
          'avgInputTokens',
          'avgOutputTokens',
          'taskType',
          'qualityRequirement',
          'repeatedPrefixPct',
          'batchablePct',
        ],
      },
    },
  },
  required: ['lines'],
} as const;
