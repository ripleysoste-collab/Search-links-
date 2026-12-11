import type { ServerResponse } from 'node:http';
import { getPublicBillingConfig } from '../../lib/paddleBilling.ts';
import {
  applyBillingCorsHeaders,
  sendJsonResponse,
  type VercelLikeRequest,
} from '../../lib/vercelHttp.ts';

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (applyBillingCorsHeaders(req, res)) return;
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return sendJsonResponse(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa GET.',
    });
  }

  return sendJsonResponse(res, 200, {
    ok: true,
    ...getPublicBillingConfig(),
  });
}
