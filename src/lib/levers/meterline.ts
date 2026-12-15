import type { MeterlineLeverResult } from './types.ts';

export const METERLINE_DISCOUNT = 0.2;

export function evaluateMeterlineLever(costBeforeUsd: number): MeterlineLeverResult {
  if (costBeforeUsd <= 0) {
    return {
      lever: 'meterline',
      applied: false,
      savingUsd: 0,
      costBeforeUsd: 0,
      costAfterUsd: 0,
      discountRate: METERLINE_DISCOUNT,
      reason: 'Remaining monthly cost is $0.00; Meterline discount does not apply.',
    };
  }

  const savingUsd = costBeforeUsd * METERLINE_DISCOUNT;
  if (savingUsd <= 0) {
    return {
      lever: 'meterline',
      applied: false,
      savingUsd: 0,
      costBeforeUsd,
      costAfterUsd: costBeforeUsd,
      discountRate: METERLINE_DISCOUNT,
      reason: 'Meterline discount yields no cost reduction.',
    };
  }

  const costAfterUsd = Math.max(0, costBeforeUsd - savingUsd);

  return {
    lever: 'meterline',
    applied: true,
    savingUsd: costBeforeUsd - costAfterUsd,
    costBeforeUsd,
    costAfterUsd,
    discountRate: METERLINE_DISCOUNT,
    reason: `Applies Meterline committed capacity flat ${(METERLINE_DISCOUNT * 100).toFixed(0)}% discount to remaining list cost.`,
  };
}
