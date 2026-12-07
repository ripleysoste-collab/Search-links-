import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import { Readable } from 'node:stream';
import { isBlockedPolicyDomain } from './blockedDomains.ts';

export class PolicyBlockedDomainError extends Error {
  constructor(message = 'Este dominio viola nuestras políticas de contenido') {
    super(message);
    this.name = 'PolicyBlockedDomainError';
  }
}

export interface PinnedAddressRecord {
  address: string;
  family: 4 | 6;
}

export interface SafePublicTarget {
  url: URL;
  addresses: PinnedAddressRecord[];
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
]);

const privateIpBlockList = new net.BlockList();
privateIpBlockList.addSubnet('0.0.0.0', 8, 'ipv4');
privateIpBlockList.addSubnet('10.0.0.0', 8, 'ipv4');
privateIpBlockList.addSubnet('100.64.0.0', 10, 'ipv4');
privateIpBlockList.addSubnet('127.0.0.0', 8, 'ipv4');
privateIpBlockList.addSubnet('169.254.0.0', 16, 'ipv4');
privateIpBlockList.addSubnet('172.16.0.0', 12, 'ipv4');
privateIpBlockList.addSubnet('192.0.0.0', 24, 'ipv4');
privateIpBlockList.addSubnet('192.168.0.0', 16, 'ipv4');
privateIpBlockList.addSubnet('198.18.0.0', 15, 'ipv4');
privateIpBlockList.addSubnet('224.0.0.0', 4, 'ipv4');
privateIpBlockList.addSubnet('240.0.0.0', 4, 'ipv4');
privateIpBlockList.addSubnet('::', 128, 'ipv6');
privateIpBlockList.addSubnet('::1', 128, 'ipv6');
privateIpBlockList.addSubnet('64:ff9b::', 96, 'ipv6');
privateIpBlockList.addSubnet('100::', 64, 'ipv6');
privateIpBlockList.addSubnet('2001::', 32, 'ipv6');
privateIpBlockList.addSubnet('fc00::', 7, 'ipv6');
privateIpBlockList.addSubnet('fe80::', 10, 'ipv6');
privateIpBlockList.addSubnet('ff00::', 8, 'ipv6');

function stripHostBracketsAndZone(rawHost: string): string {
  let clean = rawHost.trim().toLowerCase();
  if (clean.startsWith('[') && clean.endsWith(']')) {
    clean = clean.slice(1, -1);
  }
  const zoneIdx = clean.indexOf('%');
  if (zoneIdx >= 0) {
    clean = clean.slice(0, zoneIdx);
  }
  return clean;
}

export function normalizeTargetUrl(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Por favor ingresa una URL válida.');
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error('La URL no tiene un formato válido.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Solo se permiten direcciones web http:// o https://.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('No se permiten credenciales incrustadas en la URL.');
  }

  if (!parsed.hostname || parsed.hostname.length > 253) {
    throw new Error('El dominio de la URL no es válido.');
  }

  return parsed.href;
}

export function isPrivateIp(ip: string): boolean {
  const cleanIp = stripHostBracketsAndZone(ip);
  if (!cleanIp) return true;

  if (net.isIPv4(cleanIp)) {
    return privateIpBlockList.check(cleanIp, 'ipv4');
  }

  if (net.isIPv6(cleanIp)) {
    const mappedMatch = cleanIp.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
    if (mappedMatch && net.isIPv4(mappedMatch[1])) {
      return privateIpBlockList.check(mappedMatch[1], 'ipv4');
    }
    return privateIpBlockList.check(cleanIp, 'ipv6');
  }

  return true;
}

export async function resolveSafePublicTarget(
  rawUrl: string,
): Promise<SafePublicTarget> {
  const normalized = normalizeTargetUrl(rawUrl);
  const parsed = new URL(normalized);
  const hostname = stripHostBracketsAndZone(parsed.hostname);

  if (isBlockedPolicyDomain(hostname).blocked) {
    throw new PolicyBlockedDomainError(
      'Este dominio viola nuestras políticas de contenido',
    );
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    throw new Error('No se permite consultar direcciones locales o privadas.');
  }

  const ipFamily = net.isIP(hostname);
  if (ipFamily === 4 || ipFamily === 6) {
    if (isPrivateIp(hostname)) {
      throw new Error('No se permite consultar direcciones IP privadas.');
    }
    return {
      url: parsed,
      addresses: [{ address: hostname, family: ipFamily }],
    };
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error('No se pudo encontrar el dominio indicado.');
  }

  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error('El dominio apunta a una dirección restringida.');
  }

  const pinnedAddresses: PinnedAddressRecord[] = [];
  for (const record of records) {
    const cleanAddr = stripHostBracketsAndZone(record.address);
    const detectedFamily = net.isIP(cleanAddr);
    if (
      (detectedFamily === 4 || detectedFamily === 6) &&
      !isPrivateIp(cleanAddr)
    ) {
      pinnedAddresses.push({
        address: cleanAddr,
        family: detectedFamily,
      });
    }
  }

  if (pinnedAddresses.length === 0) {
    throw new Error('El dominio apunta a una dirección restringida.');
  }

  return {
    url: parsed,
    addresses: pinnedAddresses,
  };
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const { url } = await resolveSafePublicTarget(rawUrl);
  return url;
}

