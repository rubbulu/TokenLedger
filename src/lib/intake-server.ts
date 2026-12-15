import { GoogleGenAI } from '@google/genai';
import { PRICING_CATALOG } from '../data/pricing.ts';
import {
  INTAKE_MAX_OUTPUT_TOKENS,
  INTAKE_PROMPT_MODEL,
  INTAKE_SYSTEM_INSTRUCTION,
  INTAKE_TIMEOUT_MS,
  buildIntakePromptInput,
} from '../prompts/intake-prompt.ts';
import {
  type IntakeRateLimiter,
  createIntakeRateLimiter,
} from './intake-rate-limit.ts';
import {
  INTAKE_RESPONSE_JSON_SCHEMA,
  IntakeRequestSchema,
  type IntakeWorkloadLine,
  parseIntakeModelOutput,
} from './intake-schema.ts';
import { logServerError } from './server-error-log.ts';
import {
  type SupabaseStore,
  createSupabaseStore,
  isConfiguredSecret,
} from './supabase-server.ts';

export interface IntakeInteractionClient {
  extractJson(params: {
    model: string;
    input: string;
    systemInstruction: string;
    maxOutputTokens: number;
    signal: AbortSignal;
  }): Promise<string>;
}

export interface ExecuteIntakeInput {
  body: unknown;
  clientIp: string;
  apiKey: string | undefined;
  limiter?: IntakeRateLimiter;
  store?: Pick<SupabaseStore, 'incrementCounter'>;
  storageEnv?: {
    supabaseUrl?: string;
    supabaseServiceRoleKey?: string;
  };
  clientFactory?: (apiKey: string) => IntakeInteractionClient;
  timeoutMs?: number;
}

export type ExecuteIntakeHttpResult =
  | {
      status: 200;
      body: {
        lines: IntakeWorkloadLine[];
        modelUsed: string;
      };
    }
  | {
      status: 400 | 422 | 429 | 500 | 502 | 503 | 504;
      headers?: Record<string, string>;
      body: {
        error: string;
        code: string;
        fallbackToManual: true;
      };
    };

class IntakeTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Timed out after ${timeoutMs}ms`);
    this.name = 'IntakeTimeoutError';
  }
}

export function createDefaultGeminiIntakeClient(
  apiKey: string,
): IntakeInteractionClient {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  return {
    async extractJson({
      model,
      input,
      systemInstruction,
      maxOutputTokens,
      signal,
    }) {
      const interaction = await ai.interactions.create(
        {
          model,
          input,
          system_instruction: systemInstruction,
          generation_config: {
            max_output_tokens: maxOutputTokens,
            thinking_level: 'minimal',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: INTAKE_RESPONSE_JSON_SCHEMA,
          },
          store: false,
        },
        { signal },
      );

      return interaction.output_text ?? '';
    },
  };
}

function isConfiguredApiKey(apiKey: string | undefined): apiKey is string {
  if (!apiKey) {
    return false;
  }
  const trimmed = apiKey.trim();
  return trimmed.length > 0 && trimmed !== 'MY_GEMINI_API_KEY';
}

async function runWithTimeout<T>(
  promiseFactory: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new IntakeTimeoutError(timeoutMs));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promiseFactory(controller.signal), timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function executeIntake({
  body,
  clientIp,
  apiKey,
  limiter,
  store,
  storageEnv,
  clientFactory = createDefaultGeminiIntakeClient,
  timeoutMs = INTAKE_TIMEOUT_MS,
}: ExecuteIntakeInput): Promise<ExecuteIntakeHttpResult> {
  const parsedRequest = IntakeRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0];
    return {
      status: 400,
      body: {
        error:
          firstIssue?.message ??
          'Please provide a workload description of 1,000 characters or fewer.',
        code: 'invalid_input',
        fallbackToManual: true,
      },
    };
  }

  if (!isConfiguredApiKey(apiKey)) {
    return {
      status: 503,
      body: {
        error:
          'AI intake is turned off because no server API key is configured. Use the manual form below.',
        code: 'ai_unavailable',
        fallbackToManual: true,
      },
    };
  }

  let resolvedLimiter = limiter;
  if (!resolvedLimiter) {
    let counterStore = store;
    if (!counterStore) {
      if (
        !isConfiguredSecret(storageEnv?.supabaseUrl) ||
        !isConfiguredSecret(storageEnv?.supabaseServiceRoleKey)
      ) {
        logServerError(
          'api/intake',
          'Supabase credentials are not configured for intake rate limiting.',
        );
        return {
          status: 500,
          body: {
            error:
              'AI intake is temporarily unavailable. Please use the manual form below.',
            code: 'storage_unconfigured',
            fallbackToManual: true,
          },
        };
      }
      counterStore = createSupabaseStore(
        storageEnv.supabaseUrl,
        storageEnv.supabaseServiceRoleKey,
      );
    }
    resolvedLimiter = createIntakeRateLimiter({ store: counterStore });
  }

  let limitDecision;
  try {
    limitDecision = await resolvedLimiter.checkAndConsume(clientIp);
  } catch (err) {
    logServerError('api/intake', err);
    return {
      status: 500,
      body: {
        error:
          'AI intake could not verify rate limits right now. Please use the manual form below.',
        code: 'rate_limit_error',
        fallbackToManual: true,
      },
    };
  }

  if (!limitDecision.allowed) {
    return {
      status: limitDecision.status,
      headers: limitDecision.retryAfterSeconds
        ? { 'Retry-After': String(limitDecision.retryAfterSeconds) }
        : undefined,
      body: {
        error: limitDecision.message,
        code: limitDecision.code,
        fallbackToManual: true,
      },
    };
  }

  const catalogModelIds = PRICING_CATALOG.map((model) => model.id);
  const promptInput = buildIntakePromptInput(
    parsedRequest.data.description,
    catalogModelIds,
  );

  let rawOutput: string;
  try {
    const client = clientFactory(apiKey);
    rawOutput = await runWithTimeout(
      (signal) =>
        client.extractJson({
          model: INTAKE_PROMPT_MODEL,
          input: promptInput,
          systemInstruction: INTAKE_SYSTEM_INSTRUCTION,
          maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
          signal,
        }),
      timeoutMs,
    );
  } catch (err) {
    logServerError('api/intake', err);
    if (
      err instanceof IntakeTimeoutError ||
      (err instanceof Error && err.name === 'AbortError')
    ) {
      return {
        status: 504,
        body: {
          error:
            'AI intake timed out after 10 seconds. Please try again or use the manual form below.',
          code: 'timeout',
          fallbackToManual: true,
        },
      };
    }

    return {
      status: 502,
      body: {
        error:
          'AI intake could not reach the model service right now. Use the manual form below.',
        code: 'upstream_error',
        fallbackToManual: true,
      },
    };
  }

  const validatedOutput = parseIntakeModelOutput(rawOutput);
  if (!validatedOutput.ok) {
    return {
      status: 422,
      body: {
        error: validatedOutput.message,
        code: validatedOutput.errorCode,
        fallbackToManual: true,
      },
    };
  }

  return {
    status: 200,
    body: {
      lines: validatedOutput.data.lines,
      modelUsed: INTAKE_PROMPT_MODEL,
    },
  };
}
