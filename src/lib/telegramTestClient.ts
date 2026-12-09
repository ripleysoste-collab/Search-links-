import { resolveApiUrl } from './apiConfig';
import type { SupportedLocale } from './i18n';
import type { CatalogImageItem } from '../data/catalogSamples';
import type { MappedImageMetadata } from './imageCompression';
import type { CompressedImageMeta } from '../components/MobileCatalogCarousel';
import { isRawCoreApiKey } from './searchLinkCore';
import { getSupabaseAccessToken } from './supabaseClient';

export interface TelegramFallbackProductInput {
  id?: string;
  nombre: string;
  categoria: string;
  subcategoria?: string;
  descripcion: string;
  imagen_url?: string;
  url?: string;
}

export interface TelegramTestLinkRequest {
  serviceId?: string;
  serviceSlug?: string;
  apiKey?: string;
  serviceName?: string;
  organizationName?: string;
  locale: SupportedLocale;
  fallbackProducts?: TelegramFallbackProductInput[];
}

export type TelegramTestLinkResponse =
  | {
      ok: true;
      url: string;
      botUsername: string;
      expiresAt?: string;
    }
  | {
      ok: false;
      authRequired?: boolean;
      notConfigured?: boolean;
      error?: string;
    };

function isSafeTelegramDeepLink(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.toLowerCase() === 't.me' &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

export function openTelegramDeepLink(rawUrl: string): boolean {
  if (typeof document === 'undefined' || !isSafeTelegramDeepLink(rawUrl)) {
    return false;
  }
  try {
    const anchor = document.createElement('a');
    anchor.href = rawUrl.trim();
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return true;
  } catch {
    return false;
  }
}

export function buildTelegramFallbackProductsFromPipeline(
  images: CatalogImageItem[],
  mappedResults: Record<string, MappedImageMetadata>,
  compressionResults: Record<string, CompressedImageMeta>,
): TelegramFallbackProductInput[] {
  return images.slice(0, 100).map((item) => {
    const mapped = mappedResults[item.id];
    const compressed = compressionResults[item.id];
    const rawCandidate =
      compressed?.url ||
      mapped?.url ||
      (!item.url.startsWith('blob:') ? item.url : '') ||
      (!item.cleanUrl.startsWith('blob:') ? item.cleanUrl : '') ||
      item.sourcePageUrl ||
      '';
    const safeUrl =
      rawCandidate && !rawCandidate.startsWith('blob:') ? rawCandidate : '';
    const categoria = mapped?.categoria || 'General';
    return {
      id: item.id,
      nombre: mapped?.nombre || item.alt || 'Producto',
      categoria,
      subcategoria: mapped?.subcategoria || categoria,
      descripcion: mapped?.descripcion || '',
      imagen_url: safeUrl || undefined,
      url: safeUrl || undefined,
    };
  });
}

export async function requestTelegramTestLink(
  input: TelegramTestLinkRequest,
): Promise<TelegramTestLinkResponse> {
  const accessToken = await getSupabaseAccessToken();
  if (!accessToken) {
    return {
      ok: false,
      authRequired: true,
    };
  }

  const safeApiKey = isRawCoreApiKey(input.apiKey)
    ? input.apiKey!.trim()
    : undefined;

  try {
    const response = await fetch(resolveApiUrl('/api/telegram/link'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        serviceId: input.serviceId,
        serviceSlug: input.serviceSlug,
        apiKey: safeApiKey,
        serviceName: input.serviceName,
        organizationName: input.organizationName,
        locale: input.locale,
        fallbackProducts: input.fallbackProducts?.slice(0, 100),
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      url?: string;
      botUsername?: string;
      expiresAt?: string;
      authRequired?: boolean;
      notConfigured?: boolean;
      error?: string;
    };

    if (!response.ok || !data.ok) {
      return {
        ok: false,
        authRequired: response.status === 401 || Boolean(data.authRequired),
        notConfigured: Boolean(data.notConfigured),
        error: typeof data.error === 'string' ? data.error : undefined,
      };
    }

    if (!isSafeTelegramDeepLink(data.url) || typeof data.botUsername !== 'string') {
      return {
        ok: false,
        error: 'Enlace de Telegram inválido recibido del servidor.',
      };
    }

    return {
      ok: true,
      url: data.url.trim(),
      botUsername: data.botUsername.trim().replace(/^@+/, ''),
      expiresAt: data.expiresAt,
    };
  } catch {
    return {
      ok: false,
    };
  }
}
