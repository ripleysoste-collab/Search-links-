import type { ServerResponse } from 'node:http';
import { verifyPanelRecoveryAccess } from '../../../lib/panelGate.ts';
import {
  PayloadTooLargeError,
  readBoundedJsonRequestBody,
  type VercelLikeRequest,
} from '../../../lib/vercelHttp.ts';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(JSON.stringify(payload));
}

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa POST.',
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonRequestBody(req, 8 * 1024);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return sendJson(res, 413, { ok: false, error: err.message });
    }
    return sendJson(res, 400, { ok: false, error: 'Solicitud inválida.' });
  }

  const result = verifyPanelRecoveryAccess({
    headers: req.headers,
    remoteAddress: req.socket?.remoteAddress,
    pathname: body.pathname,
    recoveryToken: body.recoveryToken,
  });
  if (!result.ok && result.retryAfterSeconds) {
    res.setHeader('Retry-After', String(result.retryAfterSeconds));
  }
  return sendJson(res, result.ok ? 200 : result.status, result);
}
