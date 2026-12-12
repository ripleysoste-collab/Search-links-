import type { ServerResponse } from 'node:http';
import {
  isValidPaidPlanCardId,
  previewPaddleSubscriptionPlanChange,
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
      error: 'Inicia sesión para consultar el cambio de plan.',
    });
  }

  const body = await readJsonRequestBody(req);
  if (!isValidPaidPlanCardId(body.planId)) {
    return sendJsonResponse(res, 400, {
      ok: false,
      error: 'Plan seleccionado no válido.',
    });
  }

  const result = await previewPaddleSubscriptionPlanChange(authUser, body.planId);
  if (!result.ok) {
    return sendJsonResponse(res, result.status, result);
  }
  return sendJsonResponse(res, 200, result);
}
