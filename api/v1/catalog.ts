import type { ServerResponse } from 'node:http';
import { getClientIp } from '../../lib/clientIp.ts';
import {
  extractCoreRequestParams,
  resolveSearchLinkCoreEndpoint,
  SEARCH_LINK_CORE_NAME,
  SEARCH_LINK_CORE_VERSION,
} from '../../lib/supabaseServer.ts';
import {
  readRawRequestBuffer,
  type VercelLikeRequest,
} from '../../lib/vercelHttp.ts';

export const config = {
  api: {
    bodyParser: false,
  },
};

function setCoreHeaders(res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, x-api-key, Content-Type, X-SearchLink-Signature, X-SearchLink-Secret, X-Quick-Security-Secret, X-SearchLink-Timestamp',
  );
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('X-Search-Link-Core', SEARCH_LINK_CORE_VERSION);
  res.setHeader('Cache-Control', 'no-store');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  setCoreHeaders(res);
  res.end(JSON.stringify(payload, null, 2));
}

async function parsePostBody(req: VercelLikeRequest): Promise<{
  ok: true;
  body: Record<string, unknown> | null;
  rawBody: string;
} | {
  ok: false;
  status: number;
  error: string;
}> {
  if (
    req.body &&
    typeof req.body === 'object' &&
    !Buffer.isBuffer(req.body) &&
    !Array.isArray(req.body)
  ) {
    const record = req.body as Record<string, unknown>;
    return { ok: true, body: record, rawBody: JSON.stringify(record) };
  }

  let rawBody = '';
  try {
    const buf = await readRawRequestBuffer(req, 64 * 1024);
    rawBody = buf.toString('utf8');
  } catch {
    return {
      ok: false,
      status: 413,
      error: 'El cuerpo de la petición POST excede el límite permitido (64 KB).',
    };
  }

  const trimmed = rawBody.trim();
  if (!trimmed) {
    return { ok: true, body: null, rawBody };
  }

  try {
    const decoded = JSON.parse(trimmed);
    const body =
      decoded && typeof decoded === 'object' && !Array.isArray(decoded)
        ? (decoded as Record<string, unknown>)
        : null;
    return { ok: true, body, rawBody };
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'El cuerpo JSON de la petición POST no es válido.',
    };
  }
}

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    setCoreHeaders(res);
    return res.end();
  }

  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return sendJson(res, 405, {
      ok: false,
      system: SEARCH_LINK_CORE_NAME,
      error: 'Método no permitido. Usa GET o POST.',
    });
  }

  let postContext: {
    method: 'GET' | 'POST';
    body: Record<string, unknown> | null;
    rawBody: string;
  } = { method: 'GET', body: null, rawBody: '' };

  if (req.method === 'POST') {
    const parsed = await parsePostBody(req);
    if (!parsed.ok) {
      return sendJson(res, parsed.status, {
        ok: false,
        system: SEARCH_LINK_CORE_NAME,
        version: SEARCH_LINK_CORE_VERSION,
        error: parsed.error,
      });
    }
    postContext = { method: 'POST', body: parsed.body, rawBody: parsed.rawBody };
  }

  const params = extractCoreRequestParams(
    req.url,
    req.headers,
    undefined,
    postContext,
  );
  const result = await resolveSearchLinkCoreEndpoint({
    ...params,
    enforceTrafficRules: true,
    clientIp: getClientIp(req.headers, req.socket?.remoteAddress),
  });

  if (!result.ok) {
    if (result.retryAfterSeconds) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
    }
    return sendJson(res, result.status, {
      ok: false,
      system: SEARCH_LINK_CORE_NAME,
      version: SEARCH_LINK_CORE_VERSION,
      error: result.error,
    });
  }

  return sendJson(res, 200, {
    ok: true,
    ...result.data,
  });
}
