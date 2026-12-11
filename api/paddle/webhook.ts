import type { ServerResponse } from 'node:http';
import { processPaddleWebhookRequest } from '../../lib/paddleBilling.ts';
import {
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
      error: 'Método no permitido. Usa POST.',
    });
  }

  let rawBody: Buffer;
  try {
    rawBody = await readRawRequestBuffer(req, 256 * 1024);
  } catch {
    return sendJsonResponse(res, 413, { error: 'Payload demasiado grande.' });
  }

  const result = await processPaddleWebhookRequest(
    rawBody,
    req.headers['paddle-signature'],
  );
  return sendJsonResponse(res, result.status, result.body);
}
