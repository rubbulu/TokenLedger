import { describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import intakeHandler from '../../../api-src/intake';
import leadHandler from '../../../api-src/lead';
import getReportHandler from '../../../api-src/reports/[id]';
import saveReportHandler from '../../../api-src/save-report';
import {
  type HttpLikeRequest,
  extractClientIp,
} from '../http-helpers';
import { redactSecrets } from '../server-error-log';

function createMockVercelResponse() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let jsonBody: unknown = null;

  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
      return res;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(body: unknown) {
      jsonBody = body;
      return res;
    },
  };

  return {
    res: res as unknown as VercelResponse,
    getStatus: () => statusCode,
    getBody: () => jsonBody,
    getHeaders: () => headers,
  };
}

describe('Vercel serverless API wrappers and request helpers', () => {
  it('extracts client IP from x-forwarded-for header before fallbacks', () => {
    const fromSingle = extractClientIp({
      headers: { 'x-forwarded-for': '203.0.113.55' },
      socket: { remoteAddress: '127.0.0.1' },
    });
    expect(fromSingle).toBe('203.0.113.55');

    const fromProxyChain = extractClientIp({
      headers: { 'x-forwarded-for': '198.51.100.24, 70.41.3.18, 150.172.238.1' },
    });
    expect(fromProxyChain).toBe('198.51.100.24');

    const fromArrayHeader = extractClientIp({
      headers: { 'x-forwarded-for': ['192.0.2.9, 10.0.0.1'] },
    });
    expect(fromArrayHeader).toBe('192.0.2.9');

    const fromSocketFallback = extractClientIp({
      headers: {},
      socket: { remoteAddress: '127.0.0.1' },
    } satisfies HttpLikeRequest);
    expect(fromSocketFallback).toBe('127.0.0.1');
  });

  it('redacts API keys and bearer tokens before server logging', () => {
    const raw =
      'Request failed with Bearer secret_token_123 and key AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz123456';
    const cleaned = redactSecrets(raw);
    expect(cleaned).not.toContain('secret_token_123');
    expect(cleaned).not.toContain('AIzaSy');
    expect(cleaned).toContain('[REDACTED]');
  });

  it('returns 400 JSON for invalid bodies and malformed JSON across Vercel handlers', async () => {
    const intakeRes = createMockVercelResponse();
    await intakeHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.1' },
        body: { description: '' },
      } as unknown as VercelRequest,
      intakeRes.res,
    );
    expect(intakeRes.getStatus()).toBe(400);
    expect(intakeRes.getBody()).toMatchObject({
      code: 'invalid_input',
      fallbackToManual: true,
    });

    const malformedJsonReq = {
      method: 'POST',
      headers: { 'x-forwarded-for': '203.0.113.1' },
      get body() {
        throw new SyntaxError('Invalid JSON');
      },
    } as unknown as VercelRequest;
    const saveRes = createMockVercelResponse();
    await saveReportHandler(malformedJsonReq, saveRes.res);
    expect(saveRes.getStatus()).toBe(400);
    expect(saveRes.getBody()).toMatchObject({
      code: 'invalid_request_json',
    });

    const reportRes = createMockVercelResponse();
    await getReportHandler(
      {
        method: 'GET',
        headers: {},
        query: { id: 'bad!' },
      } as unknown as VercelRequest,
      reportRes.res,
    );
    expect(reportRes.getStatus()).toBe(400);
    expect(reportRes.getBody()).toMatchObject({
      code: 'invalid_report_id',
    });

    const leadRes = createMockVercelResponse();
    await leadHandler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.1' },
        body: { email: 'not-an-email' },
      } as unknown as VercelRequest,
      leadRes.res,
    );
    expect(leadRes.getStatus()).toBe(400);
    expect(leadRes.getBody()).toMatchObject({
      code: 'invalid_lead',
    });
  });

  it('returns 500 JSON and logs without secrets when Supabase counter fails in /api/intake', async () => {
    const prevGemini = process.env.GEMINI_API_KEY;
    const prevUrl = process.env.SUPABASE_URL;
    const prevRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValue(
        new Error('Supabase RPC failed using Bearer secret-supabase-key'),
      );

    try {
      process.env.GEMINI_API_KEY = 'AIzaTestDummyKey1234567890abcdef';
      process.env.SUPABASE_URL = 'https://example.supabase.co';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'secret-supabase-key';

      const intakeRes = createMockVercelResponse();
      await intakeHandler(
        {
          method: 'POST',
          headers: { 'x-forwarded-for': '203.0.113.77' },
          body: { description: '50k support chats a month on gpt-6.3-astra' },
        } as unknown as VercelRequest,
        intakeRes.res,
      );

      expect(intakeRes.getStatus()).toBe(500);
      expect(intakeRes.getBody()).toMatchObject({
        code: 'rate_limit_error',
        fallbackToManual: true,
      });
      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      const loggedText = consoleErrorSpy.mock.calls[0].join(' ');
      expect(loggedText).not.toContain('secret-supabase-key');
      expect(loggedText).not.toContain('AIzaTestDummyKey');
    } finally {
      fetchSpy.mockRestore();
      consoleErrorSpy.mockRestore();
      process.env.GEMINI_API_KEY = prevGemini;
      process.env.SUPABASE_URL = prevUrl;
      process.env.SUPABASE_SERVICE_ROLE_KEY = prevRole;
    }
  });
});
