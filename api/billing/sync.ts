import type { ServerResponse } from 'node:http';
import { verifyAndSyncPaddleTransaction } from '../../lib/paddleBilling.ts';
import { verifySupabaseBearerUser } from '../../lib/planLimits.ts';
import {
  applyBillingCorsHeaders,
  readJsonRequestBody,
  sendJsonResponse,
  type VercelLikeRequest,
} from '../../lib/vercelHttp.ts';

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (applyBillingCorsHeaders(req, res)) return;
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendJsonResponse(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa POST.',
    });
  }

  const authUser = await verifySupabaseBearerUser(req.headers);
  if (!authUser) {
    return sendJsonResponse(res, 401, {
      ok: false,
      error: 'No autorizado.',
    });
  }

  const body = await readJsonRequestBody(req);
  const transactionId =
    typeof body.transactionId === 'string' ? body.transactionId.trim() : '';

  const autoRenew = body.autoRenew !== false;
  const result = await verifyAndSyncPaddleTransaction(authUser, transactionId, {
    autoRenew,
  });
  if (!result.ok) {
    return sendJsonResponse(res, result.status, {
      ok: false,
      error: result.error,
    });
  }

  return sendJsonResponse(res, 200, result);
}
