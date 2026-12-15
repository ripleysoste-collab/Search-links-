import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  getR2PublicBaseUrl,
  isValidMediaKey,
  openImageStreamFromR2,
} from '../lib/r2Storage.ts';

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

  const queryParam = req.query?.k;
  let key = Array.isArray(queryParam) ? queryParam[0] : queryParam;

  if (!key && req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      key = parsed.searchParams.get('k') ?? undefined;
    } catch {
      key = undefined;
    }
  }

  if (!key || !isValidMediaKey(key)) {
    res.statusCode = 400;
    res.end('Invalid media key');
    return;
  }

  const publicBaseUrl = getR2PublicBaseUrl();
  if (publicBaseUrl) {
    res.statusCode = 302;
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Location', `${publicBaseUrl}/${key}`);
    res.end();
    return;
  }

  try {
    const ifNoneMatch =
      typeof req.headers['if-none-match'] === 'string'
        ? req.headers['if-none-match']
        : undefined;
    const media = await openImageStreamFromR2(key, { ifNoneMatch });
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    if (media.etag) {
      res.setHeader('ETag', media.etag);
    }
    if (media.notModified) {
      res.statusCode = 304;
      res.end();
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', media.contentType);
    if (typeof media.contentLength === 'number') {
      res.setHeader('Content-Length', String(media.contentLength));
    }
    res.on('close', () => {
      if (!media.stream.destroyed) {
        media.stream.destroy();
      }
    });
    media.stream.on('error', () => {
      if (!res.headersSent) {
        res.statusCode = 404;
        res.end('Media not found');
      } else {
        res.end();
      }
    });
    media.stream.pipe(res);
  } catch {
    res.statusCode = 404;
    res.end('Media not found');
  }
}
