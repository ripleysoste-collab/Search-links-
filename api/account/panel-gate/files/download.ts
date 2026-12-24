import fs from 'node:fs';
import type { ServerResponse } from 'node:http';
import { resolvePanelFileBranchDownload } from '../../../../lib/panelGate.ts';
import type { VercelLikeRequest } from '../../../../lib/vercelHttp.ts';

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.end(JSON.stringify(payload));
}

export default async function handler(
  req: VercelLikeRequest,
  res: ServerResponse,
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, {
      ok: false,
      error: 'Método no permitido. Usa GET.',
    });
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const fileId = parsedUrl.searchParams.get('id') || '';
  const result = await resolvePanelFileBranchDownload({
    headers: req.headers,
    fileId,
  });

  if (!result.ok) {
    return sendJson(res, result.status, result);
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', result.entry.contentType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${result.entry.filename}"`,
  );
  res.setHeader('Content-Length', String(result.sizeBytes));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  const stream = fs.createReadStream(result.resolvedPath);
  stream.on('error', () => {
    if (!res.headersSent) {
      sendJson(res, 500, { ok: false, error: 'Error al leer el archivo.' });
    } else {
      res.end();
    }
  });
  stream.pipe(res);
}
