import { optimizeWorkloadLine } from './levers/index.ts';
import type { LeverEngineResult } from './levers/types.ts';
import {
  MultiLineWorkloadSchema,
  type ValidatedMultiLineWorkload,
} from './schema.ts';
import { toLeverEngineLineInput } from './workload-storage.ts';

export interface WorkloadLineSavingsResult {
  lineId: string;
  lineName: string;
  result: LeverEngineResult;
}

export interface WorkloadSavingsTotals {
  lineCount: number;
  currentMonthlyCostUsd: number;
  optimisedMonthlyCostUsd: number;
  totalMonthlySavingUsd: number;
  totalAnnualSavingUsd: number;
  downgradeSavingUsd: number;
  routingSavingUsd: number;
  cachingSavingUsd: number;
  batchSavingUsd: number;
  meterlineSavingUsd: number;
  alreadyEfficientLineCount: number;
}

export interface WorkloadSavingsReport {
  input: ValidatedMultiLineWorkload;
  lineResults: WorkloadLineSavingsResult[];
  totals: WorkloadSavingsTotals;
}

/**
 * Pure deterministic calculation of lever-engine savings from one plain,
 * JSON-serializable multi-line workload object.
 */
export function calculateWorkloadSavings(
  rawInput: ValidatedMultiLineWorkload,
): WorkloadSavingsReport {
  const input = MultiLineWorkloadSchema.parse(rawInput);

  const lineResults: WorkloadLineSavingsResult[] = input.lines.map((line) => {
    const engineInput = toLeverEngineLineInput(line);
    const result = optimizeWorkloadLine(engineInput);
    return {
      lineId: line.id,
      lineName: line.name,
      result,
    };
  });

  let currentMonthlyCostUsd = 0;
  let optimisedMonthlyCostUsd = 0;
  let totalMonthlySavingUsd = 0;
  let totalAnnualSavingUsd = 0;
  let downgradeSavingUsd = 0;
  let routingSavingUsd = 0;
  let cachingSavingUsd = 0;
  let batchSavingUsd = 0;
  let meterlineSavingUsd = 0;
  let alreadyEfficientLineCount = 0;

  for (const { result } of lineResults) {
    currentMonthlyCostUsd += result.currentMonthlyCostUsd;
    optimisedMonthlyCostUsd += result.optimisedMonthlyCostUsd;
    totalMonthlySavingUsd += result.totalMonthlySavingUsd;
    totalAnnualSavingUsd += result.totalAnnualSavingUsd;
    downgradeSavingUsd += result.downgrade.savingUsd;
    routingSavingUsd += result.routing.savingUsd;
    cachingSavingUsd += result.caching.savingUsd;
    batchSavingUsd += result.batch.savingUsd;
    meterlineSavingUsd += result.meterline.savingUsd;
    if (result.alreadyEfficient) {
      alreadyEfficientLineCount += 1;
    }
  }

  return {
    input: {
      lines: input.lines.map((line) => ({ ...line })),
    },
    lineResults,
    totals: {
      lineCount: lineResults.length,
      currentMonthlyCostUsd,
      optimisedMonthlyCostUsd,
      totalMonthlySavingUsd,
      totalAnnualSavingUsd,
      downgradeSavingUsd,
      routingSavingUsd,
      cachingSavingUsd,
      batchSavingUsd,
      meterlineSavingUsd,
      alreadyEfficientLineCount,
    },
  };
}
