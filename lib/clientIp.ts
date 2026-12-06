import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';
import net from 'node:net';

const CLOUDFLARE_IPV4_CIDRS: ReadonlyArray<readonly [string, number]> = [
  ['103.21.244.0', 22],
  ['103.22.200.0', 22],
  ['103.31.4.0', 22],
  ['104.16.0.0', 13],
  ['104.24.0.0', 14],
  ['108.162.192.0', 18],
  ['131.0.72.0', 22],
  ['141.101.64.0', 18],
  ['162.158.0.0', 15],
  ['172.64.0.0', 13],
  ['173.245.48.0', 20],
  ['188.114.96.0', 20],
  ['190.93.240.0', 20],
  ['197.234.240.0', 22],
  ['198.41.128.0', 17],
];

const CLOUDFLARE_IPV6_CIDRS: ReadonlyArray<readonly [string, number]> = [
  ['2400:cb00::', 32],
  ['2405:8100::', 32],
  ['2405:b500::', 32],
  ['2606:4700::', 32],
  ['2803:f800::', 32],
  ['2a06:98c0::', 29],
  ['2c0f:f248::', 32],
];

const cloudflareBlockList = new net.BlockList();
for (const [network, prefix] of CLOUDFLARE_IPV4_CIDRS) {
  cloudflareBlockList.addSubnet(network, prefix, 'ipv4');
}
for (const [network, prefix] of CLOUDFLARE_IPV6_CIDRS) {
  cloudflareBlockList.addSubnet(network, prefix, 'ipv6');
}

const privateOrInternalBlockList = new net.BlockList();
privateOrInternalBlockList.addSubnet('0.0.0.0', 8, 'ipv4');
privateOrInternalBlockList.addSubnet('10.0.0.0', 8, 'ipv4');
privateOrInternalBlockList.addSubnet('100.64.0.0', 10, 'ipv4');
privateOrInternalBlockList.addSubnet('127.0.0.0', 8, 'ipv4');
privateOrInternalBlockList.addSubnet('169.254.0.0', 16, 'ipv4');
privateOrInternalBlockList.addSubnet('172.16.0.0', 12, 'ipv4');
privateOrInternalBlockList.addSubnet('192.168.0.0', 16, 'ipv4');
privateOrInternalBlockList.addSubnet('::', 128, 'ipv6');
privateOrInternalBlockList.addSubnet('::1', 128, 'ipv6');
privateOrInternalBlockList.addSubnet('fc00::', 7, 'ipv6');
privateOrInternalBlockList.addSubnet('fe80::', 10, 'ipv6');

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

export function parseNormalizedIp(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let value = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!value) return null;

  // Handle bracketed IPv6 like "[2001:db8::1]:443"
  if (value.startsWith('[')) {
    const closingIdx = value.indexOf(']');
    if (closingIdx <= 1) return null;
    value = value.slice(1, closingIdx).trim();
  }

  // Strip IPv6 zone identifier if present (e.g. "fe80::1%eth0")
  const zoneIdx = value.indexOf('%');
  if (zoneIdx > 0) {
    value = value.slice(0, zoneIdx).trim();
  }

  // Strip IPv4 ":port" suffix if present (e.g. "203.0.113.9:54321")
  if (value.includes('.') && value.includes(':') && !value.includes('::')) {
    const lastColon = value.lastIndexOf(':');
    const hostPart = value.slice(0, lastColon);
    const portPart = value.slice(lastColon + 1);
    if (/^\d{1,5}$/.test(portPart) && net.isIPv4(hostPart)) {
      value = hostPart;
    }
  }

  // Unwrap IPv4-mapped IPv6 addresses (e.g. "::ffff:10.0.0.1")
  const mappedMatch = value.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (mappedMatch && net.isIPv4(mappedMatch[1])) {
    return mappedMatch[1];
  }

  const ipVersion = net.isIP(value);
  if (ipVersion === 4) {
    return value;
  }
  if (ipVersion === 6) {
    return value.toLowerCase();
  }

  return null;
}

