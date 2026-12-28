import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { injectRouteSeoMeta, resolveRouteSeoMeta } from './seoMeta.ts';
import {
  CANONICAL_SITE_ORIGIN,
  buildPrerenderedBodyHtml,
  getAllPrerenderCanonicalPaths,
} from './seoPrerender.ts';

const rootDir = process.cwd();
const indexHtmlTemplate = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');
const sitemapXml = fs.readFileSync(path.join(rootDir, 'public', 'sitemap.xml'), 'utf-8');

function extractSitemapPaths(): string[] {
  return [...sitemapXml.matchAll(/<loc>(https:\/\/[^<]+)<\/loc>/gi)].map((match) => {
    const parsed = new URL(match[1].trim());
    assert.equal(parsed.origin, CANONICAL_SITE_ORIGIN, `sitemap URL must use ${CANONICAL_SITE_ORIGIN}`);
    return parsed.pathname;
  });
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test('every sitemap route has unique canonical, title, description, H1, JSON-LD, and >= 60 prerendered words', () => {
  const sitemapPaths = extractSitemapPaths();
  assert.equal(sitemapPaths.length, 26, 'expected 26 canonical sitemap routes');

  const seenTitles = new Set<string>();
  const seenDescriptions = new Set<string>();
  const seenH1s = new Set<string>();
  const seenCanonicals = new Set<string>();

  for (const routePath of sitemapPaths) {
    const meta = resolveRouteSeoMeta(routePath);
    assert.equal(meta.robots, 'index, follow', `${routePath} must be index, follow`);
    assert.equal(meta.canonicalPath, routePath, `${routePath} must be self-referencing canonical`);

    const html = injectRouteSeoMeta(indexHtmlTemplate, routePath, CANONICAL_SITE_ORIGIN);
    const canonicalMatch = html.match(/<link rel="canonical" href="([^"]+)"\s*\/?>/i);
    assert.equal(canonicalMatch?.[1], `${CANONICAL_SITE_ORIGIN}${routePath}`);

    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    assert.ok(titleMatch?.[1], `${routePath} missing <title>`);
    assert.equal(seenTitles.has(titleMatch[1]), false, `duplicate title on ${routePath}: ${titleMatch[1]}`);
    seenTitles.add(titleMatch[1]);

    const descMatch = html.match(/<meta name="description" content="([^"]+)"\s*\/?>/i);
    assert.ok(descMatch?.[1], `${routePath} missing meta description`);
    assert.equal(
      seenDescriptions.has(descMatch[1]),
      false,
      `duplicate description on ${routePath}: ${descMatch[1]}`,
    );
    seenDescriptions.add(descMatch[1]);

    assert.equal(seenCanonicals.has(meta.canonicalPath), false, `duplicate canonical: ${meta.canonicalPath}`);
    seenCanonicals.add(meta.canonicalPath);

    const prerenderMatch = html.match(
      /<!--botvex-prerender-start-->([\s\S]*?)<!--botvex-prerender-end-->/,
    );
    assert.ok(prerenderMatch?.[1], `${routePath} missing prerendered semantic HTML`);

    const h1Match = prerenderMatch[1].match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    assert.ok(h1Match?.[1], `${routePath} missing prerendered <h1>`);
    const h1Text = stripHtmlTags(h1Match[1]);
    assert.equal(seenH1s.has(h1Text), false, `duplicate H1 on ${routePath}: ${h1Text}`);
    seenH1s.add(h1Text);

    const wordCount = stripHtmlTags(prerenderMatch[1]).split(' ').filter(Boolean).length;
    assert.ok(wordCount >= 60, `${routePath} prerendered word count too low: ${wordCount}`);

    assert.match(prerenderMatch[1], /<a\s+href="https:\/\/www\.botvexapi\.com\//i, `${routePath} needs internal links`);

    const jsonLdMatch = html.match(
      /<script id="botvex-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/i,
    );
    assert.ok(jsonLdMatch?.[1], `${routePath} missing JSON-LD`);
    const parsedJsonLd = JSON.parse(jsonLdMatch[1]) as { '@context'?: string; '@graph'?: unknown[] };
    assert.equal(parsedJsonLd['@context'], 'https://schema.org');
    assert.ok(Array.isArray(parsedJsonLd['@graph']) && parsedJsonLd['@graph'].length >= 3);
  }
});

test('all sitemap paths are covered by getAllPrerenderCanonicalPaths', () => {
  const sitemapSet = new Set(extractSitemapPaths());
  const prerenderSet = new Set(getAllPrerenderCanonicalPaths());
  for (const routePath of sitemapSet) {
    assert.equal(prerenderSet.has(routePath), true, `missing prerender content for ${routePath}`);
  }
});

