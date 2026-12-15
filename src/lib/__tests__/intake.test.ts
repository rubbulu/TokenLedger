import { describe, expect, it } from 'vitest';
import {
  DAILY_CAP_REACHED_MESSAGE,
  INTAKE_DAILY_CAP,
  INTAKE_IP_MAX_PER_HOUR,
  createIntakeRateLimiter,
} from '../intake-rate-limit';
import {
  INTAKE_MAX_DESCRIPTION_CHARS,
  mapIntakeLinesToFormDrafts,
  parseIntakeModelOutput,
} from '../intake-schema';
import { executeIntake } from '../intake-server';
import {
  INTAKE_MAX_OUTPUT_TOKENS,
  INTAKE_PROMPT_MODEL,
  INTAKE_TIMEOUT_MS,
} from '../../prompts/intake-prompt';

function buildValidIntakePayloadJson() {
  return JSON.stringify({
    lines: [
      {
        name: { value: 'Customer Support Chat', inferred: false },
        currentModelId: { value: 'gpt-6.3-astra', inferred: false },
        requestsPerMonth: { value: 40_000, inferred: false },
        avgInputTokens: { value: 3_000, inferred: true },
        avgOutputTokens: { value: 400, inferred: true },
        taskType: { value: 'chat', inferred: false },
        qualityRequirement: { value: 'good_enough', inferred: true },
        repeatedPrefixPct: { value: 60, inferred: true },
        batchablePct: { value: 0, inferred: false },
      },
    ],
  });
}

describe('LLM intake output schema validation and fallback', () => {
  it('passes valid JSON and preserves per-field inferred flags', () => {
    const raw = buildValidIntakePayloadJson();
    const result = parseIntakeModelOutput(raw);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('Expected valid JSON payload to pass validation');
    }

    expect(result.data.lines).toHaveLength(1);
    const line = result.data.lines[0];
    expect(line.currentModelId).toEqual({
      value: 'gpt-6.3-astra',
      inferred: false,
    });
    expect(line.avgInputTokens).toEqual({ value: 3_000, inferred: true });

    let seq = 0;
    const mapped = mapIntakeLinesToFormDrafts(
      result.data.lines,
      () => `extracted-${++seq}`,
    );
    expect(mapped.drafts[0]).toMatchObject({
      id: 'extracted-1',
      name: 'Customer Support Chat',
      currentModelId: 'gpt-6.3-astra',
      requestsPerMonth: '40000',
      avgInputTokens: '3000',
      avgOutputTokens: '400',
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 60,
      batchablePct: 0,
    });
    expect(mapped.inferredByLineId['extracted-1']).toEqual({
      name: false,
      currentModelId: false,
      requestsPerMonth: false,
      avgInputTokens: true,
      avgOutputTokens: true,
      taskType: false,
      qualityRequirement: true,
      repeatedPrefixPct: true,
      batchablePct: false,
    });
  });

  it('rejects an unknown catalog model or negative number with schema fallback', () => {
    const unknownModelPayload = JSON.parse(buildValidIntakePayloadJson());
    unknownModelPayload.lines[0].currentModelId.value = 'unknown-model-999';

    const unknownModelResult = parseIntakeModelOutput(
      JSON.stringify(unknownModelPayload),
    );
    expect(unknownModelResult.ok).toBe(false);
    if (unknownModelResult.ok) {
      throw new Error('Expected unknown model id to fail');
    }
    expect(unknownModelResult.fallbackToManual).toBe(true);
    expect(unknownModelResult.errorCode).toBe('schema_validation_failed');

    const negativeNumberPayload = JSON.parse(buildValidIntakePayloadJson());
    negativeNumberPayload.lines[0].requestsPerMonth.value = -500;

    const negativeNumberResult = parseIntakeModelOutput(
      JSON.stringify(negativeNumberPayload),
    );
    expect(negativeNumberResult.ok).toBe(false);
    if (negativeNumberResult.ok) {
      throw new Error('Expected negative requestsPerMonth to fail');
    }
    expect(negativeNumberResult.fallbackToManual).toBe(true);
    expect(negativeNumberResult.errorCode).toBe('schema_validation_failed');
  });

  it('triggers manual fallback when LLM returns malformed JSON', () => {
    const malformedResult = parseIntakeModelOutput(
      '{"lines": [{"name": {"value": "Chat"',
    );
    expect(malformedResult.ok).toBe(false);
    if (malformedResult.ok) {
      throw new Error('Expected malformed JSON to fail');
    }
    expect(malformedResult.fallbackToManual).toBe(true);
    expect(malformedResult.errorCode).toBe('malformed_json');

    const emptyResult = parseIntakeModelOutput('   ');
    expect(emptyResult.ok).toBe(false);
    if (!emptyResult.ok) {
      expect(emptyResult.fallbackToManual).toBe(true);
      expect(emptyResult.errorCode).toBe('malformed_json');
    }
  });
});

