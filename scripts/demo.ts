import { optimizeWorkloadLine } from '../src/lib/levers';
import type { WorkloadLineInput } from '../src/lib/levers/types';

interface DemoScenario {
  name: string;
  line: WorkloadLineInput;
}

const SCENARIOS: readonly DemoScenario[] = [
  {
    name: 'Line 1: Support chat bot',
    line: {
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      taskType: 'chat',
      qualityRequirement: 'good_enough',
      repeatedPrefixShare: 0.6,
      batchableShare: 0.1,
    },
  },
  {
    name: 'Line 2: Nightly ticket tagging',
    line: {
      currentModelId: 'gpt-6.2-astra',
      requestsPerMonth: 200_000,
      avgInputTokens: 500,
      avgOutputTokens: 20,
      taskType: 'classification',
      qualityRequirement: 'cheapest',
      repeatedPrefixShare: 0,
      batchableShare: 1.0,
    },
  },
];

function usd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

const rows = SCENARIOS.map(({ name, line }) => {
  const result = optimizeWorkloadLine(line);
  return {
    Workload: name,
    'Current ($/mo)': usd(result.currentMonthlyCostUsd),
    'Downgrade ($/mo)': usd(result.downgrade.savingUsd),
    'Routing ($/mo)': usd(result.routing.savingUsd),
    'Caching ($/mo)': usd(result.caching.savingUsd),
    'Batch ($/mo)': usd(result.batch.savingUsd),
    'Meterline 20% ($/mo)': usd(result.meterline.savingUsd),
    'Optimised ($/mo)': usd(result.optimisedMonthlyCostUsd),
    'Total Monthly Saving': usd(result.totalMonthlySavingUsd),
    'Total Annual Saving': usd(result.totalAnnualSavingUsd),
    alreadyEfficient: result.alreadyEfficient,
    TargetModel: result.downgrade.selectedModelId,
  };
});

console.log('\nTokenLedger Lever Engine Demo');
console.log('=============================');
console.table(rows);
