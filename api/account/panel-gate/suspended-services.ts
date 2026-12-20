import type { ServerResponse } from 'node:http';
import {
  addPanelSuspendedService,
  getPanelSuspendedServices,
  removePanelSuspendedService,
} from '../../../lib/panelGate.ts';
import type { VercelLikeRequest as BaseVercelLikeRequest } from '../../../lib/vercelHttp.ts';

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
    const result = await getPanelSuspendedServices({ headers: req.headers });
    return sendJson(res, result.ok ? 200 : result.status, result);
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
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
    const body = await readJsonBody(req);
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
