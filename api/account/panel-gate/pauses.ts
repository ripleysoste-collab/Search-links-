import type { ServerResponse } from 'node:http';
import {
  getPanelCorporatePauses,
  savePanelCorporatePauses,
} from '../../../lib/panelGate.ts';
import type { VercelLikeRequest } from '../../../lib/vercelHttp.ts';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(
  req: VercelLikeRequest,
): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (req.method === 'GET') {
    const result = await getPanelCorporatePauses({ headers: req.headers });
    return sendJson(res, result.ok ? 200 : result.status, result);
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    const result = await savePanelCorporatePauses({
      headers: req.headers,
      pauseStorage: body.pauseStorage,
      pauseUrl: body.pauseUrl,
      storageResumeAt: body.storageResumeAt,
      urlResumeAt: body.urlResumeAt,
    });
    return sendJson(res, result.ok ? 200 : result.status, result);
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, {
    ok: false,
    error: 'Método no permitido. Usa GET o POST.',
  });
}
