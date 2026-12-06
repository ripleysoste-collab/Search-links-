import type { IncomingHttpHeaders } from 'node:http';

const STRICT_HOST_HEADER_REGEX = /^[a-z0-9.-]+(?::\d{1,5})?$/i;

function cleanEnvValue(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim();
}

function readSingleHeaderValue(
  headers: IncomingHttpHeaders,
  name: string,
): string {
  const raw = headers[name.toLowerCase()];
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && item.trim()) {
        return item.trim();
      }
    }
  }
  return '';
}

function isProductionEnv(): boolean {
  return cleanEnvValue(process.env.NODE_ENV).toLowerCase() === 'production';
}

function isLoopbackHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1';
}

export function normalizeExactOrigin(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let candidate = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!candidate) return null;

  candidate = candidate.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(candidate)) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function normalizeAllowlistPattern(raw: string): string | null {
  let candidate = raw.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  if (!candidate || candidate === '*') {
    return null;
  }

  // Support optional scheme prefix on wildcard subdomain rules like https://*.example.com
  const schemeWildcardMatch = candidate.match(/^https?:\/\/(\*\.[a-z0-9.-]+)$/i);
  if (schemeWildcardMatch) {
    candidate = schemeWildcardMatch[1];
  }

  if (candidate.startsWith('*.')) {
    const domainSuffix = candidate.slice(2).toLowerCase();
    const labels = domainSuffix.split('.').filter(Boolean);
    // Require at least two labels (e.g. *.example.com) so *.com / *.dev is rejected
    if (
      labels.length < 2 ||
      !/^[a-z0-9.-]+$/.test(domainSuffix) ||
      domainSuffix.startsWith('.') ||
      domainSuffix.endsWith('.')
    ) {
      return null;
    }
    return `*.${domainSuffix}`;
  }

  const normalizedUrl = /^https?:\/\//i.test(candidate)
    ? candidate
    : `https://${candidate}`;
  return normalizeExactOrigin(normalizedUrl);
}

export function parseAllowedOrigins(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const combined = [
    env.ALLOWED_ORIGINS,
    env.APP_URL,
    env.RENDER_EXTERNAL_URL,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(',');

  const seen = new Set<string>();
  const out: string[] = [];

  for (const part of combined.split(',')) {
    const normalized = normalizeAllowlistPattern(part);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      out.push(normalized);
    }
  }

  return out;
}

export function isOriginAllowed(
  rawOrigin: string,
  allowList: string[] = parseAllowedOrigins(),
): boolean {
  const normalizedOrigin = normalizeExactOrigin(rawOrigin);
  if (!normalizedOrigin) return false;

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(normalizedOrigin);
  } catch {
    return false;
  }

  if (!isProductionEnv() && isLoopbackHostname(parsedOrigin.hostname)) {
    return true;
  }

  if (allowList.length === 0) {
    return false;
  }

  const hostname = parsedOrigin.hostname.toLowerCase();

  return allowList.some((pattern) => {
    if (pattern.startsWith('*.')) {
      const baseDomain = pattern.slice(2);
      return (
        hostname.endsWith(`.${baseDomain}`) &&
        hostname.length > baseDomain.length + 1 &&
        (parsedOrigin.protocol === 'https:' || !isProductionEnv())
      );
    }
    return normalizedOrigin === pattern;
  });
}

function getFallbackCanonicalOrigin(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const candidates = [env.RENDER_EXTERNAL_URL, env.APP_URL];
  for (const raw of candidates) {
    const normalized = normalizeExactOrigin(raw);
    if (normalized) return normalized;
  }
  return undefined;
}

/**
 * Resolves a trusted origin for the current HTTP request without trusting arbitrary
 * Host or X-Forwarded-Host headers. Host candidates are accepted ONLY if they match
 * the configured origin allowlist (or localhost/127.0.0.1 in non-production).
 */
export function getTrustedRequestOrigin(
  headers: IncomingHttpHeaders,
  allowList: string[] = parseAllowedOrigins(),
): string | undefined {
  const protoRaw = readSingleHeaderValue(headers, 'x-forwarded-proto')
    .split(',')[0]
    .trim()
    .toLowerCase();

  const hostCandidates = [
    readSingleHeaderValue(headers, 'x-forwarded-host').split(',')[0].trim(),
    readSingleHeaderValue(headers, 'host').split(',')[0].trim(),
  ].filter(Boolean);

  for (const hostValue of hostCandidates) {
    if (!STRICT_HOST_HEADER_REGEX.test(hostValue) || hostValue.includes('..')) {
      continue;
    }
    const hostnameOnly = hostValue.split(':')[0].toLowerCase();
    const isLocal = isLoopbackHostname(hostnameOnly);
    const proto =
      protoRaw === 'http' || protoRaw === 'https'
        ? protoRaw
        : isLocal
          ? 'http'
          : 'https';

    const candidateOrigin = normalizeExactOrigin(`${proto}://${hostValue}`);
    if (candidateOrigin && isOriginAllowed(candidateOrigin, allowList)) {
      return candidateOrigin;
    }
  }

  return getFallbackCanonicalOrigin();
}

/**
 * Resolves the browser origin eligible to be added to R2 bucket CORS rules.
 * Accepts only an explicitly allowlisted request Origin (never poisoned Host/X-Forwarded-Host)
 * or falls back to the configured canonical server origin.
 */
export function resolveVerifiedR2CorsOrigin(
  headers: IncomingHttpHeaders,
  allowList: string[] = parseAllowedOrigins(),
): string | undefined {
  const rawOrigin = readSingleHeaderValue(headers, 'origin');
  if (rawOrigin) {
    const normalized = normalizeExactOrigin(rawOrigin);
    if (normalized && isOriginAllowed(normalized, allowList)) {
      return normalized;
    }
    return undefined;
  }

  return getFallbackCanonicalOrigin();
}

export function getCorsSecurityConfigStatus(
  env: NodeJS.ProcessEnv = process.env,
): {
  hasExplicitOrigins: boolean;
  allowedOriginCount: number;
} {
  const allowList = parseAllowedOrigins(env);
  return {
    hasExplicitOrigins: allowList.length > 0,
    allowedOriginCount: allowList.length,
  };
}