function createFakeCounterStore() {
  const counters = new Map<string, number>();
  return {
    counters,
    async incrementCounter(pKey: string): Promise<number> {
      const next = (counters.get(pKey) ?? 0) + 1;
      counters.set(pKey, next);
      return next;
    },
  };
}

describe('intake server rate limiting, caps, length guard, and timeout handling', () => {
  it('enforces 5 requests/hour per IP and 150 calls/day total cap via increment_counter', async () => {
    let nowMs = Date.UTC(2026, 11, 15, 10, 0, 0);
    const store = createFakeCounterStore();
    const limiter = createIntakeRateLimiter({ store, now: () => nowMs });

    for (let i = 0; i < INTAKE_IP_MAX_PER_HOUR; i += 1) {
      expect((await limiter.checkAndConsume('203.0.113.10')).allowed).toBe(true);
    }

    const sixthSameIp = await limiter.checkAndConsume('203.0.113.10');
    expect(sixthSameIp.allowed).toBe(false);
    if (!sixthSameIp.allowed) {
      expect(sixthSameIp.status).toBe(429);
      expect(sixthSameIp.code).toBe('rate_limit_ip');
    }

    // Consume remaining daily calls across distinct IPs until daily cap (150) hits.
    for (let i = INTAKE_IP_MAX_PER_HOUR; i < INTAKE_DAILY_CAP; i += 1) {
      const decision = await limiter.checkAndConsume(`203.0.113.${100 + i}`);
      expect(decision.allowed).toBe(true);
    }

    const overDailyCap = await limiter.checkAndConsume('203.0.114.250');
    expect(overDailyCap.allowed).toBe(false);
    if (!overDailyCap.allowed) {
      expect(overDailyCap.status).toBe(429);
      expect(overDailyCap.code).toBe('daily_cap_reached');
      expect(overDailyCap.message).toBe(DAILY_CAP_REACHED_MESSAGE);
    }

    expect(store.counters.get('intake_ip:203.0.113.10:2026-12-15T10')).toBe(6);
    expect(store.counters.get('intake_daily:2026-12-15')).toBe(151);

    // Next UTC day resets daily cap.
    nowMs = Date.UTC(2026, 11, 16, 0, 1, 0);
    expect((await limiter.checkAndConsume('203.0.114.250')).allowed).toBe(true);
  });

  it('enforces max description length, missing key fallback, 10s timeout, and model config', async () => {
    const store = createFakeCounterStore();
    const limiter = createIntakeRateLimiter({ store });

    const tooLong = await executeIntake({
      body: { description: 'a'.repeat(INTAKE_MAX_DESCRIPTION_CHARS + 1) },
      clientIp: '127.0.0.1',
      apiKey: 'test-key',
      limiter,
    });
    expect(tooLong.status).toBe(400);
    if (tooLong.status !== 200) {
      expect(tooLong.body.fallbackToManual).toBe(true);
    }

    const noKey = await executeIntake({
      body: { description: '10k daily support chats on gpt-6.3-astra' },
      clientIp: '127.0.0.1',
      apiKey: undefined,
      limiter,
    });
    expect(noKey.status).toBe(503);
    if (noKey.status !== 200) {
      expect(noKey.body.fallbackToManual).toBe(true);
    }

    const timedOut = await executeIntake({
      body: { description: '10k daily support chats on gpt-6.3-astra' },
      clientIp: '127.0.0.1',
      apiKey: 'test-key',
      limiter,
      timeoutMs: 15,
      clientFactory: () => ({
        extractJson: ({ signal }) =>
          new Promise((_, reject) => {
            signal.addEventListener('abort', () => {
              const err = new Error('Aborted');
              err.name = 'AbortError';
              reject(err);
            });
          }),
      }),
    });
    expect(timedOut.status).toBe(504);
    if (timedOut.status !== 200) {
      expect(timedOut.body.fallbackToManual).toBe(true);
    }

    let capturedParams: { model: string; maxOutputTokens: number } | null =
      null;
    const validRun = await executeIntake({
      body: { description: '40k support chats a month on gpt-6.3-astra' },
      clientIp: '127.0.0.2',
      apiKey: 'test-key',
      limiter,
      clientFactory: () => ({
        async extractJson(params) {
          capturedParams = {
            model: params.model,
            maxOutputTokens: params.maxOutputTokens,
          };
          return buildValidIntakePayloadJson();
        },
      }),
    });
    expect(validRun.status).toBe(200);
    expect(capturedParams).toEqual({
      model: INTAKE_PROMPT_MODEL,
      maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
    });
    expect(INTAKE_PROMPT_MODEL).toBe('gemini-3.5-flash-lite');
    expect(INTAKE_MAX_OUTPUT_TOKENS).toBe(800);
    expect(INTAKE_TIMEOUT_MS).toBe(10_000);
  });
});
