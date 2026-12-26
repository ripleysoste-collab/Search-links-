import { buildTranscriptionProviderChain, readR2Config } from '../lib/audioCore.js';

export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Método no permitido.' }));
    return;
  }

  const providers = buildTranscriptionProviderChain(process.env);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(
    JSON.stringify({
      ok: true,
      service: 'botvex-audio-vercel',
      runtime: process.version,
      configured: {
        workerSecret: Boolean((process.env.BOTVEX_WORKER_SECRET || '').trim()),
        transcriptionProviders: providers.length,
        openRouter: Boolean((process.env.OPENROUTER_API_KEY || '').trim()),
        groq: Boolean((process.env.GROQ_API_KEY || '').trim()),
        r2Temp: Boolean(readR2Config(process.env)),
      },
    }),
  );
}
