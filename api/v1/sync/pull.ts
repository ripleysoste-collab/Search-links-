import type { ServerResponse } from 'node:http';
import { executeSyncPullRequest } from '../../../lib/syncSecret.ts';
import {
  readBoundedJsonRequestBody,
  type VercelLikeRequest,
} from '../../../lib/vercelHttp.ts';

function setSyncHeaders(res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, x-sync-key, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  setSyncHeaders(res);
  res.end(JSON.stringify(payload, null, 2));
}

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    setSyncHeaders(res);
    return res.end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return sendJson(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa GET o POST.',
    });
  }

  let body: Record<string, unknown> | null = null;
  if (req.method === 'POST') {
    try {
      body = await readBoundedJsonRequestBody(req, 16 * 1024);
    } catch {
      body = null;
    }
  }

  const result = await executeSyncPullRequest({
    headers: req.headers,
    url: req.url,
    body,
  });

  if (!result.ok) {
    if (result.retryAfterSeconds) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
    }
    return sendJson(res, result.status, {
      ok: false,
      error: result.error,
      ...(result.retryAfterSeconds ? { retry_after_seconds: result.retryAfterSeconds } : {}),
    });
  }

  return sendJson(res, 200, {
    ok: true,
    meta: result.meta,
    ...result.payload,
  });
}