export function createPinnedLookup(
  pinnedAddresses: ReadonlyArray<PinnedAddressRecord>,
): net.LookupFunction {
  return (_hostname, options, callback) => {
    const opts = typeof options === 'number' ? { family: options } : options || {};
    const requestedFamily = opts.family === 4 || opts.family === 6 ? opts.family : 0;
    const filtered = requestedFamily
      ? pinnedAddresses.filter((entry) => entry.family === requestedFamily)
      : pinnedAddresses;
    const pool = filtered.length > 0 ? filtered : pinnedAddresses;

    if (pool.length === 0) {
      const err = new Error('No hay direcciones públicas fijadas para la conexión.') as NodeJS.ErrnoException;
      err.code = 'ENOTFOUND';
      if (opts.all) {
        (callback as (err: NodeJS.ErrnoException | null, addresses: []) => void)(err, []);
      } else {
        callback(err, '', 4);
      }
      return;
    }

    if (opts.all) {
      (
        callback as (
          err: NodeJS.ErrnoException | null,
          addresses: Array<{ address: string; family: number }>,
        ) => void
      )(
        null,
        pool.map((entry) => ({ address: entry.address, family: entry.family })),
      );
      return;
    }

    const chosen = pool[0];
    callback(null, chosen.address, chosen.family);
  };
}

function serializeRequestHeaders(
  rawHeaders: RequestInit['headers'],
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!rawHeaders) return out;
  const h = new Headers(rawHeaders);
  h.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

async function serializeRequestBody(
  body: RequestInit['body'],
): Promise<Buffer | undefined> {
  if (body === undefined || body === null) return undefined;
  if (typeof body === 'string') return Buffer.from(body, 'utf8');
  if (Buffer.isBuffer(body)) return body;
  if (body instanceof Uint8Array) return Buffer.from(body);
  if (body instanceof ArrayBuffer) return Buffer.from(body);
  if (body instanceof URLSearchParams) return Buffer.from(body.toString(), 'utf8');
  throw new Error('Cuerpo de petición no admitido en petición segura.');
}

function buildCombinedSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal | null,
): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!externalSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([externalSignal, timeoutSignal]);
  }
  return externalSignal;
}

