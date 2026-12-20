import type { ServerResponse } from 'node:http';
import {
  addPanelSuspendedService,
  getPanelSuspendedServices,
  removePanelSuspendedService,
} from '../../../lib/panelGate.ts';
import {
  PayloadTooLargeError,
  readBoundedJsonRequestBody,
  type VercelLikeRequest as BaseVercelLikeRequest,
} from '../../../lib/vercelHttp.ts';

interface VercelLikeRequest extends BaseVercelLikeRequest {
  query?: Record<string, string | string[] | undefined>;
}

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
  if (req.method === 'GET') {
    const result = await getPanelSuspendedServices({ headers: req.headers });
    return sendJson(res, result.ok ? 200 : result.status, result);
  }

  if (req.method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = await readBoundedJsonRequestBody(req, 16 * 1024);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        return sendJson(res, 413, { ok: false, error: err.message });
      }
      return sendJson(res, 400, { ok: false, error: 'Solicitud inválida.' });
    }
    const result =
      body.action === 'remove'
        ? await removePanelSuspendedService({
            headers: req.headers,
            targetKey: body.targetKey,
          })
        : await addPanelSuspendedService({
            headers: req.headers,
            url: body.url,
          });
    return sendJson(res, result.ok ? 200 : result.status, result);
  }

  if (req.method === 'DELETE') {
    let body: Record<string, unknown>;
    try {
      body = await readBoundedJsonRequestBody(req, 16 * 1024);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        return sendJson(res, 413, { ok: false, error: err.message });
      }
      return sendJson(res, 400, { ok: false, error: 'Solicitud inválida.' });
    }
    const queryTarget =
      typeof req.query?.targetKey === 'string' ? req.query.targetKey : undefined;
    const result = await removePanelSuspendedService({
      headers: req.headers,
      targetKey: body.targetKey ?? queryTarget,
    });
    return sendJson(res, result.ok ? 200 : result.status, result);
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return sendJson(res, 405, {
    ok: false,
    error: 'Método no permitido. Usa GET, POST o DELETE.',
  });
}