test('legacy /planes/* aliases consolidate onto /documentacion-plan-* with noindex, follow', () => {
  const tiers = ['gratuito', 'plus', 'plus-max', 'pro', 'pro-max'];
  for (const tier of tiers) {
    const aliasPath = `/planes/${tier}`;
    const expectedCanonical = `/documentacion-plan-${tier}`;
    const meta = resolveRouteSeoMeta(aliasPath);
    assert.equal(meta.canonicalPath, expectedCanonical, `${aliasPath} must canonicalize to ${expectedCanonical}`);
    assert.equal(meta.robots, 'noindex, follow', `${aliasPath} must be noindex, follow`);

    const html = injectRouteSeoMeta(indexHtmlTemplate, aliasPath, CANONICAL_SITE_ORIGIN);
    assert.match(
      html,
      new RegExp(`<link rel="canonical" href="${CANONICAL_SITE_ORIGIN}${expectedCanonical}"\\s*/?>`, 'i'),
    );
    assert.match(html, /<meta name="robots" content="noindex, follow"\s*\/?>/i);
  }
});

test('injectRouteSeoMeta is idempotent and preserves google-site-verification', () => {
  const firstPass = injectRouteSeoMeta(
    indexHtmlTemplate,
    '/documentacion-pagos-y-clientes',
    CANONICAL_SITE_ORIGIN,
  );
  const secondPass = injectRouteSeoMeta(
    firstPass,
    '/documentacion-pagos-y-clientes',
    CANONICAL_SITE_ORIGIN,
  );
  assert.equal(secondPass, firstPass, 'repeated injection must be strictly idempotent');
  assert.equal(
    (secondPass.match(/<main\s+data-seo-prerender="true"/g) ?? []).length,
    1,
    'must contain exactly one prerendered <main> block',
  );
  assert.match(
    secondPass,
    /name="google-site-verification" content="oN5TRjZx7--P8IM4A24-Do5Mz-KQbZVYannLx7dD_e4"/,
  );
});

test('target Spanish and English SEO keywords appear on home and core docs', () => {
  const homeBody = buildPrerenderedBodyHtml('/', CANONICAL_SITE_ORIGIN);
  assert.match(homeBody, /API de imagen de WhatsApp/i);
  assert.match(homeBody, /API de catálogo/i);
  assert.match(homeBody, /WebP/i);
  assert.match(homeBody, /Cloud API/i);

  const manualBody = buildPrerenderedBodyHtml('/manual-de-implementacion', CANONICAL_SITE_ORIGIN);
  assert.match(manualBody, /WhatsApp/i);
  assert.match(manualBody, /n8n/i);
  assert.match(manualBody, /Make/i);

  const catalogBody = buildPrerenderedBodyHtml('/documentacion-extraccion-de-catalogo', CANONICAL_SITE_ORIGIN);
  assert.match(catalogBody, /API de catálogo/i);
  assert.match(catalogBody, /Shopify/i);
  assert.match(catalogBody, /WooCommerce/i);

  const cloudApiBody = buildPrerenderedBodyHtml('/documentacion-cloud-api', CANONICAL_SITE_ORIGIN);
  assert.match(cloudApiBody, /sl_cloud_/i);
  assert.match(cloudApiBody, /\/api\/v1\/audio\/transcribe/i);
  assert.match(cloudApiBody, /\/api\/v1\/text\/chat/i);
  assert.match(cloudApiBody, /\/api\/v1\/vision\/analyze/i);
  assert.match(cloudApiBody, /OpenAPI 3\.1\.0/i);

  const freePlanBody = buildPrerenderedBodyHtml('/documentacion-plan-gratuito', CANONICAL_SITE_ORIGIN);
  assert.doesNotMatch(freePlanBody, /requiere Plus\+/i);
  assert.match(freePlanBody, /5 MB en R2/i);
});

test('JS boot splash prevents raw prerender flash without removing crawler HTML', () => {
  const rendered = injectRouteSeoMeta(
    indexHtmlTemplate,
    '/documentacion-extraccion-de-catalogo',
    CANONICAL_SITE_ORIGIN,
  );
  assert.match(rendered, /document\.documentElement\.classList\.add\('botvex-js'\)/);
  assert.match(rendered, /html\.botvex-js \[data-seo-prerender="true"\]\s*\{\s*display:\s*none;\s*\}/);
  assert.match(rendered, /id="botvex-boot-splash"/);
  assert.match(rendered, /data-seo-prerender="true"/);
});
