import { describe, expect, it } from 'vitest';
import { BENCHMARKS } from '../../data/benchmarks';
import { PRICING_CATALOG } from '../../data/pricing';
import {
  CLASSIFICATION_ALLOWS_BASIC,
  evaluateDowngradeLever,
  scoreToTier,
  tierFor,
} from '../levers';
import type { CapabilityTier } from '../levers/types';

const TIER_RANK: Record<CapabilityTier, number> = {
  basic: 1,
  light: 2,
  strong: 3,
  frontier: 4,
};

describe('benchmark and tier integrity', () => {
  it('ensures every catalog model has a BENCHMARKS entry with no missing models', () => {
    for (const model of PRICING_CATALOG) {
      expect(BENCHMARKS[model.id], `Missing BENCHMARKS entry for ${model.id}`).toBeDefined();
    }
    expect(Object.keys(BENCHMARKS)).toHaveLength(PRICING_CATALOG.length);
  });

  it('ensures every non-null benchmark entry has an https sourceUrl and checkedOn date', () => {
    for (const [modelId, entry] of Object.entries(BENCHMARKS)) {
      if (entry.score !== null) {
        expect(
          entry.sourceUrl.startsWith('https://'),
          `${modelId} must have an https sourceUrl`,
        ).toBe(true);
        expect(entry.checkedOn.trim().length, `${modelId} must have checkedOn`).toBeGreaterThan(0);
        expect(entry.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it('ensures a higher benchmark score never gets a lower tier', () => {
    const scoredModels = PRICING_CATALOG.map((model) => ({
      id: model.id,
      placement: tierFor(model.id),
    })).filter((item) => item.placement.score !== null);

    for (const a of scoredModels) {
      for (const b of scoredModels) {
        if ((a.placement.score as number) > (b.placement.score as number)) {
          expect(
            TIER_RANK[a.placement.tier],
            `${a.id} (score ${a.placement.score}) got lower tier than ${b.id} (score ${b.placement.score})`,
          ).toBeGreaterThanOrEqual(TIER_RANK[b.placement.tier]);
        }
      }
    }
  });

  it('maps boundary scores 59, 58, 45, 44, 20, and 19 to the exact tier bands', () => {
    expect(scoreToTier(59).tier).toBe('frontier');
    expect(scoreToTier(58).tier).toBe('strong');
    expect(scoreToTier(45).tier).toBe('strong');
    expect(scoreToTier(44).tier).toBe('light');
    expect(scoreToTier(20).tier).toBe('light');
    expect(scoreToTier(19).tier).toBe('basic');
  });

  it('maps unscored (null) models to basic tier with judgment: true', () => {
    const nullModels = Object.entries(BENCHMARKS).filter(([, entry]) => entry.score === null);
    expect(nullModels.length).toBeGreaterThan(0);

    for (const [modelId] of nullModels) {
      const placement = tierFor(modelId);
      expect(placement.score).toBeNull();
      expect(placement.tier).toBe('basic');
      expect(placement.judgment).toBe(true);
      expect(placement.sourced).toBe(false);
    }

    expect(scoreToTier(null)).toEqual({ tier: 'basic', judgment: true });
  });

  it('never recommends a basic model for a good_enough chat line (while classification allows basic under cheapest)', () => {
    expect(CLASSIFICATION_ALLOWS_BASIC).toBe(true);

    for (const model of PRICING_CATALOG) {
      const result = evaluateDowngradeLever({
        currentModelId: model.id,
        requestsPerMonth: 100_000,
        avgInputTokens: 2_000,
        avgOutputTokens: 500,
        taskType: 'chat',
        qualityRequirement: 'good_enough',
        repeatedPrefixShare: 0,
        batchableShare: 0,
      });

      for (const option of result.options) {
        expect(option.tier).not.toBe('basic');
        expect(['frontier', 'strong']).toContain(option.tier);
      }

      if (result.applied) {
        expect(tierFor(result.selectedModelId).tier).not.toBe('basic');
      }
    }
  });
});
