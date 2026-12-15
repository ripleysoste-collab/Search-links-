import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  isOriginAllowed,
  normalizeExactOrigin,
  parseAllowedOrigins,
} from './originSecurity.ts';

export interface VercelLikeRequest extends IncomingMessage {
  body?: unknown;
}

export function applyBillingCorsHeaders(
  req: VercelLikeRequest,
  res: ServerResponse,
): boolean {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  const rawOrigin =
    typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (rawOrigin) {
    res.setHeader('Vary', 'Origin');
    const allowedOrigins = parseAllowedOrigins();
    const normalizedOrigin = normalizeExactOrigin(rawOrigin);
    if (normalizedOrigin && isOriginAllowed(normalizedOrigin, allowedOrigins)) {
      res.setHeader('Access-Control-Allow-Origin', normalizedOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Authorization, Content-Type',
      );
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    } else if (req.method === 'OPTIONS') {
      sendJsonResponse(res, 403, { error: 'Origen no permitido.' });
      return true;
    }
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  return false;
}

export function sendJsonResponse(
  res: ServerResponse,
  statusCode: number,
  payload: unknown,
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export class PayloadTooLargeError extends Error {
  constructor(message = 'El cuerpo de la petición excede el límite permitido.') {
    super(message);
    this.name = 'PayloadTooLargeError';
  }
}

export async function readRawRequestBuffer(
  req: VercelLikeRequest,
  maxBytes = 256 * 1024,
): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.byteLength > maxBytes) {
      throw new PayloadTooLargeError();
    }
    return req.body;
  }
  if (typeof req.body === 'string') {
    const buf = Buffer.from(req.body, 'utf8');
    if (buf.byteLength > maxBytes) {
      throw new PayloadTooLargeError();
    }
    return buf;
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
    totalBytes += buf.byteLength;
    if (totalBytes > maxBytes) {
      throw new PayloadTooLargeError();
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

export async function readBoundedJsonRequestBody(
  req: VercelLikeRequest,
  maxBytes = 256 * 1024,
): Promise<Record<string, unknown>> {
  if (
    req.body &&
    typeof req.body === 'object' &&
    !Buffer.isBuffer(req.body) &&
    !Array.isArray(req.body)
  ) {
    const serialized = JSON.stringify(req.body);
    if (Buffer.byteLength(serialized, 'utf8') > maxBytes) {
      throw new PayloadTooLargeError();
    }
    return req.body as Record<string, unknown>;
  }

  const rawBuf = await readRawRequestBuffer(req, maxBytes);
  const raw = rawBuf.toString('utf8').trim();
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

export async function readJsonRequestBody(
  req: VercelLikeRequest,
): Promise<Record<string, unknown>> {
  return readBoundedJsonRequestBody(req, 256 * 1024);
}
