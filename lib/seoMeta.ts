export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  ogImagePath: string;
  ogImageAlt: string;
  robots: 'index, follow' | 'noindex, nofollow';
}

const OG_IMAGES = {
  home: {
    path: '/og/home.jpg',
    alt: 'BotVex API studio workspace showcasing extracted product catalog grid on laptop and mobile',
  },
  plans: {
    path: '/og/plans.jpg',
    alt: 'BotVex API subscription tiers and scalable WebP catalog API studio collection',
  },
  catalog: {
    path: '/og/catalog.jpg',
    alt: 'BotVex API automated product catalog extraction and WebP optimization showcase',
  },
  channels: {
    path: '/og/channels.jpg',
    alt: 'BotVex API No-Code channels integration for WhatsApp, Instagram, Telegram, Messenger and Discord',
  },
  core: {
    path: '/og/core.jpg',
    alt: 'Search Link Core infrastructure and BotVex API official documentation',
  },
} as const;

const ROUTE_DOC_META: Record<string, RouteSeoMeta> = {
  '/politicas-de-privacidad': {
    title: 'Privacy Policy — BotVex API',
    description:
      'Learn how BotVex API and Search Link Core handle account data, catalog assets, R2 storage, and privacy protections.',
    canonicalPath: '/politicas-de-privacidad',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/terminos-y-condiciones': {
    title: 'Terms & Conditions — BotVex API',
    description:
      'Review the official Terms and Conditions governing BotVex API services, API usage limits, subscriptions, and compliance.',
    canonicalPath: '/terminos-y-condiciones',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/politicas-de-contenido': {
    title: 'Content Policies — BotVex API',
    description:
      'Read BotVex API content moderation rules, prohibited categories, and multi-agent commercial image verification.',
    canonicalPath: '/politicas-de-contenido',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/politicas-de-cookies': {
    title: 'Cookie Policy — BotVex API',
    description:
      'Understand how BotVex API uses essential security, Turnstile, session, and quota cookies across the platform.',
    canonicalPath: '/politicas-de-cookies',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/modo-agencia': {
    title: 'Agency Mode & Server Sync — BotVex API',
    description:
      'Connect your own backend server to receive HMAC-signed catalog webhooks and real-time service updates in Agency Mode.',
    canonicalPath: '/modo-agencia',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/cosas-a-tener-en-cuenta-modo-agencia': {
    title: 'Agency Mode Technical Guide — BotVex API',
    description:
      'Key operational considerations, webhook retries, and security verification details for BotVex API Agency Mode.',
    canonicalPath: '/cosas-a-tener-en-cuenta-modo-agencia',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/responsabilidad-modo-agencia': {
    title: 'Agency Mode Liability — BotVex API',
    description:
      'Ownership, external server responsibility, and data governance terms for BotVex API Agency Mode integrations.',
    canonicalPath: '/responsabilidad-modo-agencia',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/propiedad-intelectual-y-responsabilidad': {
    title: 'Intellectual Property & Liability — BotVex API',
    description:
      'Intellectual property guidelines, content rights confirmation, and platform liability limits for BotVex API.',
    canonicalPath: '/propiedad-intelectual-y-responsabilidad',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/documentacion-trafico': {
    title: 'Traffic Control & Anti-Burst Security — BotVex API',
    description:
      'Configure per-minute, hourly, and daily rate limits, 3-layer anti-burst defense, and HMAC-SHA256 Quick Security.',
    canonicalPath: '/documentacion-trafico',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/documentacion-edicion-de-imagenes': {
    title: 'Express AI Image Editing Docs — BotVex API',
    description:
      'Replace and re-index any catalog product image with browser WebP compression, R2 updates, and instant AI remapping.',
    canonicalPath: '/documentacion-edicion-de-imagenes',
    ogImagePath: OG_IMAGES.catalog.path,
    ogImageAlt: OG_IMAGES.catalog.alt,
    robots: 'index, follow',
  },
  '/documentacion-extraccion-de-catalogo': {
    title: 'Catalog Extraction & Storage Docs — BotVex API',
    description:
      'Extract product images from websites or local folders, optimize to WebP, store on R2, and index with multi-agent AI.',
    canonicalPath: '/documentacion-extraccion-de-catalogo',
    ogImagePath: OG_IMAGES.catalog.path,
    ogImageAlt: OG_IMAGES.catalog.alt,
    robots: 'index, follow',
  },
  '/manual-de-implementacion': {
    title: 'No-Code Implementation Manual — BotVex API',
    description:
      'Step-by-step guide to connect BotVex API JSON endpoints with n8n, Make, ManyChat, WhatsApp, Instagram, and Telegram.',
    canonicalPath: '/manual-de-implementacion',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/documentacion-suscripciones': {
    title: 'Subscriptions & Billing Docs — BotVex API',
    description:
      'Understand how BotVex API subscription tiers, monthly request quotas, AI queries, and plan upgrades operate.',
    canonicalPath: '/documentacion-suscripciones',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/search-link-core': {
    title: 'Search Link Core — Official Company Profile',
    description:
      'Meet Search Link Core, the technology company powering BotVex API and BotVex AI visual catalog infrastructure.',
    canonicalPath: '/search-link-core',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-gratuito': {
    title: 'Free Plan Documentation — BotVex API',
    description:
      'Full technical specifications for the BotVex API Free Plan: 20 images, 3 services, 1,000 monthly API requests.',
    canonicalPath: '/documentacion-plan-gratuito',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-plus': {
    title: 'Plus Plan Documentation — BotVex API',
    description:
      'Technical specs for BotVex API Plus: 80 images, 5 services, 8,000 monthly API requests, and Agency Mode sync.',
    canonicalPath: '/documentacion-plan-plus',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-plus-max': {
    title: 'Plus+ Plan Documentation — BotVex API',
    description:
      'Technical specs for BotVex API Plus+: 160 images, 10 services, 25,000 monthly API requests, and 50 daily AI chats.',
    canonicalPath: '/documentacion-plan-plus-max',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-pro': {
    title: 'Pro Plan Documentation — BotVex API',
    description:
      'Technical specs for BotVex API Pro: 350 images, 20 services, 75,000 monthly API requests, and 120 daily AI chats.',
    canonicalPath: '/documentacion-plan-pro',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-pro-max': {
    title: 'Pro+ Plan Documentation — BotVex API',
    description:
      'Technical specs for BotVex API Pro+: 600 images, 50 services, 150,000 monthly API requests, and 250 daily AI chats.',
    canonicalPath: '/documentacion-plan-pro-max',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
};

const ALIAS_TO_CANONICAL_PATH: Record<string, string> = {
  '/politica-de-privacidad': '/politicas-de-privacidad',
  '/privacidad': '/politicas-de-privacidad',
  '/privacy': '/politicas-de-privacidad',
  '/privacidade': '/politicas-de-privacidad',
  '/politicas-de-privacidade': '/politicas-de-privacidad',

  '/terminos': '/terminos-y-condiciones',
  '/terms-and-conditions': '/terminos-y-condiciones',
  '/terms': '/terminos-y-condiciones',
  '/termos-e-condicoes': '/terminos-y-condiciones',
  '/termos': '/terminos-y-condiciones',

  '/politica-de-contenido': '/politicas-de-contenido',
  '/content-policies': '/politicas-de-contenido',
  '/content-policy': '/politicas-de-contenido',
  '/politicas-de-conteudo': '/politicas-de-contenido',
  '/politica-de-conteudo': '/politicas-de-contenido',

  '/politica-de-cookies': '/politicas-de-cookies',
  '/cookie-policies': '/politicas-de-cookies',
  '/cookie-policy': '/politicas-de-cookies',
  '/cookies': '/politicas-de-cookies',

  '/modo-desarrollador': '/modo-agencia',
  '/agency-mode': '/modo-agencia',
  '/developer-mode': '/modo-agencia',
  '/modo-agencia-desarrollo': '/modo-agencia',

  '/guia-modo-agencia': '/cosas-a-tener-en-cuenta-modo-agencia',
  '/informacion-modo-agencia': '/cosas-a-tener-en-cuenta-modo-agencia',
  '/agency-guide': '/cosas-a-tener-en-cuenta-modo-agencia',
  '/agency-mode-guide': '/cosas-a-tener-en-cuenta-modo-agencia',
  '/things-to-keep-in-mind-agency-mode': '/cosas-a-tener-en-cuenta-modo-agencia',
  '/o-que-considerar-modo-agencia': '/cosas-a-tener-en-cuenta-modo-agencia',

  '/responsabilidad-agencia': '/responsabilidad-modo-agencia',
  '/propiedad-modo-agencia': '/responsabilidad-modo-agencia',
  '/agency-liability': '/responsabilidad-modo-agencia',
  '/agency-mode-liability': '/responsabilidad-modo-agencia',
  '/responsabilidade-modo-agencia': '/responsabilidad-modo-agencia',

  '/propiedad-intelectual': '/propiedad-intelectual-y-responsabilidad',
  '/limites-y-responsabilidad': '/propiedad-intelectual-y-responsabilidad',
  '/responsabilidad': '/propiedad-intelectual-y-responsabilidad',
  '/intellectual-property': '/propiedad-intelectual-y-responsabilidad',
  '/intellectual-property-and-liability': '/propiedad-intelectual-y-responsabilidad',
  '/liability': '/propiedad-intelectual-y-responsabilidad',
  '/dmca': '/propiedad-intelectual-y-responsabilidad',
  '/propriedade-intelectual-e-responsabilidade': '/propiedad-intelectual-y-responsabilidad',
  '/propriedade-intelectual': '/propiedad-intelectual-y-responsabilidad',
  '/responsabilidade': '/propiedad-intelectual-y-responsabilidad',

  '/documentacion-de-trafico': '/documentacion-trafico',
  '/guia-trafico': '/documentacion-trafico',
  '/guia-de-trafico': '/documentacion-trafico',
  '/traffic-documentation': '/documentacion-trafico',
  '/traffic-docs': '/documentacion-trafico',
  '/traffic-guide': '/documentacion-trafico',
  '/documentacao-de-trafego': '/documentacion-trafico',
  '/documentacao-trafego': '/documentacion-trafico',
  '/guia-trafego': '/documentacion-trafico',

  '/documentacion-ediciones-de-imagenes': '/documentacion-edicion-de-imagenes',
  '/documentacion-edicion': '/documentacion-edicion-de-imagenes',
  '/documentacion-de-edicion': '/documentacion-edicion-de-imagenes',
  '/image-editing-documentation': '/documentacion-edicion-de-imagenes',
  '/image-edit-documentation': '/documentacion-edicion-de-imagenes',
  '/documentacao-edicao-de-imagens': '/documentacion-edicion-de-imagenes',
  '/documentacao-de-edicao-de-imagens': '/documentacion-edicion-de-imagenes',

  '/extraccion-de-catalogo': '/documentacion-extraccion-de-catalogo',
  '/extraccion-de-catalogos': '/documentacion-extraccion-de-catalogo',
  '/catalog-extraction': '/documentacion-extraccion-de-catalogo',
  '/extracao-de-catalogo': '/documentacion-extraccion-de-catalogo',
  '/extracao-de-catalogos': '/documentacion-extraccion-de-catalogo',
  '/documentacion-almacenamiento-y-url': '/documentacion-extraccion-de-catalogo',
  '/documentacion-extraccion': '/documentacion-extraccion-de-catalogo',
  '/documentacion-pegar-url': '/documentacion-extraccion-de-catalogo',
  '/documentacion-subir-almacenamiento': '/documentacion-extraccion-de-catalogo',
  '/catalog-extraction-documentation': '/documentacion-extraccion-de-catalogo',
  '/storage-and-url-documentation': '/documentacion-extraccion-de-catalogo',
  '/storage-first-documentation': '/documentacion-extraccion-de-catalogo',
  '/documentacao-extracao-de-catalogo': '/documentacion-extraccion-de-catalogo',
  '/documentacao-armazenamento-e-url': '/documentacion-extraccion-de-catalogo',

  '/guia-de-implementacion': '/manual-de-implementacion',
  '/implementacion-no-code': '/manual-de-implementacion',
  '/no-code': '/manual-de-implementacion',
  '/n8n': '/manual-de-implementacion',
  '/make': '/manual-de-implementacion',
  '/manychat': '/manual-de-implementacion',
  '/documentacion-implementacion': '/manual-de-implementacion',
  '/implementation-guide': '/manual-de-implementacion',
  '/implementation-manual': '/manual-de-implementacion',
  '/no-code-guide': '/manual-de-implementacion',
  '/manual-de-implementacao': '/manual-de-implementacion',
  '/guia-de-implementacao': '/manual-de-implementacion',
  '/implementacao': '/manual-de-implementacion',

  '/documentacion-de-suscripciones': '/documentacion-suscripciones',
  '/documentacion-planes': '/documentacion-suscripciones',
  '/documentacion-de-planes': '/documentacion-suscripciones',
  '/subscriptions-documentation': '/documentacion-suscripciones',
  '/subscription-documentation': '/documentacion-suscripciones',
  '/documentacao-assinaturas': '/documentacion-suscripciones',
  '/documentacao-de-assinaturas': '/documentacion-suscripciones',

  '/documentacion-de-plan-gratuito': '/documentacion-plan-gratuito',
  '/documentacion-del-plan-gratuito': '/documentacion-plan-gratuito',
  '/free-plan-documentation': '/documentacion-plan-gratuito',
  '/documentacao-plano-gratuito': '/documentacion-plan-gratuito',
  '/documentacao-do-plano-gratuito': '/documentacion-plan-gratuito',

  '/documentacion-de-plan-plus': '/documentacion-plan-plus',
  '/documentacion-del-plan-plus': '/documentacion-plan-plus',
  '/plus-plan-documentation': '/documentacion-plan-plus',
  '/documentacao-plano-plus': '/documentacion-plan-plus',
  '/documentacao-do-plano-plus': '/documentacion-plan-plus',

  '/documentacion-plan-plus-plus': '/documentacion-plan-plus-max',
  '/documentacion-plan-plus+': '/documentacion-plan-plus-max',
  '/documentacion-de-plan-plus-max': '/documentacion-plan-plus-max',
  '/documentacion-de-plan-plus+': '/documentacion-plan-plus-max',
  '/plus-max-plan-documentation': '/documentacion-plan-plus-max',
  '/plus-plus-plan-documentation': '/documentacion-plan-plus-max',
  '/documentacao-plano-plus-max': '/documentacion-plan-plus-max',
  '/documentacao-do-plano-plus+': '/documentacion-plan-plus-max',

  '/documentacion-de-plan-pro': '/documentacion-plan-pro',
  '/documentacion-del-plan-pro': '/documentacion-plan-pro',
  '/pro-plan-documentation': '/documentacion-plan-pro',
  '/documentacao-plano-pro': '/documentacion-plan-pro',
  '/documentacao-do-plano-pro': '/documentacion-plan-pro',

  '/documentacion-plan-pro-plus': '/documentacion-plan-pro-max',
  '/documentacion-plan-pro+': '/documentacion-plan-pro-max',
  '/documentacion-de-plan-pro-max': '/documentacion-plan-pro-max',
  '/documentacion-de-plan-pro+': '/documentacion-plan-pro-max',
  '/pro-max-plan-documentation': '/documentacion-plan-pro-max',
  '/pro-plus-plan-documentation': '/documentacion-plan-pro-max',
  '/documentacao-plano-pro-max': '/documentacion-plan-pro-max',
  '/documentacao-do-plano-pro+': '/documentacion-plan-pro-max',

  '/sobre-search-link-core': '/search-link-core',
  '/empresa': '/search-link-core',
  '/empresa-oficial': '/search-link-core',
  '/company': '/search-link-core',
  '/about-search-link-core': '/search-link-core',
  '/sobre-a-search-link-core': '/search-link-core',
};

const PLANS_ALIASES = new Set([
  '/planes',
  '/planes-botvex-api',
  '/planes-search-link',
  '/plans',
  '/plans-botvex-api',
  '/plans-search-link',
  '/planos',
  '/planos-botvex-api',
  '/planos-search-link',
]);

const HOME_META: RouteSeoMeta = {
  title: 'BotVex API — Turn Web Catalogs into Clean JSON APIs',
  description:
    'BotVex API by Search Link Core: extract and index visual catalogs with multi-agent AI and get clean WebP APIs ready for your bots.',
  canonicalPath: '/',
  ogImagePath: OG_IMAGES.home.path,
  ogImageAlt: OG_IMAGES.home.alt,
  robots: 'index, follow',
};

const PLANS_META: RouteSeoMeta = {
  title: 'Plans & Pricing — BotVex API',
  description:
    'Explore Free, Plus, Plus+, Pro, and Pro+ plans for BotVex API: scale WebP image storage, API requests, and BotVex AI chats.',
  canonicalPath: '/planes',
  ogImagePath: OG_IMAGES.plans.path,
  ogImageAlt: OG_IMAGES.plans.alt,
  robots: 'index, follow',
};

const IMAGE_BANK_META: RouteSeoMeta = {
  title: 'Public Image Bank — BotVex API',
  description:
    'Search royalty-free stock product photos and generate custom studio visuals powered by Cloudflare Flux inside BotVex API.',
  canonicalPath: '/banco-publico',
  ogImagePath: OG_IMAGES.catalog.path,
  ogImageAlt: OG_IMAGES.catalog.alt,
  robots: 'index, follow',
};

function normalizePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '').replace(/%2b/gi, '+');
  return clean ? clean.toLowerCase() : '/';
}

