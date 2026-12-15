import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleSubmitLeadRequest } from '../src/lib/http-helpers.ts';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  await handleSubmitLeadRequest(req, res);
}
