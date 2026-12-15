import type { ServerResponse } from 'node:http';
import {
  buildBillingStatusResponse,
  reconcileCreemSubscriptionIfNeeded,
} from '../../lib/creemBilling.ts';
import { verifySupabaseBearerUser } from '../../lib/planLimits.ts';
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

  const authUser = await verifySupabaseBearerUser(req.headers);
  if (!authUser) {
    return sendJsonResponse(res, 401, {
      ok: false,
      error: 'Inicia sesión para consultar tu suscripción.',
    });
  }

  const syncedUser = await reconcileCreemSubscriptionIfNeeded(authUser);
  return sendJsonResponse(
    res,
    200,
    buildBillingStatusResponse(syncedUser.email, syncedUser.appMetadata),
  );
}
