import type { IncomingMessage, ServerResponse } from 'node:http';
import { isBlockedPolicyDomain } from '../lib/blockedDomains.ts';
import { extractImagesFromUrl } from '../lib/extractor.ts';
import { PolicyBlockedDomainError } from '../lib/urlSafety.ts';
import {
  checkAndConsumeGuestExtractQuota,
  getPlanLimitsForTier,
  GUEST_EXTRACT_MAX_IMAGES,
  inspectGuestExtractStatus,
  isAdminTestEmail,
  resolveUserPlanTier,
  verifySupabaseBearerUser,
} from '../lib/planLimits.ts';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (payload: unknown) => void;
}

function sendJson(res: VercelLikeResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readRequestBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }

  const chunks: Uint8Array[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  if (req.method === 'GET') {
    const authUser = await verifySupabaseBearerUser(req.headers);
    const status = inspectGuestExtractStatus(
      req.headers,
      req.socket?.remoteAddress,
      authUser,
    );
    if (status.clearCookieHeader) {
      res.setHeader('Set-Cookie', status.clearCookieHeader);
    }
    return sendJson(res, 200, {
      ipBlocked: status.ipBlocked,
      attemptsUsed: status.attemptsUsed,
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Método no permitido. Usa POST.' });
  }

  try {
    const body = await readRequestBody(req);
    const rawUrl = typeof body.url === 'string' ? body.url : '';
    if (isBlockedPolicyDomain(rawUrl).blocked) {
      return sendJson(res, 403, {
        policyBlocked: true,
        error: 'Este dominio viola nuestras políticas de contenido',
      });
    }

    const authUser = await verifySupabaseBearerUser(req.headers);
    const guestQuota = checkAndConsumeGuestExtractQuota(
      req.headers,
      req.socket?.remoteAddress,
      authUser,
    );
    res.setHeader('Set-Cookie', guestQuota.setCookieHeader);

    if (!guestQuota.allowed) {
      return sendJson(res, 429, {
        ipBlocked: true,
        error: 'Su IP ha sido bloqueado. Inicia sesión.',
      });
    }

    const requestedMax =
      typeof body.maxResults === 'number' && Number.isFinite(body.maxResults)
        ? Math.max(1, Math.trunc(body.maxResults))
        : undefined;

    const extractPlanTier = authUser
      ? resolveUserPlanTier(authUser.email, authUser.appMetadata)
      : 'free';
    const tierMaxImages = authUser
      ? getPlanLimitsForTier(extractPlanTier).maxImages
      : GUEST_EXTRACT_MAX_IMAGES;

    const maxResults = !authUser
      ? GUEST_EXTRACT_MAX_IMAGES
      : isAdminTestEmail(authUser.email)
        ? Math.min(requestedMax ?? 50, 50)
        : Math.min(requestedMax ?? tierMaxImages, tierMaxImages);

    const result = await extractImagesFromUrl(rawUrl, { maxResults });

    if (result.images.length === 0) {
      return sendJson(res, 422, {
        error:
          'No se encontraron imágenes válidas de al menos 200×200 píxeles en esa página.',
        sourceUrl: result.sourceUrl,
      });
    }

    return sendJson(res, 200, result);
  } catch (err) {
    if (err instanceof PolicyBlockedDomainError) {
      return sendJson(res, 403, {
        policyBlocked: true,
        error: err.message,
      });
    }
    const message =
      err instanceof Error ? err.message : 'Ocurrió un error al analizar la página.';
    return sendJson(res, 400, { error: message });
  }
}
