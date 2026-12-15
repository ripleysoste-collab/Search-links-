import type { IncomingMessage, ServerResponse } from 'node:http';
import { getClientIp } from '../lib/clientIp.ts';
import { fetchProxiedImage } from '../lib/imageProxy.ts';
import {
  isOriginAllowed,
  normalizeExactOrigin,
  parseAllowedOrigins,
} from '../lib/originSecurity.ts';
import { ResourceBusyError } from '../lib/resourceLimiter.ts';
import { consumeImageProxyRateLimit } from '../lib/routeRateLimiter.ts';

interface VercelLikeRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
}

export default async function handler(req: VercelLikeRequest, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end('Method Not Allowed');
    return;
  }

  const allowedOrigins = parseAllowedOrigins();
  const rawOrigin =
    typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (rawOrigin) {
    const normalizedOrigin = normalizeExactOrigin(rawOrigin);
    if (!normalizedOrigin || !isOriginAllowed(normalizedOrigin, allowedOrigins)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
  }

  const secFetchSite =
    typeof req.headers['sec-fetch-site'] === 'string'
      ? req.headers['sec-fetch-site'].trim().toLowerCase()
      : '';
  const rawRefererHeader =
    typeof req.headers.referer === 'string' ? req.headers.referer.trim() : '';
  if (secFetchSite === 'cross-site' && rawRefererHeader) {
    const refererOrigin = normalizeExactOrigin(rawRefererHeader);
    if (!refererOrigin || !isOriginAllowed(refererOrigin, allowedOrigins)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
  }

  const clientIp = getClientIp(req.headers, req.socket?.remoteAddress);
  const rate = consumeImageProxyRateLimit(clientIp);
  if (!rate.allowed) {
    res.statusCode = 429;
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    res.end('Too many image requests');
    return;
  }

  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const rawImageUrl =
    (typeof req.query?.url === 'string' ? req.query.url : requestUrl.searchParams.get('url')) ||
    '';
  const rawReferer =
    (typeof req.query?.ref === 'string' ? req.query.ref : requestUrl.searchParams.get('ref')) ||
    undefined;

  if (!rawImageUrl || rawImageUrl.length > 2048) {
    res.statusCode = 400;
    res.end('Invalid url parameter');
    return;
  }

  try {
    const { contentType, buffer } = await fetchProxiedImage(
      rawImageUrl,
      rawReferer,
      `ip:${clientIp}`,
    );
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.end(buffer);
  } catch (err) {
    if (err instanceof ResourceBusyError) {
      res.statusCode = err.status;
      res.setHeader('Retry-After', String(err.retryAfterSeconds));
      res.end(err.message);
      return;
    }
    res.statusCode = 502;
    res.end('Image fetch failed');
  }
}
