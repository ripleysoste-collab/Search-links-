import type { ServerResponse } from 'node:http';
import { isBlockedPolicyDomain } from '../lib/blockedDomains.ts';
import {
  buildSinglePauseError,
  getCorporatePauses,
} from '../lib/corporatePauses.ts';
import { getSuspendedServices } from '../lib/suspendedServices.ts';
import { sanitizePublicErrorMessage } from '../lib/errorSanitizer.ts';
import { extractImagesFromUrl } from '../lib/extractor.ts';
import { ResourceBusyError } from '../lib/resourceLimiter.ts';
import {
  consumeExtractIpBurstLimit,
  consumeExtractUserRateLimit,
} from '../lib/routeRateLimiter.ts';
import { PolicyBlockedDomainError } from '../lib/urlSafety.ts';
import {
  ADMIN_EXTRACT_MAX_IMAGES,
  checkAndConsumeGuestExtractQuota,
  getClientIp,
  getPlanLimitsForTier,
  GUEST_EXTRACT_MAX_IMAGES,
  inspectGuestExtractStatus,
  isAdminTestEmail,
  resolveUserPlanTier,
  verifySupabaseBearerUser,
} from '../lib/planLimits.ts';
import {
  PayloadTooLargeError,
  readBoundedJsonRequestBody,
  type VercelLikeRequest as BaseVercelLikeRequest,
} from '../lib/vercelHttp.ts';

interface VercelLikeRequest extends BaseVercelLikeRequest {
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
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'GET') {
    const [authUser, pauses, suspendedServices] = await Promise.all([
      verifySupabaseBearerUser(req.headers),
      getCorporatePauses(),
      getSuspendedServices(),
    ]);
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
      pauses,
      suspendedServices,
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { error: 'Método no permitido. Usa POST.' });
  }

  try {
    const pauses = await getCorporatePauses();
    if (pauses.pauseUrl) {
      const pauseBoth = pauses.pauseStorage && pauses.pauseUrl;
      return sendJson(res, 503, {
        servicePaused: true,
        pauseKind: 'url',
        pauseBoth,
        resumeAt: pauses.urlResumeAt,
        error: buildSinglePauseError(pauseBoth ? 'both' : 'url'),
      });
    }
    let body: Record<string, unknown>;
    try {
      body = await readBoundedJsonRequestBody(req, 128 * 1024);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        return sendJson(res, 413, {
          error: 'El cuerpo de la petición excede el límite permitido (128 KB).',
        });
      }
      throw err;
    }
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048 || /[\s\u0000-\u001f\u007f]/.test(rawUrl)) {
      return sendJson(res, 400, {
        error: 'Ingresa una URL válida (http o https).',
      });
    }

    let parsedExtractUrl: URL;
    try {
      parsedExtractUrl = new URL(
        /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`,
      );
    } catch {
      return sendJson(res, 400, {
        error: 'Ingresa una URL válida (http o https).',
      });
    }

    if (
      (parsedExtractUrl.protocol !== 'http:' &&
        parsedExtractUrl.protocol !== 'https:') ||
      !parsedExtractUrl.hostname
    ) {
      return sendJson(res, 400, {
        error: 'Ingresa una URL válida (http o https).',
      });
    }

    if (isBlockedPolicyDomain(parsedExtractUrl.href).blocked) {
      return sendJson(res, 403, {
        policyBlocked: true,
        error: 'Este dominio viola nuestras políticas de contenido',
      });
    }

    const authUser = await verifySupabaseBearerUser(req.headers);
    const clientIp = getClientIp(req.headers, req.socket?.remoteAddress);
    const isAdminAccount = Boolean(authUser && isAdminTestEmail(authUser.email));

    if (!isAdminAccount) {
      const ipBurst = consumeExtractIpBurstLimit(clientIp);
      if (!ipBurst.allowed) {
        res.setHeader('Retry-After', String(ipBurst.retryAfterSeconds));
        return sendJson(res, 429, {
          rateLimited: true,
          error:
            'Demasiadas extracciones en poco tiempo. Espera unos segundos antes de reintentar.',
        });
      }
    }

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

    if (authUser && !isAdminAccount) {
      const userRate = consumeExtractUserRateLimit(
        authUser.userId,
        extractPlanTier,
      );
      if (!userRate.allowed) {
        res.setHeader('Retry-After', String(userRate.retryAfterSeconds));
        return sendJson(res, 429, {
          rateLimited: true,
          error:
            'Has alcanzado el límite temporal de extracciones. Espera un momento antes de continuar.',
        });
      }
    }

    const tierExtractMaxImages = authUser
      ? getPlanLimitsForTier(extractPlanTier).maxExtractImagesPerUrl
      : GUEST_EXTRACT_MAX_IMAGES;

    const maxResults = !authUser
      ? GUEST_EXTRACT_MAX_IMAGES
      : isAdminAccount
        ? Math.min(requestedMax ?? ADMIN_EXTRACT_MAX_IMAGES, ADMIN_EXTRACT_MAX_IMAGES)
        : Math.min(requestedMax ?? tierExtractMaxImages, tierExtractMaxImages);

    const extractOwnerKey = authUser
      ? `user:${authUser.userId}`
      : `ip:${clientIp}`;

    const result = await extractImagesFromUrl(parsedExtractUrl.href, {
      maxResults,
      ownerKey: extractOwnerKey,
    });

    if (result.images.length === 0) {
      return sendJson(res, 422, {
        error:
          'No se encontraron imágenes válidas de al menos 200×200 píxeles en esa página.',
        sourceUrl: result.sourceUrl,
      });
    }

    return sendJson(res, 200, {
      ...result,
      extractLimit: maxResults,
      planTier: extractPlanTier,
    });
  } catch (err) {
    if (err instanceof ResourceBusyError) {
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
      return sendJson(res, err.status, {
        rateLimited: true,
        error: err.message,
      });
    }
    if (err instanceof PolicyBlockedDomainError) {
      return sendJson(res, 403, {
        policyBlocked: true,
        error: err.message,
      });
    }
    return sendJson(res, 400, {
      error: sanitizePublicErrorMessage(
        err,
        'Ocurrió un error al analizar la página.',
      ),
    });
  }
}
