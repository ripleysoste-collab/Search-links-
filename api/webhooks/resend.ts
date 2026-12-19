import type { ServerResponse } from 'node:http';
import { verifyAndParseResendWebhook } from '../../lib/resendEmail.ts';
import type { VercelLikeRequest } from '../../lib/vercelHttp.ts';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

async function readRawBody(req: VercelLikeRequest): Promise<string> {
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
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

  const rawBody = await readRawBody(req);
  const verified = verifyAndParseResendWebhook({
    headers: req.headers,
    rawBody,
  });

  if (!verified.ok) {
    return sendJson(res, verified.status, {
      ok: false,
      error: verified.error || 'Webhook rechazado.',
    });
  }

  return sendJson(res, 200, {
    ok: true,
    received: true,
    type: verified.eventType || null,
  });
}
