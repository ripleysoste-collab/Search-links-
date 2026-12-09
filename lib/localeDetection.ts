import type { IncomingHttpHeaders } from 'node:http';
import { getClientIp, isPrivateOrInternalIp } from './clientIp.ts';

export type SupportedLocale = 'es' | 'en' | 'pt';
export type LocaleSource = 'geo' | 'header' | 'default' | 'manual';

export interface DetectedLocaleResult {
  locale: SupportedLocale;
  countryCode: string | null;
  source: 'geo' | 'header' | 'default';
}

const PORTUGUESE_COUNTRIES = new Set([
  'BR',
  'PT',
  'AO',
  'MZ',
  'CV',
  'GW',
  'ST',
  'TL',
]);

const SPANISH_COUNTRIES = new Set([
  'ES',
  'MX',
  'CO',
  'AR',
  'CL',
  'PE',
  'VE',
  'EC',
  'GT',
  'CU',
  'BO',
  'DO',
  'HN',
  'PY',
  'SV',
  'NI',
  'CR',
  'PA',
  'UY',
  'PR',
  'GQ',
]);

function readHeaderString(
  headers: IncomingHttpHeaders,
  name: string,
): string | null {
  const raw = headers[name.toLowerCase()];
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed || null;
  }
  if (Array.isArray(raw) && raw.length > 0) {
    const trimmed = String(raw[0] || '').trim();
    return trimmed || null;
  }
  return null;
}

function normalizeCountryCode(raw: string | null): string | null {
  if (!raw) return null;
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  if (code === 'XX' || code === 'T1' || code === 'ZZ') return null;
  return code;
}

export function mapCountryToLocale(countryCode: string): SupportedLocale {
  const upper = countryCode.toUpperCase();
  if (PORTUGUESE_COUNTRIES.has(upper)) return 'pt';
  if (SPANISH_COUNTRIES.has(upper)) return 'es';
  return 'en';
}

export function parseAcceptLanguageLocale(
  headerValue: string | null,
): SupportedLocale | null {
  if (!headerValue) return null;

  const candidates = headerValue
    .split(',')
    .map((part) => {
      const [langRaw, ...params] = part.trim().split(';');
      const base = (langRaw || '').trim().toLowerCase().split('-')[0];
      let q = 1;
      for (const param of params) {
        const match = param.trim().match(/^q=([0-9.]+)$/i);
        if (match) {
          const parsed = Number(match[1]);
          if (Number.isFinite(parsed)) q = parsed;
        }
      }
      return { base, q };
    })
    .filter((entry) => entry.base.length > 0 && entry.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const item of candidates) {
    if (item.base === 'pt') return 'pt';
    if (item.base === 'es') return 'es';
    if (item.base === 'en') return 'en';
  }

  return null;
}

export interface AiResponseLocaleResult {
  locale: SupportedLocale;
  countryCode: string | null;
  replyLanguageName: string | null;
  source: 'geo' | 'header' | 'default';
}

const IP_COUNTRY_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_IP_COUNTRY_CACHE_ENTRIES = 2000;
const ipCountryCache = new Map<
  string,
  { countryCode: string | null; expiresAt: number }
>();

const COUNTRY_LANGUAGE_NAME_OVERRIDES: Record<string, string> = {
  FR: 'French',
  MC: 'French',
  DE: 'German',
  AT: 'German',
  IT: 'Italian',
  SM: 'Italian',
  JP: 'Japanese',
  KR: 'Korean',
  CN: 'Chinese',
  TW: 'Chinese',
  NL: 'Dutch',
  RU: 'Russian',
  PL: 'Polish',
  TR: 'Turkish',
  SA: 'Arabic',
  AE: 'Arabic',
  EG: 'Arabic',
  MA: 'Arabic',
  SE: 'Swedish',
  NO: 'Norwegian',
  DK: 'Danish',
  FI: 'Finnish',
  GR: 'Greek',
  RO: 'Romanian',
  UA: 'Ukrainian',
  ID: 'Indonesian',
  TH: 'Thai',
  VN: 'Vietnamese',
};

export function mapCountryToLanguageName(
  countryCode: string | null | undefined,
): string | null {
  if (!countryCode) return null;
  const upper = countryCode.trim().toUpperCase();
  if (SPANISH_COUNTRIES.has(upper)) return 'Spanish';
  if (PORTUGUESE_COUNTRIES.has(upper)) return 'Portuguese';
  if (COUNTRY_LANGUAGE_NAME_OVERRIDES[upper]) {
    return COUNTRY_LANGUAGE_NAME_OVERRIDES[upper];
  }
  return 'English';
}

async function lookupCountryByIp(ip: string): Promise<string | null> {
  if (!ip || isPrivateOrInternalIp(ip)) return null;

  const now = Date.now();
  const cached = ipCountryCache.get(ip);
  if (cached && cached.expiresAt > now) {
    return cached.countryCode;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 700);
  let resolved: string | null = null;
  try {
    const response = await fetch(
      `https://ipapi.co/${encodeURIComponent(ip)}/country/`,
      {
        signal: controller.signal,
        headers: { Accept: 'text/plain' },
      },
    );
    if (response.ok) {
      const text = await response.text();
      resolved = normalizeCountryCode(text);
    }
  } catch {
    resolved = null;
  } finally {
    clearTimeout(timer);
  }

  if (ipCountryCache.size >= MAX_IP_COUNTRY_CACHE_ENTRIES) {
    const oldest = ipCountryCache.keys().next().value;
    if (oldest) ipCountryCache.delete(oldest);
  }
  ipCountryCache.set(ip, {
    countryCode: resolved,
    expiresAt: now + IP_COUNTRY_CACHE_TTL_MS,
  });

  return resolved;
}

export async function detectAiResponseLocaleFromRequest(
  headers: IncomingHttpHeaders,
  remoteAddress?: string,
): Promise<AiResponseLocaleResult> {
  const headerCountry =
    normalizeCountryCode(readHeaderString(headers, 'cf-ipcountry')) ||
    normalizeCountryCode(readHeaderString(headers, 'x-vercel-ip-country')) ||
    normalizeCountryCode(readHeaderString(headers, 'x-country-code'));

  if (headerCountry) {
    return {
      locale: mapCountryToLocale(headerCountry),
      countryCode: headerCountry,
      replyLanguageName: mapCountryToLanguageName(headerCountry),
      source: 'geo',
    };
  }

  const clientIp = getClientIp(headers, remoteAddress);
  if (clientIp && !isPrivateOrInternalIp(clientIp)) {
    const ipCountry = await lookupCountryByIp(clientIp);
    if (ipCountry) {
      return {
        locale: mapCountryToLocale(ipCountry),
        countryCode: ipCountry,
        replyLanguageName: mapCountryToLanguageName(ipCountry),
        source: 'geo',
      };
    }
  }

  const headerLocale = parseAcceptLanguageLocale(
    readHeaderString(headers, 'accept-language'),
  );
  if (headerLocale) {
    return {
      locale: headerLocale,
      countryCode: null,
      replyLanguageName:
        headerLocale === 'es'
          ? 'Spanish'
          : headerLocale === 'pt'
            ? 'Portuguese'
            : 'English',
      source: 'header',
    };
  }

  return {
    locale: 'en',
    countryCode: null,
    replyLanguageName: 'English',
    source: 'default',
  };
}

export async function detectLocaleFromRequest(
  _headers: IncomingHttpHeaders,
  _remoteAddress?: string,
): Promise<DetectedLocaleResult> {
  return {
    locale: 'en',
    countryCode: null,
    source: 'default',
  };
}
