import type { ServerResponse } from 'node:http';
import { getAccountModerationForUser } from '../../lib/accountModeration.ts';
import { verifySupabaseBearerUser } from '../../lib/planLimits.ts';
import type { VercelLikeRequest } from '../../lib/vercelHttp.ts';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa GET.',
    });
  }

  const authUser = await verifySupabaseBearerUser(req.headers);
  if (!authUser) {
    return sendJson(res, 401, {
      ok: false,
      error: 'Inicia sesión para continuar.',
    });
  }

  const moderation = await getAccountModerationForUser({
    userId: authUser.userId,
    email: authUser.email,
  });

  return sendJson(res, 200, { ok: true, moderation });
}
