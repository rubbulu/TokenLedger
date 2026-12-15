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
  ipMaxPerHour?: number;
  ipWindowMs?: number;
  dailyCap?: number;
  now?: () => number;
}

export interface IntakeRateLimiter {
  checkAndConsume(ip: string): IntakeRateLimitDecision;
  getSnapshot(): {
    dayKey: string;
    dailyCount: number;
    trackedIpCount: number;
  };
}

function formatUtcDayKey(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

function normalizeIp(rawIp: string): string {
  const trimmed = rawIp.trim();
  return trimmed.length > 0 ? trimmed : 'unknown';
}

export function createIntakeRateLimiter(
  options: IntakeRateLimiterOptions = {},
): IntakeRateLimiter {
  const ipMaxPerHour = options.ipMaxPerHour ?? INTAKE_IP_MAX_PER_HOUR;
  const ipWindowMs = options.ipWindowMs ?? INTAKE_IP_WINDOW_MS;
  const dailyCap = options.dailyCap ?? INTAKE_DAILY_CAP;
  const nowFn = options.now ?? (() => Date.now());

  let currentDayKey = formatUtcDayKey(nowFn());
  let dailyCount = 0;
  const ipTimestamps = new Map<string, number[]>();

  function pruneIfDayRolled(nowMs: number) {
    const dayKey = formatUtcDayKey(nowMs);
    if (dayKey !== currentDayKey) {
      currentDayKey = dayKey;
      dailyCount = 0;
    }
  }

  function pruneOldIpEntries(nowMs: number) {
    const cutoff = nowMs - ipWindowMs;
    for (const [key, timestamps] of ipTimestamps.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        ipTimestamps.delete(key);
      } else {
        ipTimestamps.set(key, fresh);
      }
    }
  }

  return {
    checkAndConsume(rawIp: string): IntakeRateLimitDecision {
      const nowMs = nowFn();
      pruneIfDayRolled(nowMs);

      if (dailyCount >= dailyCap) {
        return {
          allowed: false,
          status: 429,
          code: 'daily_cap_reached',
          message: DAILY_CAP_REACHED_MESSAGE,
        };
      }

      const ip = normalizeIp(rawIp);
      const cutoff = nowMs - ipWindowMs;
      const existing = (ipTimestamps.get(ip) ?? []).filter((ts) => ts > cutoff);

      if (existing.length >= ipMaxPerHour) {
        ipTimestamps.set(ip, existing);
        const oldestInWindow = existing[0] ?? nowMs;
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((oldestInWindow + ipWindowMs - nowMs) / 1_000),
        );
        return {
          allowed: false,
          status: 429,
          code: 'rate_limit_ip',
          message: `You have reached the hourly limit of ${ipMaxPerHour} AI intake requests. Please wait a bit or fill in the form manually below.`,
          retryAfterSeconds,
        };
      }

      // Periodically keep map bounded.
      if (ipTimestamps.size > 500) {
        pruneOldIpEntries(nowMs);
      }

      existing.push(nowMs);
      ipTimestamps.set(ip, existing);
      dailyCount += 1;

      return {
        allowed: true,
        remainingDaily: Math.max(0, dailyCap - dailyCount),
        remainingIpHourly: Math.max(0, ipMaxPerHour - existing.length),
      };
    },

    getSnapshot() {
      const nowMs = nowFn();
      pruneIfDayRolled(nowMs);
      pruneOldIpEntries(nowMs);
      return {
        dayKey: currentDayKey,
        dailyCount,
        trackedIpCount: ipTimestamps.size,
      };
    },
  };
}
