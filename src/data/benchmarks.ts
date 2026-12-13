export interface BenchmarkEntry {
  score: number | null;
  sourceUrl: string;
  checkedOn: string;
  benchmarkName: string;
  setting: string | null;
  judgment: boolean;
  note?: string;
}

const SOURCE_URL = 'https://artificialanalysis.ai/leaderboards/models';
const CHECKED_ON = '2026-12-13';
const BENCHMARK_NAME = 'Artificial Analysis Intelligence Index v5.0.2';

export const BENCHMARKS: Record<string, BenchmarkEntry> = {
  // OpenAI
  'gpt-6.3-astra': {
    score: 64,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'gpt-6.2-astra': {
    score: 62,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'gpt-6.2-sol': {
    score: 57,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'gpt-6-luna': {
    score: 28,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },

  // Anthropic
  'claude-fable-5.2': {
    score: 65,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'claude-opus-5.5': {
    score: 59,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'claude-sonnet-5.5': {
    score: 55,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'claude-haiku-5.5': {
    score: 37,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },

  // Google
  'gemini-4-carbon': {
    score: 60,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'high',
    judgment: false,
  },
  'gemini-4-neon': {
    score: 62,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'xhigh',
    judgment: false,
  },
  'gemini-4-hydrogen': {
    score: 54,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'xhigh',
    judgment: false,
  },
  'gemini-3.5-flash-lite': {
    score: 12,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: null,
    judgment: false,
  },

  // Mistral
  'mistral-large-4': {
    score: 26,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'high',
    judgment: false,
  },
  'mistral-small-4': {
    score: 4,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'Reasoning variant',
    judgment: false,
  },
  'ministral-3-3b': {
    score: null,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'not benchmarked',
    judgment: true,
    note: 'not benchmarked',
  },

  // DeepSeek
  'deepseek-flash': {
    score: 32,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'max',
    judgment: false,
  },
  'deepseek-v4-pro': {
    score: 23,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'snapshot 0813',
    judgment: true,
    note: 'API alias may point to a newer snapshot',
  },

  // Groq
  'openai/gpt-oss-120b': {
    score: 4,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'High',
    judgment: false,
  },
  'openai/gpt-oss-20b': {
    score: null,
    sourceUrl: SOURCE_URL,
    checkedOn: CHECKED_ON,
    benchmarkName: BENCHMARK_NAME,
    setting: 'not benchmarked',
    judgment: true,
    note: 'not benchmarked',
  },
};