function executePinnedHttpRequest(
  target: SafePublicTarget,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  return new Promise<Response>((resolve, reject) => {
    const method = (init.method || 'GET').toUpperCase();
    const isHttps = target.url.protocol === 'https:';
    const headers = serializeRequestHeaders(init.headers);
    const signal = buildCombinedSignal(timeoutMs, init.signal);

    if (signal.aborted) {
      reject(signal.reason || new DOMException('Aborted', 'AbortError'));
      return;
    }

    void serializeRequestBody(init.body)
      .then((bodyBuffer) => {
        if (bodyBuffer && !headers['content-length']) {
          headers['content-length'] = String(bodyBuffer.byteLength);
        }

        const port = target.url.port
          ? Number(target.url.port)
          : isHttps
            ? 443
            : 80;
        const pinnedLookup = createPinnedLookup(target.addresses);
        const hostnameForTls = stripHostBracketsAndZone(target.url.hostname);

        const requestOptions: https.RequestOptions = {
          protocol: target.url.protocol,
          hostname: hostnameForTls,
          port,
          path: `${target.url.pathname}${target.url.search}`,
          method,
          headers,
          lookup: pinnedLookup as unknown as http.RequestOptions['lookup'],
          ...(isHttps && !net.isIP(hostnameForTls)
            ? { servername: hostnameForTls }
            : {}),
        };

        let settled = false;
        let activeRes: http.IncomingMessage | null = null;
        const cleanup = () => {
          signal.removeEventListener('abort', onAbort);
        };
        const fail = (err: unknown) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(err);
        };

        const req = isHttps
          ? https.request(requestOptions)
          : http.request(requestOptions);

        const onAbort = () => {
          const reason = signal.reason || new DOMException('Aborted', 'AbortError');
          const abortErr = reason instanceof Error ? reason : new Error('Aborted');
          req.destroy(abortErr);
          if (activeRes && !activeRes.destroyed) {
            activeRes.destroy(abortErr);
          }
          fail(reason);
        };
        signal.addEventListener('abort', onAbort, { once: true });

        req.on('socket', (socket) => {
          const checkPeer = () => {
            const peerIp = socket.remoteAddress;
            if (!peerIp || isPrivateIp(peerIp)) {
              socket.destroy(
                new Error('Conexión bloqueada hacia dirección restringida.'),
              );
            }
          };
          if (socket.remoteAddress) {
            checkPeer();
          } else {
            socket.once('connect', checkPeer);
          }
        });

        req.on('error', (err) => {
          fail(err);
        });

        req.on('response', (res) => {
          if (settled) {
            res.resume();
            return;
          }
          settled = true;
          activeRes = res;
          res.once('close', cleanup);

          const status = res.statusCode || 200;
          const statusText = res.statusMessage || '';
          const resHeaders = new Headers();
          for (const [headerName, headerValue] of Object.entries(res.headers)) {
            if (Array.isArray(headerValue)) {
              for (const item of headerValue) {
                resHeaders.append(headerName, item);
              }
            } else if (typeof headerValue === 'string') {
              resHeaders.set(headerName, headerValue);
            }
          }

          const nullBodyStatus =
            status === 101 ||
            status === 204 ||
            status === 205 ||
            status === 304 ||
            method === 'HEAD';

          if (nullBodyStatus) {
            res.resume();
            resolve(
              new Response(null, {
                status,
                statusText,
                headers: resHeaders,
              }),
            );
            return;
          }

          const webStream = Readable.toWeb(res) as ReadableStream<Uint8Array>;
          resolve(
            new Response(webStream, {
              status,
              statusText,
              headers: resHeaders,
            }),
          );
        });

        if (bodyBuffer && bodyBuffer.byteLength > 0) {
          req.write(bodyBuffer);
        }
        req.end();
      })
      .catch((err) => {
        reject(err);
      });
  });
}

function stripSensitiveRedirectHeaders(
  headers: RequestInit['headers'],
  prevOrigin: string,
  nextOrigin: string,
): Record<string, string> {
  const out = serializeRequestHeaders(headers);
  if (prevOrigin !== nextOrigin) {
    delete out.host;
    delete out.authorization;
    delete out.cookie;
    delete out['x-searchlink-secret'];
    delete out['x-searchlink-signature'];
  }
  return out;
}

export async function safeFetch(
  rawUrl: string,
  init: RequestInit & { timeoutMs?: number; maxRedirects?: number } = {},
): Promise<{ response: Response; finalUrl: string }> {
  const { timeoutMs = 9000, maxRedirects = 5, ...fetchInit } = init;
  let currentUrl = rawUrl;
  let currentInit: RequestInit = { ...fetchInit };

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const safeTarget = await resolveSafePublicTarget(currentUrl);
    const response = await executePinnedHttpRequest(
      safeTarget,
      currentInit,
      timeoutMs,
    );

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: safeTarget.url.href };
      }
      await response.body?.cancel().catch(() => {});
      const nextUrl = new URL(location, safeTarget.url.href);
      const nextHeaders = stripSensitiveRedirectHeaders(
        currentInit.headers,
        safeTarget.url.origin,
        nextUrl.origin,
      );
      const currentMethod = (currentInit.method || 'GET').toUpperCase();
      const shouldDowngradeToGet =
        response.status === 303 ||
        ((response.status === 301 || response.status === 302) &&
          currentMethod === 'POST');
      if (shouldDowngradeToGet) {
        delete nextHeaders['content-length'];
        delete nextHeaders['content-type'];
        currentInit = {
          ...currentInit,
          method: currentMethod === 'HEAD' ? 'HEAD' : 'GET',
          body: undefined,
          headers: nextHeaders,
        };
      } else {
        currentInit = {
          ...currentInit,
          headers: nextHeaders,
        };
      }
      currentUrl = nextUrl.href;
      continue;
    }

    return { response, finalUrl: safeTarget.url.href };
  }

  throw new Error('La página realizó demasiadas redirecciones.');
}
