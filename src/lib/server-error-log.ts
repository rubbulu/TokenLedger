const SECRET_ENV_NAMES = [
  'GEMINI_API_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'RESEND_API_KEY',
] as const;

export function redactSecrets(rawText: string): string {
  let sanitized = rawText;

  if (typeof process !== 'undefined' && process.env) {
    for (const envName of SECRET_ENV_NAMES) {
      const secretVal = process.env[envName]?.trim();
      if (secretVal && secretVal.length >= 6) {
        sanitized = sanitized.split(secretVal).join('[REDACTED]');
      }
    }
  }

  return sanitized
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED]')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]')
    .replace(/\bre_[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED]');
}

export function logServerError(scope: string, err: unknown): void {
  const detail =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'string'
        ? err
        : 'Unknown error';
  console.error(`[${scope}]`, redactSecrets(detail));
}
