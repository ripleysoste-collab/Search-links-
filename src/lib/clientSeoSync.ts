import { buildRouteJsonLd, resolveRouteSeoMeta } from '../../lib/seoMeta';

function upsertMetaByAttr(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string,
): void {
  const head = document.head;
  if (!head) return;
  let el = head.querySelector(
    `meta[${attrName}="${attrValue}"]`,
  ) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  const head = document.head;
  if (!head) return;
  let link = head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLdScript(jsonLd: Record<string, unknown> | null): void {
  const head = document.head;
  if (!head) return;
  const existing = head.querySelector(
    'script#botvex-jsonld',
  ) as HTMLScriptElement | null;

  if (!jsonLd) {
    if (existing) {
      existing.remove();
    }
    return;
  }

  const scriptEl = existing ?? document.createElement('script');
  scriptEl.id = 'botvex-jsonld';
  scriptEl.type = 'application/ld+json';
  scriptEl.textContent = JSON.stringify(jsonLd);
  if (!existing) {
    head.appendChild(scriptEl);
  }
}

export function syncClientRouteSeo(
  pathname: string,
  options?: { preserveTitle?: boolean },
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  const origin = window.location.origin;
  const meta = resolveRouteSeoMeta(pathname);
  const fullUrl = `${origin}${meta.canonicalPath}`;
  const fullImageUrl = `${origin}${meta.ogImagePath}`;

  if (!options?.preserveTitle) {
    document.title = meta.title;
  }

  upsertMetaByAttr('name', 'description', meta.description);
  upsertMetaByAttr('name', 'robots', meta.robots);
  upsertCanonicalLink(fullUrl);

  upsertMetaByAttr('property', 'og:site_name', 'BotVex API');
  upsertMetaByAttr('property', 'og:title', meta.title);
  upsertMetaByAttr('property', 'og:description', meta.description);
  upsertMetaByAttr('property', 'og:url', fullUrl);
  upsertMetaByAttr('property', 'og:image', fullImageUrl);
  upsertMetaByAttr('property', 'og:image:alt', meta.ogImageAlt);

  upsertMetaByAttr('name', 'twitter:card', 'summary_large_image');
  upsertMetaByAttr('name', 'twitter:title', meta.title);
  upsertMetaByAttr('name', 'twitter:description', meta.description);
  upsertMetaByAttr('name', 'twitter:image', fullImageUrl);
  upsertMetaByAttr('name', 'twitter:image:alt', meta.ogImageAlt);

  upsertJsonLdScript(buildRouteJsonLd(pathname, origin));
}
