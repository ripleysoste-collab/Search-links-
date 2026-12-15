import type { ServerResponse } from 'node:http';
import { handleCreemWebhookEvent } from '../../lib/creemBilling.ts';
import {
  PayloadTooLargeError,
  readRawRequestBuffer,
  sendJsonResponse,
  type VercelLikeRequest,
} from '../../lib/vercelHttp.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJsonResponse(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa POST.',
    });
  }

  let rawBody: Buffer;
  try {
    rawBody = await readRawRequestBuffer(req, 512 * 1024);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return sendJsonResponse(res, 413, { ok: false, error: err.message });
    }
    return sendJsonResponse(res, 400, { ok: false, error: 'Cuerpo inválido.' });
  }

  const result = await handleCreemWebhookEvent({
    rawBody,
    signatureHeader: req.headers['creem-signature'],
  });

  if (!result.ok) {
    return sendJsonResponse(res, result.status, {
      ok: false,
      error: result.error,
    });
  }

  return sendJsonResponse(res, 200, {
    ok: true,
    ...(result.ignored ? { ignored: true } : {}),
  });
}
