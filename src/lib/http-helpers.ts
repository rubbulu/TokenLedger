import { executeIntake } from './intake-server.ts';
import {
  type ServerStorageEnv,
  executeGetReport,
  executeSaveReport,
  executeSubmitLead,
} from './reports-server.ts';
import { logServerError } from './server-error-log.ts';

export interface HttpLikeRequest {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, unknown>;
  params?: Record<string, string | undefined>;
  body?: unknown;
  ip?: string;
  socket?: { remoteAddress?: string | null };
}

export interface HttpLikeResponse {
  setHeader(name: string, value: string): unknown;
  status(statusCode: number): HttpLikeResponse;
  json(body: unknown): unknown;
}

export function getStorageEnv(): ServerStorageEnv {
  return {
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    resendApiKey: process.env.RESEND_API_KEY,
    resendFromEmail: process.env.RESEND_FROM_EMAIL,
    appUrl: process.env.APP_URL,
    vercelUrl: process.env.VERCEL_URL,
  };
}

export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}

function getHeaderValue(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string,
): string | undefined {
  if (!headers) {
    return undefined;
  }
  const direct = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(direct)) {
    return direct[0];
  }
  return typeof direct === 'string' ? direct : undefined;
}

export function extractClientIp(req: HttpLikeRequest): string {
  const forwardedFor = getHeaderValue(req.headers, 'x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor
      .split(',')
      .map((part) => part.trim())
      .find((part) => part.length > 0);
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = getHeaderValue(req.headers, 'x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }

  const expressIp = req.ip?.trim();
  if (expressIp) {
    return expressIp;
  }

  const socketIp = req.socket?.remoteAddress?.trim();
  if (socketIp) {
    return socketIp;
  }

  return 'unknown';
}

export function readJsonBody(
  req: HttpLikeRequest,
): { ok: true; body: unknown } | { ok: false } {
  try {
    const raw = req.body;
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (!trimmed) {
        return { ok: true, body: undefined };
      }
      return { ok: true, body: JSON.parse(trimmed) };
    }
    return { ok: true, body: raw };
  } catch {
    return { ok: false };
  }
}

function sendMethodNotAllowed(
  res: HttpLikeResponse,
  allowedMethod: 'GET' | 'POST',
): void {
  res.setHeader('Allow', allowedMethod);
  res.status(405).json({
    error: `Method not allowed. Use ${allowedMethod}.`,
    code: 'method_not_allowed',
  });
}

function sendInvalidJson(
  res: HttpLikeResponse,
  extra?: Record<string, unknown>,
): void {
  res.status(400).json({
    error: 'Invalid JSON request payload. Please try again.',
    code: 'invalid_request_json',
    ...extra,
  });
}

export async function handleIntakeRequest(
  req: HttpLikeRequest,
  res: HttpLikeResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendMethodNotAllowed(res, 'POST');
    return;
  }

  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    sendInvalidJson(res, { fallbackToManual: true });
    return;
  }

  try {
    const result = await executeIntake({
      body: parsedBody.body,
      clientIp: extractClientIp(req),
      apiKey: getGeminiApiKey(),
      storageEnv: getStorageEnv(),
    });

    if (result.status !== 200 && result.headers) {
      for (const [headerName, headerValue] of Object.entries(result.headers)) {
        res.setHeader(headerName, headerValue);
      }
    }

    res.status(result.status).json(result.body);
  } catch (err) {
    logServerError('api/intake', err);
    res.status(500).json({
      error: 'AI intake failed unexpectedly. Please use the manual form below.',
      code: 'internal_error',
      fallbackToManual: true,
    });
  }
}

export async function handleSaveReportRequest(
  req: HttpLikeRequest,
  res: HttpLikeResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendMethodNotAllowed(res, 'POST');
    return;
  }

  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    sendInvalidJson(res);
    return;
  }

  try {
    const result = await executeSaveReport({
      body: parsedBody.body,
      clientIp: extractClientIp(req),
      env: getStorageEnv(),
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    logServerError('api/save-report', err);
    res.status(500).json({
      error: 'Could not save your report right now. Please try again shortly.',
      code: 'internal_error',
    });
  }
}

export async function handleGetReportRequest(
  req: HttpLikeRequest,
  res: HttpLikeResponse,
): Promise<void> {
  if (req.method !== 'GET') {
    sendMethodNotAllowed(res, 'GET');
    return;
  }

  try {
    const rawId = req.params?.id ?? req.query?.id;
    const reportId = Array.isArray(rawId)
      ? (rawId[0] ?? '')
      : typeof rawId === 'string'
        ? rawId
        : '';

    const result = await executeGetReport({
      id: reportId,
      env: getStorageEnv(),
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    logServerError('api/reports', err);
    res.status(500).json({
      error: 'Could not load the saved report right now.',
      code: 'internal_error',
    });
  }
}

export async function handleSubmitLeadRequest(
  req: HttpLikeRequest,
  res: HttpLikeResponse,
): Promise<void> {
  if (req.method !== 'POST') {
    sendMethodNotAllowed(res, 'POST');
    return;
  }

  const parsedBody = readJsonBody(req);
  if (!parsedBody.ok) {
    sendInvalidJson(res);
    return;
  }

  try {
    const result = await executeSubmitLead({
      body: parsedBody.body,
      clientIp: extractClientIp(req),
      env: getStorageEnv(),
    });
    res.status(result.status).json(result.body);
  } catch (err) {
    logServerError('api/lead', err);
    res.status(500).json({
      error: 'Could not save your request right now. Please try again shortly.',
      code: 'internal_error',
    });
  }
}