export function resolveRouteSeoMeta(pathname: string): RouteSeoMeta {
  const normalized = normalizePath(pathname);

  if (normalized === '/' || normalized === '/dashboard') {
    return HOME_META;
  }

  if (PLANS_ALIASES.has(normalized)) {
    return PLANS_META;
  }

  if (normalized === '/banco-publico') {
    return IMAGE_BANK_META;
  }

  const canonicalDocPath = ALIAS_TO_CANONICAL_PATH[normalized] ?? normalized;
  const docMeta = ROUTE_DOC_META[canonicalDocPath];
  if (docMeta) {
    return docMeta;
  }

  if (normalized === '/login') {
    return {
      title: 'Sign In — BotVex API',
      description: 'Sign in with Google to manage your BotVex API visual catalog endpoints and AI integrations.',
      canonicalPath: '/login',
      ogImagePath: OG_IMAGES.home.path,
      ogImageAlt: OG_IMAGES.home.alt,
      robots: 'noindex, nofollow',
    };
  }

  return {
    title: 'BotVex API — Search Link Core',
    description: HOME_META.description,
    canonicalPath: normalized,
    ogImagePath: OG_IMAGES.home.path,
    ogImageAlt: OG_IMAGES.home.alt,
    robots: 'noindex, nofollow',
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectRouteSeoMeta(
  html: string,
  pathname: string,
  origin: string,
): string {
  const meta = resolveRouteSeoMeta(pathname);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const fullUrl = `${cleanOrigin}${meta.canonicalPath}`;
  const fullImageUrl = `${cleanOrigin}${meta.ogImagePath}`;
  const isHttps = cleanOrigin.toLowerCase().startsWith('https://');

  const escapedTitle = escapeHtmlText(meta.title);
  const escapedTitleAttr = escapeHtmlAttr(meta.title);
  const escapedDescAttr = escapeHtmlAttr(meta.description);
  const escapedUrlAttr = escapeHtmlAttr(fullUrl);
  const escapedImageAttr = escapeHtmlAttr(fullImageUrl);
  const escapedImageAltAttr = escapeHtmlAttr(meta.ogImageAlt);

  let updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapedDescAttr}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapedTitleAttr}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${escapedDescAttr}" />`,
    )
    .replace(
      /<meta\s+name="twitter:card"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:card" content="summary_large_image" />`,
    );

  // Strip any existing dynamic SEO tags if present before re-injecting cleanly
  updated = updated
    .replace(/\s*<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:image(?::[a-z_]+)?"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+name="twitter:(?:title|description|image(?::alt)?)"\s+content="[^"]*"\s*\/?>/gi, '');

  const injectedTags = [
    `    <meta name="robots" content="${meta.robots}" />`,
    `    <link rel="canonical" href="${escapedUrlAttr}" />`,
    `    <meta property="og:site_name" content="BotVex API" />`,
    `    <meta property="og:url" content="${escapedUrlAttr}" />`,
    `    <meta property="og:image" content="${escapedImageAttr}" />`,
    ...(isHttps
      ? [`    <meta property="og:image:secure_url" content="${escapedImageAttr}" />`]
      : []),
    `    <meta property="og:image:type" content="image/jpeg" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta property="og:image:alt" content="${escapedImageAltAttr}" />`,
    `    <meta name="twitter:title" content="${escapedTitleAttr}" />`,
    `    <meta name="twitter:description" content="${escapedDescAttr}" />`,
    `    <meta name="twitter:image" content="${escapedImageAttr}" />`,
    `    <meta name="twitter:image:alt" content="${escapedImageAltAttr}" />`,
  ].join('\n');

  if (updated.includes('</head>')) {
    updated = updated.replace('</head>', `${injectedTags}\n  </head>`);
  }

  return updated;
}
