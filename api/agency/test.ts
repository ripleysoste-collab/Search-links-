import type { ServerResponse } from 'node:http';
import { executeAgencyServerTest } from '../../lib/agencySync.ts';
import {
  PayloadTooLargeError,
  readBoundedJsonRequestBody,
  type VercelLikeRequest,
} from '../../lib/vercelHttp.ts';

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
    body = await readBoundedJsonRequestBody(req, 64 * 1024);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return sendJson(res, 413, {
        ok: false,
        error: 'El cuerpo de la petición excede el límite permitido (64 KB).',
      });
    }
    return sendJson(res, 400, {
      ok: false,
      error: 'No se pudo procesar el cuerpo de la petición.',
    });
  }

  const result = await executeAgencyServerTest(req.headers, {
    serverUrl: typeof body.serverUrl === 'string' ? body.serverUrl : undefined,
    catalogApiKey:
      typeof body.catalogApiKey === 'string' ? body.catalogApiKey : undefined,
  });

  if (!result.ok) {
    return sendJson(res, result.status, result);
  }

  return sendJson(res, 200, result);
}
