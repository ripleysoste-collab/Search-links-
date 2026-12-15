import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  fetchUserFreeUsageLedger,
  getPlanDisplayName,
  isAdminTestEmail,
  resolveUserPlanTier,
  verifySupabaseBearerUser,
} from '../lib/planLimits.ts';
import { consumeChatBurstRateLimit } from '../lib/routeRateLimiter.ts';
import {
  formatDailyChatLimitReachedMessage,
  getSearchLinkIaDailyLimitForTier,
  releaseDailyChatAttemptPersistent,
  reserveDailyChatAttemptPersistent,
  streamSearchLinkChat,
  type SearchLinkChatTurn,
} from '../lib/searchLinkChat.ts';
import {
  detectAiResponseLocaleFromRequest,
  type SupportedLocale,
} from '../lib/localeDetection.ts';
import { readRawRequestBuffer, type VercelLikeRequest } from '../lib/vercelHttp.ts';

const MAX_CHAT_BODY_BYTES = 128 * 1024;

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(
  req: VercelLikeRequest,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return { ok: true, data: req.body as Record<string, unknown> };
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_CHAT_BODY_BYTES) {
      return { ok: false, status: 413, error: 'La solicitud excede el tamaño máximo permitido.' };
    }
    try {
      const parsed = JSON.parse(req.body);
      return {
        ok: true,
        data:
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : {},
      };
    } catch {
      return { ok: true, data: {} };
    }
  }

  try {
    const rawBuf = await readRawRequestBuffer(req as IncomingMessage, MAX_CHAT_BODY_BYTES);
    const raw = rawBuf.toString('utf8').trim();
    if (!raw) return { ok: true, data: {} };
    const parsed = JSON.parse(raw);
    return {
      ok: true,
      data:
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : {},
    };
  } catch (err) {
    if (err instanceof Error && err.message === 'Payload too large') {
      return { ok: false, status: 413, error: 'La solicitud excede el tamaño máximo permitido.' };
    }
    return { ok: true, data: {} };
  }
}

export default async function handler(req: VercelLikeRequest, res: ServerResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, error: 'Método no permitido. Usa POST.' });
  }

  const authUser = await verifySupabaseBearerUser(req.headers);
  if (!authUser) {
    return sendJson(res, 401, {
      ok: false,
      error: 'Inicia sesión con Google para usar BotVex Asistente.',
    });
  }

  const bodyResult = await readJsonBody(req);
  if (!bodyResult.ok) {
    return sendJson(res, bodyResult.status, { ok: false, error: bodyResult.error });
  }
  const body = bodyResult.data;

  const authHeader =
    typeof req.headers.authorization === 'string'
      ? req.headers.authorization.trim()
      : '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : undefined;

  const message = typeof body.message === 'string' ? body.message : '';
  const serviceId =
    typeof body.serviceId === 'string' ? body.serviceId : undefined;
  const serviceSlug =
    typeof body.serviceSlug === 'string' ? body.serviceSlug : undefined;
  const apiKey = typeof body.apiKey === 'string' ? body.apiKey : undefined;
  const serviceName =
    typeof body.serviceName === 'string' ? body.serviceName : undefined;
  const organizationName =
    typeof body.organizationName === 'string'
      ? body.organizationName
      : undefined;
  const userId = authUser.userId;
  const bodyLocale: SupportedLocale =
    body.locale === 'en' || body.locale === 'pt' || body.locale === 'es'
      ? body.locale
      : 'en';
  const detectedAi = await detectAiResponseLocaleFromRequest(
    req.headers,
    req.socket?.remoteAddress,
  );
  const locale: SupportedLocale =
    detectedAi.source !== 'default' ? detectedAi.locale : bodyLocale;
  const preferredReplyLanguage =
    detectedAi.source !== 'default' ? detectedAi.replyLanguageName : null;
  const history = Array.isArray(body.history)
    ? (body.history as SearchLinkChatTurn[])
    : undefined;
  const fallbackProducts = Array.isArray(body.fallbackProducts)
    ? (body.fallbackProducts as Array<{
        id?: string;
        nombre: string;
        categoria: string;
        subcategoria?: string;
        descripcion: string;
        imagen_url?: string;
        url?: string;
      }>)
    : undefined;

  const isAdminAccount = isAdminTestEmail(authUser.email);
  if (!isAdminAccount) {
    const burst = consumeChatBurstRateLimit(`user:${userId}`);
    if (!burst.allowed) {
      res.setHeader('Retry-After', String(burst.retryAfterSeconds));
      return sendJson(res, 429, {
        ok: false,
        rateLimited: true,
        error:
          locale === 'en'
            ? 'Too many chat requests in a short time. Please wait a moment.'
            : locale === 'pt'
              ? 'Muitas consultas em pouco tempo. Aguarde um momento.'
              : 'Demasiadas consultas en poco tiempo. Espera unos segundos.',
      });
    }
  }

  const planTier = resolveUserPlanTier(authUser.email, authUser.appMetadata);
  const dailyLimit = getSearchLinkIaDailyLimitForTier(planTier, isAdminAccount);
  const carriedChatUsed =
    !isAdminAccount && planTier === 'free'
      ? (await fetchUserFreeUsageLedger(authUser)).freeChatUsed
      : 0;

  const reservation = await reserveDailyChatAttemptPersistent({
    actorId: userId,
    headers: req.headers,
    remoteAddress: req.socket?.remoteAddress,
    carriedUsed: carriedChatUsed,
    dailyLimit,
  });

  if (!reservation.allowed) {
    return sendJson(res, 429, {
      ok: false,
      dailyLimitReached: true,
      used: reservation.used,
      limit: reservation.limit,
      day: reservation.day,
      error: formatDailyChatLimitReachedMessage({
        locale,
        planTier,
        limit: reservation.limit,
        planDisplayName: getPlanDisplayName(planTier),
      }),
    });
  }

  let headersSentAsStream = false;

  try {
    for await (const evt of streamSearchLinkChat({
      message,
      history,
      serviceId,
      serviceSlug,
      apiKey,
      bearerToken,
      serviceName,
      organizationName,
      userId,
      locale,
      preferredReplyLanguage,
      fallbackProducts,
    })) {
      if (evt.type === 'error' && !headersSentAsStream) {
        await releaseDailyChatAttemptPersistent(reservation);
        return sendJson(res, evt.status, {
          ok: false,
          error: evt.error,
        });
      }

      if (!headersSentAsStream) {
        headersSentAsStream = true;
        if (reservation.cookieHeader) {
          res.setHeader('Set-Cookie', reservation.cookieHeader);
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
      }

      const outgoingEvent =
        evt.type === 'done'
          ? {
              ...evt,
              dailyLimit: {
                used: reservation.used,
                limit: reservation.limit,
                day: reservation.day,
              },
            }
          : evt;

      res.write(`event: ${evt.type}\ndata: ${JSON.stringify(outgoingEvent)}\n\n`);
    }
  } catch {
    if (!headersSentAsStream) {
      await releaseDailyChatAttemptPersistent(reservation);
      return sendJson(res, 500, { ok: false, error: 'Sin respuesta del servidor.' });
    }
  }

  if (headersSentAsStream) {
    res.end();
    return;
  }

  await releaseDailyChatAttemptPersistent(reservation);
  return sendJson(res, 500, { ok: false, error: 'Sin respuesta del servidor.' });
}
