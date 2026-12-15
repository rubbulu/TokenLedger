import type { WorkloadLineInput } from './levers/types.ts';
import {
  MAX_WORKLOAD_LINES,
  MIN_WORKLOAD_LINES,
  StoredWorkloadDraftSchema,
  type ValidatedWorkloadLine,
  type WorkloadFormState,
  type WorkloadLineDraft,
} from './schema.ts';

export const WORKLOAD_STORAGE_KEY = 'tokenledger.workload_lines.v1';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

let lineSequence = 0;

export function createWorkloadLineId(): string {
  lineSequence += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `line-${crypto.randomUUID()}`;
  }
  return `line-${Date.now().toString(36)}-${lineSequence}`;
}

export function createDefaultWorkloadLines(): WorkloadLineDraft[] {
  return [
    {
      id: createWorkloadLineId(),
      name: 'Customer Support Chat',
      currentModelId: 'gpt-6.3-astra',
      requestsPerMonth: '40000',
      avgInputTokens: '3000',
      avgOutputTokens: '400',
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 60,
      batchablePct: 10,
    },
  ];
}

export function createDefaultWorkloadFormState(): WorkloadFormState {
  return {
    version: 1,
    lines: createDefaultWorkloadLines(),
  };
}

export function createSampleWorkloadLines(): WorkloadLineDraft[] {
  return [
    {
      id: createWorkloadLineId(),
      name: 'Support Chat Bot',
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: '40000',
      avgInputTokens: '3000',
      avgOutputTokens: '400',
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixPct: 60,
      batchablePct: 10,
    },
    {
      id: createWorkloadLineId(),
      name: 'Nightly Ticket Tagging',
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: '200000',
      avgInputTokens: '500',
      avgOutputTokens: '20',
      taskType: 'classification',
      qualityRequirement: 'cheapest',
      repeatedPrefixPct: 0,
      batchablePct: 100,
    },
    {
      id: createWorkloadLineId(),
      name: 'Pull Request Code Reviewer',
      currentModelId: 'claude-opus-5.5',
      requestsPerMonth: '25000',
      avgInputTokens: '12000',
      avgOutputTokens: '900',
      taskType: 'code',
      qualityRequirement: 'frontier',
      repeatedPrefixPct: 75,
      batchablePct: 20,
    },
  ];
}

export function createSampleWorkloadFormState(): WorkloadFormState {
  return {
    version: 1,
    lines: createSampleWorkloadLines(),
  };
}

export function createNewWorkloadLine(lineNumber: number): WorkloadLineDraft {
  return {
    id: createWorkloadLineId(),
    name: `Workload Line ${lineNumber}`,
    currentModelId: 'gpt-6.2-sol',
    requestsPerMonth: '50000',
    avgInputTokens: '1500',
    avgOutputTokens: '300',
    taskType: 'chat',
    qualityRequirement: 'good_enough',
    repeatedPrefixPct: 30,
    batchablePct: 20,
  };
}

export function duplicateWorkloadLine(source: WorkloadLineDraft): WorkloadLineDraft {
  const trimmedName = source.name.trim() || 'Workload Line';
  const suffix = ' (Copy)';
  const baseName = trimmedName.slice(0, Math.max(1, 80 - suffix.length));
  return {
    ...source,
    id: createWorkloadLineId(),
    name: `${baseName}${suffix}`,
  };
}

function resolveBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadWorkloadLinesFromStorage(
  storage: StorageAdapter | null = resolveBrowserStorage(),
): WorkloadLineDraft[] {
  if (!storage) {
    return createDefaultWorkloadLines();
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(WORKLOAD_STORAGE_KEY);
  } catch {
    return createDefaultWorkloadLines();
  }

  if (!raw) {
    return createDefaultWorkloadLines();
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    return createDefaultWorkloadLines();
  }

  try {
    const validated = StoredWorkloadDraftSchema.safeParse(parsedJson);
    if (!validated.success) {
      return createDefaultWorkloadLines();
    }

    const lines = validated.data.lines;
    if (lines.length < MIN_WORKLOAD_LINES || lines.length > MAX_WORKLOAD_LINES) {
      return createDefaultWorkloadLines();
    }

    const seenIds = new Set<string>();
    return lines.map((line) => {
      let id = line.id;
      if (seenIds.has(id)) {
        id = createWorkloadLineId();
      }
      seenIds.add(id);
      return {
        ...line,
        id,
      };
    });
  } catch {
    return createDefaultWorkloadLines();
  }
}

export function loadWorkloadFormStateFromStorage(
  storage: StorageAdapter | null = resolveBrowserStorage(),
): WorkloadFormState {
  return {
    version: 1,
    lines: loadWorkloadLinesFromStorage(storage),
  };
}

export function saveWorkloadFormStateToStorage(
  formState: WorkloadFormState,
  storage: StorageAdapter | null = resolveBrowserStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  try {
    const payload = JSON.stringify({
      version: 1,
      lines: formState.lines,
    });
    storage.setItem(WORKLOAD_STORAGE_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export function saveWorkloadLinesToStorage(
  lines: readonly WorkloadLineDraft[],
  storage: StorageAdapter | null = resolveBrowserStorage(),
): boolean {
  return saveWorkloadFormStateToStorage(
    {
      version: 1,
      lines: [...lines],
    },
    storage,
  );
}

export function toLeverEngineLineInput(line: ValidatedWorkloadLine): WorkloadLineInput {
  return {
    currentModelId: line.currentModelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixShare: line.repeatedPrefixPct / 100,
    batchableShare: line.batchablePct / 100,
  };
}
