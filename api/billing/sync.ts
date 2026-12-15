import type { ServerResponse } from 'node:http';
import { syncCreemCheckoutForUser } from '../../lib/creemBilling.ts';
import { verifySupabaseBearerUser } from '../../lib/planLimits.ts';
import {
  applyBillingCorsHeaders,
  PayloadTooLargeError,
  readBoundedJsonRequestBody,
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
      error: 'Inicia sesión para verificar tu pago.',
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonRequestBody(req, 64 * 1024);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return sendJsonResponse(res, 413, { ok: false, error: err.message });
    }
    return sendJsonResponse(res, 400, { ok: false, error: 'Solicitud inválida.' });
  }

  const result = await syncCreemCheckoutForUser(authUser, {
    checkoutId: typeof body.checkoutId === 'string' ? body.checkoutId : undefined,
    subscriptionId:
      typeof body.subscriptionId === 'string' ? body.subscriptionId : undefined,
  });

  if (!result.ok) {
    return sendJsonResponse(res, result.status, {
      ok: false,
      error: result.error,
    });
  }

  return sendJsonResponse(res, 200, result);
}
