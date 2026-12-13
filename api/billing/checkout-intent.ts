import type { ServerResponse } from 'node:http';
import {
  createPaddleCheckoutIntent,
  isValidPaidPlanCardId,
} from '../../lib/paddleBilling.ts';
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
      error: 'Inicia sesión con tu cuenta antes de suscribirte a un plan.',
    });
  }

  const body = await readJsonRequestBody(req);
  if (!isValidPaidPlanCardId(body.planId)) {
    return sendJsonResponse(res, 400, {
      ok: false,
      error: 'Plan seleccionado no válido.',
    });
  }

  const autoRenew = body.autoRenew !== false;
  const intent = await createPaddleCheckoutIntent(authUser, body.planId, {
    autoRenew,
  });
  if (!intent.ok) {
    return sendJsonResponse(res, intent.status, intent);
  }
  return sendJsonResponse(res, 200, intent);
}
