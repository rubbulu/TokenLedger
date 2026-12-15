import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleGetReportRequest } from '../../src/lib/http-helpers';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  await handleGetReportRequest(req, res);
}
