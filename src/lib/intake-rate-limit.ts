import { formatUtcHourKey, normalizeRateLimitIp } from './reports-schema.ts';
import type { SupabaseStore } from './supabase-server.ts';

export const INTAKE_IP_MAX_PER_HOUR = 5;
export const INTAKE_IP_WINDOW_MS = 60 * 60 * 1_000;
export const INTAKE_DAILY_CAP = 150;

export const DAILY_CAP_REACHED_MESSAGE =
  'AI intake is paused for today, use the form';

export type IntakeRateLimitDecision =
  | {
      allowed: true;
      remainingDaily: number;
      remainingIpHourly: number;
    }
  | {
      allowed: false;
      status: 429;
      code: 'daily_cap_reached' | 'rate_limit_ip';
      message: string;
      retryAfterSeconds?: number;
    };

export interface IntakeRateLimiterOptions {
  store: Pick<SupabaseStore, 'incrementCounter'>;
  ipMaxPerHour?: number;
  dailyCap?: number;
  now?: () => number;
}

export interface IntakeRateLimiter {
  checkAndConsume(ip: string): Promise<IntakeRateLimitDecision>;
}

export function formatUtcDayKey(timestampMs: number = Date.now()): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

export function buildIntakeHourlyIpKey(
  rawIp: string,
  nowMs: number = Date.now(),
): string {
  return `intake_ip:${normalizeRateLimitIp(rawIp)}:${formatUtcHourKey(nowMs)}`;
}

export function buildIntakeDailyCapKey(nowMs: number = Date.now()): string {
  return `intake_daily:${formatUtcDayKey(nowMs)}`;
}

function secondsUntilNextUtcHour(nowMs: number): number {
  const msIntoHour = nowMs % INTAKE_IP_WINDOW_MS;
  const remainingMs = INTAKE_IP_WINDOW_MS - msIntoHour;
  return Math.max(1, Math.ceil(remainingMs / 1_000));
}

export function createIntakeRateLimiter(
  options: IntakeRateLimiterOptions,
): IntakeRateLimiter {
  const { store } = options;
  const ipMaxPerHour = options.ipMaxPerHour ?? INTAKE_IP_MAX_PER_HOUR;
  const dailyCap = options.dailyCap ?? INTAKE_DAILY_CAP;
  const nowFn = options.now ?? (() => Date.now());

  return {
    async checkAndConsume(rawIp: string): Promise<IntakeRateLimitDecision> {
      const nowMs = nowFn();
      const ipKey = buildIntakeHourlyIpKey(rawIp, nowMs);
      const ipCount = await store.incrementCounter(ipKey);

      if (ipCount > ipMaxPerHour) {
        return {
          allowed: false,
          status: 429,
          code: 'rate_limit_ip',
          message: `You have reached the hourly limit of ${ipMaxPerHour} AI intake requests. Please wait a bit or fill in the form manually below.`,
          retryAfterSeconds: secondsUntilNextUtcHour(nowMs),
        };
      }

      const dailyKey = buildIntakeDailyCapKey(nowMs);
      const dailyCount = await store.incrementCounter(dailyKey);

      if (dailyCount > dailyCap) {
        return {
          allowed: false,
          status: 429,
          code: 'daily_cap_reached',
          message: DAILY_CAP_REACHED_MESSAGE,
        };
      }

      return {
        allowed: true,
        remainingDaily: Math.max(0, dailyCap - dailyCount),
        remainingIpHourly: Math.max(0, ipMaxPerHour - ipCount),
      };
    },
  };
}
