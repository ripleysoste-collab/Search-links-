import type { ServerResponse } from 'node:http';
import { getPanelUserDetail } from '../../../lib/panelGate.ts';
import type { VercelLikeRequest } from '../../../lib/vercelHttp.ts';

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
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa GET.',
    });
  }

  let userId = '';
  try {
    const parsedUrl = new URL(req.url || '/', 'http://localhost');
    userId = parsedUrl.searchParams.get('userId') || '';
  } catch {
    userId = '';
  }

  const result = await getPanelUserDetail({ headers: req.headers, userId });
  return sendJson(res, result.ok ? 200 : result.status, result);
}