export function isPrivateOrInternalIp(ip: string | null | undefined): boolean {
  const normalized = parseNormalizedIp(ip);
  if (!normalized) return false;
  const version = net.isIP(normalized);
  if (version === 4) {
    return privateOrInternalBlockList.check(normalized, 'ipv4');
  }
  if (version === 6) {
    return privateOrInternalBlockList.check(normalized, 'ipv6');
  }
  return false;
}

export function isCloudflareEdgeIp(ip: string | null | undefined): boolean {
  const normalized = parseNormalizedIp(ip);
  if (!normalized) return false;
  const version = net.isIP(normalized);
  if (version === 4) {
    return cloudflareBlockList.check(normalized, 'ipv4');
  }
  if (version === 6) {
    return cloudflareBlockList.check(normalized, 'ipv6');
  }
  return false;
}

function parseForwardedForChain(headers: IncomingHttpHeaders): string[] {
  const rawHeader = headers['x-forwarded-for'];
  const entries = Array.isArray(rawHeader)
    ? rawHeader
    : typeof rawHeader === 'string'
      ? [rawHeader]
      : [];

  const parsed: string[] = [];
  for (const entry of entries) {
    if (typeof entry !== 'string') continue;
    for (const part of entry.split(',')) {
      const ip = parseNormalizedIp(part);
      if (ip) {
        parsed.push(ip);
      }
    }
  }
  return parsed;
}

function isVerifiedCloudflareOriginHeader(
  headers: IncomingHttpHeaders,
): boolean {
  const expectedSecret = cleanEnvValue(process.env.CLOUDFLARE_ORIGIN_SECRET);
  if (!expectedSecret) return false;

  const provided =
    readSingleHeaderValue(headers, 'x-searchlink-origin-secret') ||
    readSingleHeaderValue(headers, 'x-origin-verify');
  if (!provided) return false;

  const expectedDigest = crypto
    .createHash('sha256')
    .update(expectedSecret, 'utf8')
    .digest();
  const providedDigest = crypto
    .createHash('sha256')
    .update(provided, 'utf8')
    .digest();

  return crypto.timingSafeEqual(expectedDigest, providedDigest);
}

/**
 * Resolves the client IP safely against header spoofing.
 * - Direct public non-Cloudflare TCP sockets ignore forwarded headers completely.
 * - Behind trusted platform reverse proxies (private/loopback/CGNAT LB or Cloudflare edge),
 *   inspects X-Forwarded-For from right to left so client-prepended entries cannot override the true peer.
 * - Trusts CF-Connecting-IP only when the immediate upstream peer is verified as Cloudflare's network
 *   or presents the configured CLOUDFLARE_ORIGIN_SECRET.
 */
export function getClientIp(
  headers: IncomingHttpHeaders,
  remoteAddress?: string,
): string {
  const socketIp = parseNormalizedIp(remoteAddress);
  const trustedProxySocket =
    !socketIp ||
    isPrivateOrInternalIp(socketIp) ||
    isCloudflareEdgeIp(socketIp);

  if (!trustedProxySocket && socketIp) {
    return socketIp;
  }

  const xffChain = parseForwardedForChain(headers);
  let rightmostPublicXffIp: string | null = null;
  for (let i = xffChain.length - 1; i >= 0; i -= 1) {
    const candidate = xffChain[i];
    if (!isPrivateOrInternalIp(candidate)) {
      rightmostPublicXffIp = candidate;
      break;
    }
  }

  const upstreamPeerIp =
    socketIp && !isPrivateOrInternalIp(socketIp)
      ? socketIp
      : rightmostPublicXffIp ||
        (xffChain.length > 0 ? xffChain[xffChain.length - 1] : null) ||
        socketIp;

  const verifiedCloudflare =
    isCloudflareEdgeIp(upstreamPeerIp) ||
    isVerifiedCloudflareOriginHeader(headers);

  if (verifiedCloudflare) {
    const cfConnectingIp = parseNormalizedIp(
      readSingleHeaderValue(headers, 'cf-connecting-ip'),
    );
    if (cfConnectingIp && !isPrivateOrInternalIp(cfConnectingIp)) {
      return cfConnectingIp;
    }
  }

  return upstreamPeerIp || socketIp || 'local';
}
