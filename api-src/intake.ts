import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleIntakeRequest } from '../src/lib/http-helpers';

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  await handleIntakeRequest(req, res);
}
