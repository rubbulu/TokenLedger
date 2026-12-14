import { describe, expect, it } from 'vitest';
import {
  MAX_WORKLOAD_LINES,
  MIN_WORKLOAD_LINES,
  MultiLineWorkloadSchema,
  type WorkloadLineDraft,
  validateWorkloadLines,
} from '../schema';
import {
  WORKLOAD_STORAGE_KEY,
  createDefaultWorkloadLines,
  createNewWorkloadLine,
  createSampleWorkloadLines,
  duplicateWorkloadLine,
  loadWorkloadLinesFromStorage,
  saveWorkloadLinesToStorage,
  type StorageAdapter,
} from '../workload-storage';

function createMemoryStorage(initial: Record<string, string> = {}): StorageAdapter {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('multi-line workload schema and validation', () => {
  it('validates default and sample workloads cleanly', () => {
    const defaults = createDefaultWorkloadLines();
    const defaultValidation = validateWorkloadLines(defaults);
    expect(defaultValidation.valid).toBe(true);
    expect(defaultValidation.lines).toHaveLength(1);
    expect(defaultValidation.errorsByLineId).toEqual({});

    const sample = createSampleWorkloadLines();
    const sampleValidation = validateWorkloadLines(sample);
    expect(sampleValidation.valid).toBe(true);
    expect(sampleValidation.lines).toHaveLength(3);
    expect(sampleValidation.errorsByLineId).toEqual({});
  });

  it('enforces 1 to 10 line bounds in MultiLineWorkloadSchema', () => {
    const emptyResult = MultiLineWorkloadSchema.safeParse({ lines: [] });
    expect(emptyResult.success).toBe(false);

    const elevenLines = Array.from({ length: MAX_WORKLOAD_LINES + 1 }, (_, i) => ({
      id: `line-${i + 1}`,
      name: `Line ${i + 1}`,
      currentModelId: 'gpt-6.2-sol',
      requestsPerMonth: 10_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 200,
      taskType: 'chat' as const,
      qualityRequirement: 'good_enough' as const,
      repeatedPrefixPct: 50,
      batchablePct: 20,
    }));

    const tooManyResult = MultiLineWorkloadSchema.safeParse({ lines: elevenLines });
    expect(tooManyResult.success).toBe(false);

    const tenLinesResult = MultiLineWorkloadSchema.safeParse({
      lines: elevenLines.slice(0, MAX_WORKLOAD_LINES),
    });
    expect(tenLinesResult.success).toBe(true);
  });

  it('maps Zod validation errors to exact line ids and field keys', () => {
    const badLine: WorkloadLineDraft = {
      id: 'line-bad-1',
      name: '   ',
      currentModelId: 'not-a-real-model',
      requestsPerMonth: '0',
      avgInputTokens: '12.5',
      avgOutputTokens: '',
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 120,
      batchablePct: -5,
    };

    const result = validateWorkloadLines([badLine]);
    expect(result.valid).toBe(false);
    expect(result.lines).toBeNull();

    const lineErrors = result.errorsByLineId['line-bad-1'];
    expect(lineErrors).toBeDefined();
    expect(lineErrors.name).toBeDefined();
    expect(lineErrors.currentModelId).toBeDefined();
    expect(lineErrors.requestsPerMonth).toBeDefined();
    expect(lineErrors.avgInputTokens).toBeDefined();
    expect(lineErrors.avgOutputTokens).toBeDefined();
    expect(lineErrors.repeatedPrefixPct).toBeDefined();
    expect(lineErrors.batchablePct).toBeDefined();
  });

  it('duplicates lines with unique ids and respects 80-char name limits', () => {
    const original: WorkloadLineDraft = {
      ...createNewWorkloadLine(1),
      name: 'A'.repeat(80),
    };
    const copy = duplicateWorkloadLine(original);
    expect(copy.id).not.toBe(original.id);
    expect(copy.name.length).toBeLessThanOrEqual(80);
    expect(copy.name.endsWith(' (Copy)')).toBe(true);
  });
});

describe('localStorage persistence with corruption and exception handling', () => {
  it('round-trips multi-line form state through storage', () => {
    const storage = createMemoryStorage();
    const sample = createSampleWorkloadLines();

    const saved = saveWorkloadLinesToStorage(sample, storage);
    expect(saved).toBe(true);

    const loaded = loadWorkloadLinesFromStorage(storage);
    expect(loaded).toEqual(sample);
  });

  it('falls back to defaults when storage is empty, invalid JSON, or corrupted schema', () => {
    const emptyStorage = createMemoryStorage();
    expect(loadWorkloadLinesFromStorage(emptyStorage)).toHaveLength(MIN_WORKLOAD_LINES);

    const malformedJsonStorage = createMemoryStorage({
      [WORKLOAD_STORAGE_KEY]: '{not valid json',
    });
    const fromMalformed = loadWorkloadLinesFromStorage(malformedJsonStorage);
    expect(fromMalformed).toHaveLength(MIN_WORKLOAD_LINES);
    expect(validateWorkloadLines(fromMalformed).valid).toBe(true);

    const wrongVersionStorage = createMemoryStorage({
      [WORKLOAD_STORAGE_KEY]: JSON.stringify({
        version: 99,
        lines: [],
      }),
    });
    const fromWrongVersion = loadWorkloadLinesFromStorage(wrongVersionStorage);
    expect(fromWrongVersion).toHaveLength(MIN_WORKLOAD_LINES);
    expect(validateWorkloadLines(fromWrongVersion).valid).toBe(true);

    const unknownModelStorage = createMemoryStorage({
      [WORKLOAD_STORAGE_KEY]: JSON.stringify({
        version: 1,
        lines: [
          {
            id: 'x',
            name: 'Corrupt',
            currentModelId: 'deleted-model-id',
            requestsPerMonth: '100',
            avgInputTokens: '100',
            avgOutputTokens: '100',
            taskType: 'chat',
            qualityRequirement: 'cheapest',
            repeatedPrefixPct: 0,
            batchablePct: 0,
          },
        ],
      }),
    });
    const fromUnknownModel = loadWorkloadLinesFromStorage(unknownModelStorage);
    expect(fromUnknownModel).toHaveLength(MIN_WORKLOAD_LINES);
    expect(fromUnknownModel[0].currentModelId).toBe('gpt-6.3-astra');
  });

  it('catches storage exceptions cleanly on both read and write', () => {
    const throwingStorage: StorageAdapter = {
      getItem() {
        throw new Error('SecurityError: storage disabled');
      },
      setItem() {
        throw new Error('QuotaExceededError');
      },
    };

    expect(saveWorkloadLinesToStorage(createDefaultWorkloadLines(), throwingStorage)).toBe(false);
    const loaded = loadWorkloadLinesFromStorage(throwingStorage);
    expect(loaded).toHaveLength(MIN_WORKLOAD_LINES);
    expect(validateWorkloadLines(loaded).valid).toBe(true);
  });
});
