import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  fetchUserFreeUsageLedger,
  getPlanDisplayName,
  isAdminTestEmail,
  resolveUserPlanTier,
  verifySupabaseBearerUser,
} from '../lib/planLimits.ts';
import {
  checkDailyLimit,
  consumeDailyLimit,
  formatDailyChatLimitReachedMessage,
  getSearchLinkIaDailyLimitForTier,
  streamSearchLinkChat,
  type SearchLinkChatTurn,
} from '../lib/searchLinkChat.ts';
import {
  detectAiResponseLocaleFromRequest,
  type SupportedLocale,
} from '../lib/localeDetection.ts';

interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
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

export default async function handler(req: VercelLikeRequest, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Método no permitido. Usa POST.' });
  }

  const authUser = await verifySupabaseBearerUser(req.headers);
  const authHeader =
    typeof req.headers.authorization === 'string'
      ? req.headers.authorization.trim()
      : '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : undefined;
  const body = await readJsonBody(req);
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
  const userId = authUser?.userId;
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

  const isAdminAccount = Boolean(authUser && isAdminTestEmail(authUser.email));
  const planTier = authUser
    ? resolveUserPlanTier(authUser.email, authUser.appMetadata)
    : 'free';
  const dailyLimit = getSearchLinkIaDailyLimitForTier(planTier, isAdminAccount);
  const carriedChatUsed =
    authUser && !isAdminAccount && planTier === 'free'
      ? (await fetchUserFreeUsageLedger(authUser)).freeChatUsed
      : 0;

  const limitStatus = checkDailyLimit(
    req.headers,
    userId,
    req.socket?.remoteAddress,
    carriedChatUsed,
    dailyLimit,
  );
  if (!limitStatus.allowed) {
    return sendJson(res, 429, {
      ok: false,
      dailyLimitReached: true,
      used: limitStatus.used,
      limit: limitStatus.limit,
      day: limitStatus.day,
      error: formatDailyChatLimitReachedMessage({
        locale,
        planTier,
        limit: limitStatus.limit,
        planDisplayName: getPlanDisplayName(planTier),
      }),
    });
  }

  let headersSentAsStream = false;
  let consumedDaily: ReturnType<typeof consumeDailyLimit> | null = null;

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
      return sendJson(res, evt.status, {
        ok: false,
        error: evt.error,
      });
    }

    if (!headersSentAsStream) {
      headersSentAsStream = true;
      consumedDaily = consumeDailyLimit(
        req.headers,
        userId,
        req.socket?.remoteAddress,
        carriedChatUsed,
        dailyLimit,
      );
      res.setHeader('Set-Cookie', consumedDaily.cookieHeader);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
    }

    const outgoingEvent =
      evt.type === 'done' && consumedDaily
        ? {
            ...evt,
            dailyLimit: {
              used: consumedDaily.used,
              limit: consumedDaily.limit,
              day: consumedDaily.day,
            },
          }
        : evt;

    res.write(`event: ${evt.type}\ndata: ${JSON.stringify(outgoingEvent)}\n\n`);
  }

  if (headersSentAsStream) {
    res.end();
    return;
  }
  return sendJson(res, 500, { ok: false, error: 'Sin respuesta del servidor.' });
}
