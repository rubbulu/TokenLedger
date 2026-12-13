import { describe, expect, it } from 'vitest';
import { PRICING_CATALOG } from '../../data/pricing';
import { evaluateDowngradeLever } from '../levers/downgrade';
import type { QualityRequirement } from '../levers/types';

describe('downgrade lever invariants across full PRICING_CATALOG', () => {
  const qualityRequirements: readonly QualityRequirement[] = [
    'frontier',
    'good_enough',
    'cheapest',
  ];

  it.each(qualityRequirements)(
    'never recommends a pricier model for any catalog model under "%s" quality',
    (qualityRequirement) => {
      for (const model of PRICING_CATALOG) {
        const result = evaluateDowngradeLever({
          currentModelId: model.id,
          requestsPerMonth: 100_000,
          avgInputTokens: 2_000,
          avgOutputTokens: 500,
          taskType: 'chat',
          qualityRequirement,
          repeatedPrefixShare: 0,
          batchableShare: 0,
        });

        // 1. Every recommended option's monthly cost is <= the current model's cost
        for (const option of result.options) {
          expect(
            option.monthlyCostUsd,
            `${model.id} (${qualityRequirement}) recommended pricier ${option.modelId}`,
          ).toBeLessThanOrEqual(result.costBeforeUsd);
        }

        // 2. Downgrade saving is >= 0
        expect(result.savingUsd).toBeGreaterThanOrEqual(0);
        expect(result.costAfterUsd).toBeLessThanOrEqual(result.costBeforeUsd);

        // 3. If no cheaper qualifying model exists, saving is exactly 0 and recommendation is "keep current model"
        if (result.options.length === 0) {
          expect(result.savingUsd).toBe(0);
          expect(result.applied).toBe(false);
          expect(result.selectedModelId).toBe(model.id);
          expect(result.recommendation).toBe('keep current model');
        }
      }
    },
  );
});
