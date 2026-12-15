import type { ServerResponse } from 'node:http';
import {
  createCreemCheckoutSession,
  isPaidPlanCardId,
} from '../../lib/creemBilling.ts';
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
      error: 'Inicia sesión para contratar un plan.',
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

  const selectedPlanId = body.planCardId ?? body.planId;
  if (!isPaidPlanCardId(selectedPlanId)) {
    return sendJsonResponse(res, 400, {
      ok: false,
      error: 'Plan seleccionado inválido.',
    });
  }

  const result = await createCreemCheckoutSession(authUser, req.headers, {
    planCardId: selectedPlanId,
    autoRenew: body.autoRenew !== false,
    returnUrl: typeof body.returnUrl === 'string' ? body.returnUrl : undefined,
  });

  if (!result.ok) {
    return sendJsonResponse(res, result.status, {
      ok: false,
      error: result.error,
    });
  }

  return sendJsonResponse(res, 200, result);
}
