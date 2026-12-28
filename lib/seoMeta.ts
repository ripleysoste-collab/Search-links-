import { HOME_FAQ_ENTRIES } from './homeFaq.ts';
import { buildPrerenderedBodyHtml } from './seoPrerender.ts';

export interface RouteSeoMeta {
  title: string;
  description: string;
  keywords?: string[];
  canonicalPath: string;
  ogImagePath: string;
  ogImageAlt: string;
  robots: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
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
    title: 'Privacy & Data Protection — BotVex API',
    description:
      'Learn how BotVex API and Search Link Core protect user credentials, R2 WebP catalog assets, API keys, and privacy rights across all integrations.',
    keywords: [
      'BotVex API privacy policy',
      'Search Link Core data protection',
      'Cloudflare R2 catalog privacy',
    ],
    canonicalPath: '/politicas-de-privacidad',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/terminos-y-condiciones': {
    title: 'Terms & Conditions of Use — BotVex API',
    description:
      'Review the official BotVex API & Search Link Core Terms of Service covering REST API usage, subscriptions, fair quotas, and commercial compliance.',
    keywords: [
      'BotVex API terms and conditions',
      'Search Link Core terms of service',
      'API usage terms',
    ],
    canonicalPath: '/terminos-y-condiciones',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/politicas-de-contenido': {
    title: 'Content & Commercial Safety Rules — BotVex API',
    description:
      'Read BotVex API content moderation standards, prohibited catalog categories, and automated multi-agent commercial image verification policies.',
    keywords: [
      'BotVex API content policy',
      'commercial catalog verification',
      'AI image moderation rules',
    ],
    canonicalPath: '/politicas-de-contenido',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/politicas-de-cookies': {
    title: 'Cookie & Security Token Policy — BotVex API',
    description:
      'Understand how BotVex API uses essential security, Cloudflare Turnstile, session, and signed quota cookies to keep your API workspace fast and safe.',
    keywords: [
      'BotVex API cookie policy',
      'Turnstile security cookies',
      'API workspace session cookies',
    ],
    canonicalPath: '/politicas-de-cookies',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/politicas-de-reembolso': {
    title: 'Refund & Cancellation Policy — BotVex API',
    description:
      'Read BotVex API & Search Link Core international Refund Policy covering 14-day statutory consumer rights, monthly cancellations, and billing support.',
    keywords: [
      'BotVex API refund policy',
      'Search Link Core billing refunds',
      '14-day consumer withdrawal SaaS',
      'subscription cancellation policy',
    ],
    canonicalPath: '/politicas-de-reembolso',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/modo-agencia': {
    title: 'Agency Mode & Client Webhook Sync — BotVex API',
    description:
      'Manage isolated multi-client store endpoints, custom JSON schemas, and HMAC-signed backend webhooks to scale automation agencies with BotVex API.',
    keywords: [
      'Agency Mode bot API',
      'multi-client catalog API',
      'HMAC signed catalog webhooks',
      'automation agency backend',
    ],
    canonicalPath: '/modo-agencia',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/cosas-a-tener-en-cuenta-modo-agencia': {
    title: 'Agency Mode Technical Guide — BotVex API',
    description:
      'Operational best practices, webhook retries, payload verification, and schema tips for running production client stores in BotVex API Agency Mode.',
    keywords: [
      'BotVex API Agency Mode guide',
      'webhook signature verification',
      'client server sync guide',
    ],
    canonicalPath: '/cosas-a-tener-en-cuenta-modo-agencia',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/responsabilidad-modo-agencia': {
    title: 'Agency Mode Ownership & Liability — BotVex API',
    description:
      'Clear ownership, external server responsibility, SLA boundaries, and client data governance terms for BotVex API Agency Mode deployments.',
    keywords: [
      'Agency Mode liability terms',
      'external webhook server ownership',
      'BotVex API SLA terms',
    ],
    canonicalPath: '/responsabilidad-modo-agencia',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/propiedad-intelectual-y-responsabilidad': {
    title: 'Intellectual Property & Liability — BotVex API',
    description:
      'Review copyright ownership rules, catalog rights confirmation, DMCA procedures, and service liability limits for BotVex API and Search Link Core.',
    keywords: [
      'BotVex API intellectual property',
      'catalog copyright guidelines',
      'Search Link Core DMCA policy',
    ],
    canonicalPath: '/propiedad-intelectual-y-responsabilidad',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/documentacion-trafico': {
    title: 'API Rate Limits & Anti-Burst Security — BotVex API',
    description:
      'Protect your catalog endpoints with per-minute, hourly, and daily traffic caps, 3-layer anti-burst defense, IP filtering, and HMAC-SHA256 Quick Security.',
    keywords: [
      'API rate limiting ecommerce',
      'anti-burst bot protection',
      'HMAC-SHA256 endpoint security',
      'API traffic control',
    ],
    canonicalPath: '/documentacion-trafico',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/documentacion-edicion-de-imagenes': {
    title: 'Edición de imágenes con IA y WebP — BotVex API',
    description:
      'Mejora fotos de productos con IA en un clic y obtén WebP optimizado para tu API de imagen de WhatsApp y catálogo visual sin cambiar tus URLs.',
    keywords: [
      'API de imagen de WhatsApp',
      'AI product photo studio API',
      'clean product photo background WebP',
      'catalog image re-indexing',
      'mejorar fotos de productos con IA',
      'estudio fotografico IA para ecommerce',
    ],
    canonicalPath: '/documentacion-edicion-de-imagenes',
    ogImagePath: OG_IMAGES.catalog.path,
    ogImageAlt: OG_IMAGES.catalog.alt,
    robots: 'index, follow',
  },
  '/documentacion-extraccion-de-catalogo': {
    title: 'API de catálogo: extrae URLs a JSON WebP — BotVex API',
    description:
      'Convierte URLs de Shopify, WooCommerce o lotes de fotos en una API de catálogo visual JSON en WebP sobre CDN global con indexación multiagente IA.',
    keywords: [
      'API de catálogo',
      'API de catálogo visual',
      'API de imagen de WhatsApp',
      'Shopify catalog scraper API',
      'WooCommerce image extractor API',
      'store URL to WebP JSON API',
      'R2 product catalog storage',
      'extraer catalogo de tienda a JSON API',
      'extrair catalogo Shopify WooCommerce API',
    ],
    canonicalPath: '/documentacion-extraccion-de-catalogo',
    ogImagePath: OG_IMAGES.catalog.path,
    ogImageAlt: OG_IMAGES.catalog.alt,
    robots: 'index, follow',
  },
  '/manual-de-implementacion': {
    title: 'Manual API de catálogo, WhatsApp y Cloud API (n8n/Make) — BotVex',
    description:
      'Guía OpenAPI 3.1.0 para conectar tu API de catálogo WebP y Cloud API (R2, voz, texto y visión) a WhatsApp, n8n, Make, ManyChat y ChatGPT Actions.',
    keywords: [
      'API de imagen de WhatsApp',
      'API de catálogo',
      'API de catálogo para WhatsApp',
      'Cloud API WebP compresión',
      'API de transcripción de audio WhatsApp',
      'API de visión artificial n8n Make',
      'n8n HTTP request product catalog',
      'Make ecommerce bot API',
      'ManyChat product cards JSON',
      'WhatsApp catalog bot API',
      'OpenAPI 3.1.0 catalog schema',
      'ChatGPT Actions product API',
      'conectar catalogo de tienda a WhatsApp bot',
      'API de productos para n8n Make ManyChat',
      'integrar catalogo e-commerce WhatsApp n8n',
    ],
    canonicalPath: '/manual-de-implementacion',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/documentacion-cloud-api': {
    title: 'Documentación Cloud API: WebP, Voz, Texto e IA — BotVex API',
    description:
      'Guía oficial de BotVex Cloud API: compresión WebP, nube R2, transcripción de voz, chat de texto y visión IA con clave sl_cloud_, cuotas y ZIP No-Code.',
    keywords: [
      'Documentación Cloud API',
      'BotVex Cloud API',
      'API de imagen de WhatsApp',
      'Cloud API WebP compresión',
      'API de transcripción de audio WhatsApp',
      'API notas de voz Telegram WhatsApp OGG',
      'API de visión artificial n8n Make',
      'API de texto para bots con instrucciones guardadas',
      'OpenAPI 3.1.0 mini-schemas No-Code',
      'Cloudflare R2 CDN publicUrl image API',
    ],
    canonicalPath: '/documentacion-cloud-api',
    ogImagePath: OG_IMAGES.channels.path,
    ogImageAlt: OG_IMAGES.channels.alt,
    robots: 'index, follow',
  },
  '/documentacion-suscripciones': {
    title: 'Billing, Monthly Quotas & Upgrades — BotVex API',
    description:
      'Learn how BotVex API monthly billing cycles, WebP image quotas, 1k–150k API request limits, daily AI chat caps, and zero-overage 429 protections work.',
    keywords: [
      'BotVex API billing',
      'monthly API request quotas',
      'zero overage HTTP 429 protection',
      'BotVex AI daily limits',
      'cuotas mensuales API de catalogo',
    ],
    canonicalPath: '/documentacion-suscripciones',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-pagos-y-clientes': {
    title: 'Customer Payments & Creem Billing Docs — BotVex API',
    description:
      'Understand Creem billing (Merchant of Record), upgrades, scheduled downgrades, keeping existing API services live, and 3–5 day refunds in BotVex API.',
    keywords: [
      'BotVex API customer payments',
      'Creem billing BotVex API',
      'Creem Merchant of Record SaaS payments',
      'plan downgrade existing services policy',
      'BotVex API refund guide',
      'pagos y suscripciones Creem BotVex API',
    ],
    canonicalPath: '/documentacion-pagos-y-clientes',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/search-link-core': {
    title: 'Search Link Core — Visual Catalog AI Infrastructure',
    description:
      'Meet Search Link Core, the engineering company behind BotVex API and BotVex AI powering multi-agent visual extraction and edge WebP delivery worldwide.',
    keywords: [
      'Search Link Core',
      'BotVex API company',
      'BotVex AI visual catalog infrastructure',
      'conversational commerce API platform',
      'infraestructura API catalogo visual IA',
    ],
    canonicalPath: '/search-link-core',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/contactanos': {
    title: 'Contact Us & Support Center — BotVex API',
    description:
      'Get direct technical, account, billing, and integration help from BotVex API & Search Link Core. Review common solutions or email support@botvexapi.com.',
    keywords: [
      'BotVex API support',
      'BotVex API contact',
      'Search Link Core customer support',
      'visual catalog API help',
    ],
    canonicalPath: '/contactanos',
    ogImagePath: OG_IMAGES.core.path,
    ogImageAlt: OG_IMAGES.core.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-gratuito': {
    title: 'Free Plan ($0/mo): Quotas & Cloud API Specs — BotVex API',
    description:
      'Start free ($0/mo): 20 WebP catalog images, 3 services, 1,000 requests/mo, plus Cloud API (5 MB R2, 20 compressions, 5 min voice, 100K text, 20 vision).',
    keywords: [
      'BotVex API Free plan',
      'free visual catalog API $0',
      'free Cloud API voice vision WebP $0',
      'test WhatsApp product bot free',
    ],
    canonicalPath: '/documentacion-plan-gratuito',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-plus': {
    title: 'Plus Plan ($9/mo): Quotas & Cloud API 50 MB — BotVex API',
    description:
      'Scale active stores: 80 catalog WebP images, 8,000 req/mo, Cloud API 50 MB R2 (400 WebP, 3h voice, 5M text tokens, 300 vision/mo), and HMAC Quick Security.',
    keywords: [
      'BotVex API Plus plan',
      '$9 ecommerce bot API',
      'Cloud API 50 MB 3h audio 300 vision',
    ],
    canonicalPath: '/documentacion-plan-plus',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-plus-max': {
    title: 'Plus+ Plan ($15/mo): Quotas & Cloud API 150 MB — BotVex API',
    description:
      'For growing catalogs: 160 WebP images, 10 services, 25,000 req/mo, Cloud API 150 MB R2 (1,200 WebP, 8h voice, 12M text tokens, 900 vision/mo).',
    keywords: [
      'BotVex API Plus+ plan',
      '$15 visual catalog API',
      'Cloud API 150 MB 8h audio 900 vision',
    ],
    canonicalPath: '/documentacion-plan-plus-max',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-pro': {
    title: 'Pro Plan ($29/mo): Quotas & Cloud API 500 MB — BotVex API',
    description:
      'High-volume performance: 350 WebP images, 75,000 req/mo, 40 req/s anti-burst, and Cloud API 500 MB R2 (4,000 WebP, 20h voice, 25M text, 3,000 vision/mo).',
    keywords: [
      'BotVex API Pro plan',
      '$29 high traffic bot API',
      'Cloud API 500 MB 20h audio 3000 vision',
    ],
    canonicalPath: '/documentacion-plan-pro',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/documentacion-plan-pro-max': {
    title: 'Pro+ Plan ($49/mo): Agency Quotas & Cloud API 1 GB — BotVex API',
    description:
      'Maximum agency capacity: 600 WebP images, 50 services, 150,000 req/mo, and Cloud API 1 GB R2 (10,000 WebP, 50h voice, 50M text tokens, 7,500 vision/mo).',
    keywords: [
      'BotVex API Pro+ plan',
      '$49 agency catalog API',
      'Cloud API 1 GB 50h audio 7500 vision',
    ],
    canonicalPath: '/documentacion-plan-pro-max',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'index, follow',
  },
  '/planes/gratuito': {
    title: 'Free Plan ($0/mo) — BotVex API',
    description:
      'Start free with BotVex API ($0/mo): 20 catalog WebP images, 3 REST services, 1,000 monthly requests, plus Cloud API (5 MB R2, 5 min voice, 100K text, 20 vision).',
    keywords: ['BotVex API Free plan', 'free catalog & Cloud API $0/mo'],
    canonicalPath: '/documentacion-plan-gratuito',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'noindex, follow',
  },
  '/planes/plus': {
    title: 'Plus Plan ($9/mo) — BotVex API',
    description:
      'Upgrade to BotVex API Plus ($9/mo): 80 WebP images, 8,000 requests/mo, Cloud API 50 MB R2 (400 WebP, 3h voice, 5M text, 300 vision/mo), and full server sync.',
    keywords: ['BotVex API Plus plan', '$9 product catalog & Cloud API'],
    canonicalPath: '/documentacion-plan-plus',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'noindex, follow',
  },
  '/planes/plus-max': {
    title: 'Plus+ Plan ($15/mo) — BotVex API',
    description:
      'Scale with BotVex API Plus+ ($15/mo): 160 WebP images, 25,000 requests/mo, and Cloud API 150 MB R2 (1,200 WebP, 8h voice, 12M text tokens, 900 vision/mo).',
    keywords: ['BotVex API Plus+ plan', '$15 product catalog & Cloud API'],
    canonicalPath: '/documentacion-plan-plus-max',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'noindex, follow',
  },
  '/planes/pro': {
    title: 'Pro Plan ($29/mo) — BotVex API',
    description:
      'Production speed with BotVex API Pro ($29/mo): 350 WebP images, 75,000 req/mo, 40 req/s burst, and Cloud API 500 MB R2 (20h voice, 25M text, 3,000 vision/mo).',
    keywords: ['BotVex API Pro plan', '$29 product catalog & Cloud API'],
    canonicalPath: '/documentacion-plan-pro',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'noindex, follow',
  },
  '/planes/pro-max': {
    title: 'Pro+ Plan ($49/mo) — BotVex API',
    description:
      'Maximum agency capacity with BotVex API Pro+ ($49/mo): 600 WebP images, 150,000 req/mo, and Cloud API 1 GB R2 (10K WebP, 50h voice, 50M text, 7,500 vision/mo).',
    keywords: ['BotVex API Pro+ plan', '$49 agency catalog & Cloud API'],
    canonicalPath: '/documentacion-plan-pro-max',
    ogImagePath: OG_IMAGES.plans.path,
    ogImageAlt: OG_IMAGES.plans.alt,
    robots: 'noindex, follow',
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

  '/politica-de-reembolso': '/politicas-de-reembolso',
  '/reembolsos': '/politicas-de-reembolso',
  '/reembolso': '/politicas-de-reembolso',
  '/refund-policy': '/politicas-de-reembolso',
  '/refund-policies': '/politicas-de-reembolso',
  '/refunds': '/politicas-de-reembolso',
  '/refund': '/politicas-de-reembolso',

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

  '/documentacion-de-cloud-api': '/documentacion-cloud-api',
  '/cloud-api-documentation': '/documentacion-cloud-api',
  '/cloud-api-docs': '/documentacion-cloud-api',
  '/documentacao-cloud-api': '/documentacion-cloud-api',
  '/documentacao-de-cloud-api': '/documentacion-cloud-api',

  '/documentacion-de-suscripciones': '/documentacion-suscripciones',
  '/documentacion-planes': '/documentacion-suscripciones',
  '/documentacion-de-planes': '/documentacion-suscripciones',
  '/subscriptions-documentation': '/documentacion-suscripciones',
  '/subscription-documentation': '/documentacion-suscripciones',
  '/documentacao-assinaturas': '/documentacion-suscripciones',
  '/documentacao-de-assinaturas': '/documentacion-suscripciones',

  '/documentacion-de-pagos-y-clientes': '/documentacion-pagos-y-clientes',
  '/pagos-y-clientes': '/documentacion-pagos-y-clientes',
  '/documentacion-clientes-y-pagos': '/documentacion-pagos-y-clientes',
  '/customer-payments-documentation': '/documentacion-pagos-y-clientes',
  '/customer-and-payments-documentation': '/documentacion-pagos-y-clientes',
  '/payments-and-customers': '/documentacion-pagos-y-clientes',
  '/documentacao-pagamentos-e-clientes': '/documentacion-pagos-y-clientes',
  '/documentacao-de-pagamentos-e-clientes': '/documentacion-pagos-y-clientes',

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

  '/contacto': '/contactanos',
  '/soporte': '/contactanos',
  '/ayuda': '/contactanos',
  '/centro-de-ayuda': '/contactanos',
  '/contact': '/contactanos',
  '/contact-us': '/contactanos',
  '/support': '/contactanos',
  '/help': '/contactanos',
  '/contato': '/contactanos',
  '/fale-conosco': '/contactanos',
  '/suporte': '/contactanos',
  '/ajuda': '/contactanos',

  '/planes/gratis': '/planes/gratuito',
  '/planes/free': '/planes/gratuito',
  '/plan/gratuito': '/planes/gratuito',
  '/plan/free': '/planes/gratuito',
  '/plans/free': '/planes/gratuito',
  '/planos/gratuito': '/planes/gratuito',

  '/plan/plus': '/planes/plus',
  '/plans/plus': '/planes/plus',
  '/planos/plus': '/planes/plus',

  '/planes/plus+': '/planes/plus-max',
  '/planes/plus-plus': '/planes/plus-max',
  '/plan/plus-max': '/planes/plus-max',
  '/plan/plus+': '/planes/plus-max',
  '/plans/plus-max': '/planes/plus-max',
  '/plans/plus+': '/planes/plus-max',
  '/planos/plus-max': '/planes/plus-max',
  '/planos/plus+': '/planes/plus-max',

  '/plan/pro': '/planes/pro',
  '/plans/pro': '/planes/pro',
  '/planos/pro': '/planes/pro',

  '/planes/pro+': '/planes/pro-max',
  '/planes/pro-plus': '/planes/pro-max',
  '/plan/pro-max': '/planes/pro-max',
  '/plan/pro+': '/planes/pro-max',
  '/plans/pro-max': '/planes/pro-max',
  '/plans/pro+': '/planes/pro-max',
  '/planos/pro-max': '/planes/pro-max',
  '/planos/pro+': '/planes/pro-max',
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
  title: 'BotVex API — Catálogo WebP y Cloud API de Voz, Texto y Visión',
  description:
    'Convierte tiendas en API JSON WebP y usa Cloud API (compresión, nube R2, voz, texto y visión IA) para WhatsApp, n8n y Make. Gratis a $0/mes.',
  keywords: [
    'API de imagen de WhatsApp',
    'API de imágenes para WhatsApp',
    'API de catálogo',
    'API de catálogo visual',
    'API de catálogo para WhatsApp',
    'API de productos para WhatsApp',
    'API de compresión de imágenes WebP',
    'BotVex Cloud API',
    'API transcripción notas de voz WhatsApp',
    'API visión artificial imágenes bots',
    'API texto IA instrucciones persistentes',
    'visual catalog API',
    'store URL to JSON API',
    'WebP product API',
    'WhatsApp voice transcription API',
    'AI vision analysis REST API',
    'Shopify to WhatsApp catalog API',
    'WooCommerce product feed WebP JSON API',
    'WhatsApp catalog bot API',
    'ManyChat product gallery API',
    'n8n ecommerce automation API',
    'Make.com product catalog integration',
    'OpenAPI 3.1.0 ecommerce catalog',
    'multi-agent AI catalog indexing',
    'conversational commerce catalog API',
    'API de catalogo visual para bots',
    'API de productos para WhatsApp y n8n',
    'catalogo e-commerce para WhatsApp WebP',
    'BotVex API',
    'BotVex AI',
    'Search Link Core',
  ],
  canonicalPath: '/',
  ogImagePath: OG_IMAGES.home.path,
  ogImageAlt: OG_IMAGES.home.alt,
  robots: 'index, follow',
};

const PLANS_META: RouteSeoMeta = {
  title: 'Planes y precios ($0–$49/mes) — BotVex API',
  description:
    'Empieza gratis ($0/mes) con catálogo WebP y Cloud API (R2, voz, texto y visión) o escala hasta Pro+ ($49/mes) con 150k req/mes y 1 GB.',
  keywords: [
    'BotVex API pricing',
    'visual catalog API plans',
    'free product catalog API $0',
    'Cloud API voice text vision pricing',
    'WebP catalog storage pricing',
    'bot API subscription tiers',
    'Creem SaaS billing BotVex API',
    'planes API de catalogo visual WhatsApp',
    'precios API productos ecommerce bots',
  ],
  canonicalPath: '/planes',
  ogImagePath: OG_IMAGES.plans.path,
  ogImageAlt: OG_IMAGES.plans.alt,
  robots: 'index, follow',
};

const IMAGE_BANK_META: RouteSeoMeta = {
  title: 'Free Studio Product Image Bank — BotVex API',
  description:
    'Search royalty-free stock product photos from Pexels and Pixabay inside BotVex API and save catalog visuals directly for your bot endpoints.',
  keywords: [
    'free product image bank',
    'stock product photos',
    'royalty-free catalog photos',
    'ecommerce catalog media',
    'banco de imagenes de productos gratis',
    'fotos de catalogo sin regalias para bots',
  ],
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

const PLAN_DOC_OFFERS: Record<
  string,
  { name: string; price: string; description: string }
> = {
  '/documentacion-plan-gratuito': {
    name: 'BotVex API Free Plan',
    price: '0',
    description:
      '20 WebP catalog images, 3 services, 1,000 monthly API requests, 5 daily BotVex AI queries, and starter Cloud API (5 MB R2, 20 WebP, 5 min voice, 100K text tokens, 20 vision/mo).',
  },
  '/documentacion-plan-plus': {
    name: 'BotVex API Plus Plan',
    price: '9',
    description:
      '80 WebP catalog images, 5 services, 8,000 monthly API requests, 20 daily BotVex AI queries, and Cloud API 50 MB R2 (400 WebP, 3h voice, 5M text tokens, 300 vision/mo).',
  },
  '/documentacion-plan-plus-max': {
    name: 'BotVex API Plus+ Plan',
    price: '15',
    description:
      '160 WebP catalog images, 10 services, 25,000 monthly API requests, 50 daily BotVex AI queries, and Cloud API 150 MB R2 (1,200 WebP, 8h voice, 12M text tokens, 900 vision/mo).',
  },
  '/documentacion-plan-pro': {
    name: 'BotVex API Pro Plan',
    price: '29',
    description:
      '350 WebP catalog images, 20 services, 75,000 monthly API requests, 120 daily BotVex AI queries, and Cloud API 500 MB R2 (4,000 WebP, 20h voice, 25M text tokens, 3,000 vision/mo).',
  },
  '/documentacion-plan-pro-max': {
    name: 'BotVex API Pro+ Plan',
    price: '49',
    description:
      '600 WebP catalog images, 50 services, 150,000 monthly API requests, 250 daily BotVex AI queries, Agency Mode, and Cloud API 1 GB R2 (10,000 WebP, 50h voice, 50M text tokens, 7,500 vision/mo).',
  },
};

const LEGAL_DOC_PATHS = new Set([
  '/politicas-de-privacidad',
  '/terminos-y-condiciones',
  '/politicas-de-contenido',
  '/politicas-de-cookies',
  '/politicas-de-reembolso',
  '/propiedad-intelectual-y-responsabilidad',
  '/responsabilidad-modo-agencia',
]);

function buildPricingOffers(cleanOrigin: string): Record<string, unknown>[] {
  return Object.entries(PLAN_DOC_OFFERS).map(([docPath, offer]) => ({
    '@type': 'Offer',
    name: offer.name,
    price: offer.price,
    priceCurrency: 'USD',
    availability: 'https://schema.org/InStock',
    url: `${cleanOrigin}${docPath}`,
    description: offer.description,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: offer.price,
      priceCurrency: 'USD',
      billingDuration: 1,
      unitCode: 'MON',
    },
  }));
}

function buildBreadcrumbList(
  cleanOrigin: string,
  meta: RouteSeoMeta,
): Record<string, unknown> {
  const items: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'BotVex API Home',
      item: `${cleanOrigin}/`,
    },
  ];

  if (meta.canonicalPath === '/planes') {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Plans & Pricing',
      item: `${cleanOrigin}/planes`,
    });
  } else if (meta.canonicalPath.startsWith('/documentacion-plan-')) {
    items.push(
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Plans & Pricing',
        item: `${cleanOrigin}/planes`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: meta.title.replace(/\s+—\s+BotVex API$/, ''),
        item: `${cleanOrigin}${meta.canonicalPath}`,
      },
    );
  } else if (meta.canonicalPath === '/search-link-core') {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Search Link Core',
      item: `${cleanOrigin}/search-link-core`,
    });
  } else if (meta.canonicalPath === '/contactanos') {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: 'Contact Us & Support',
      item: `${cleanOrigin}/contactanos`,
    });
  } else if (meta.canonicalPath !== '/') {
    items.push(
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Documentation',
        item: `${cleanOrigin}/manual-de-implementacion`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: meta.title.replace(/\s+—\s+BotVex API$/, ''),
        item: `${cleanOrigin}${meta.canonicalPath}`,
      },
    );
  }

  return {
    '@type': 'BreadcrumbList',
    '@id': `${cleanOrigin}${meta.canonicalPath}#breadcrumb`,
    itemListElement: items,
  };
}

export function buildRouteJsonLd(
  pathname: string,
  origin: string,
): Record<string, unknown> | null {
  const meta = resolveRouteSeoMeta(pathname);
  if (meta.robots === 'noindex, nofollow') {
    return null;
  }

  const cleanOrigin = origin.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}${meta.canonicalPath}`;
  const fullImageUrl = `${cleanOrigin}${meta.ogImagePath}`;
  const organizationId = `${cleanOrigin}/#organization`;
  const logoId = `${cleanOrigin}/#logo`;
  const websiteId = `${cleanOrigin}/#website`;
  const softwareId = `${cleanOrigin}/#software`;
  const breadcrumb = buildBreadcrumbList(cleanOrigin, meta);

  const organizationNode: Record<string, unknown> = {
    '@type': 'Organization',
    '@id': organizationId,
    name: 'Search Link Core',
    alternateName: ['BotVex API', 'BotVex AI', 'Search Link Core BotVex'],
    url: `${cleanOrigin}/search-link-core`,
    logo: {
      '@type': 'ImageObject',
      '@id': logoId,
      url: `${cleanOrigin}/favicon-512x512.png`,
      contentUrl: `${cleanOrigin}/favicon-512x512.png`,
      width: 512,
      height: 512,
      caption: 'Search Link Core and BotVex API Official Logo',
    },
    image: { '@id': logoId },
    description:
      'Technology company powering BotVex API and BotVex AI: automated visual catalog extraction, multi-agent AI indexing, WebP optimization, and clean REST JSON APIs for messaging bots.',
    brand: {
      '@type': 'Brand',
      name: 'BotVex API',
      logo: { '@id': logoId },
    },
    knowsAbout: [
      'API de imagen de WhatsApp',
      'API de catálogo visual',
      'BotVex Cloud API (WebP, R2, Audio, Text, Vision)',
      'WhatsApp & Telegram Voice Note Transcription API',
      'AI Vision Image Analysis REST API',
      'Conversational Text Generation API with Saved Instructions',
      'Visual Catalog REST API',
      'WebP Image Optimization',
      'Shopify & WooCommerce Catalog Extraction',
      'WhatsApp & Instagram Bot Automation',
      'n8n, Make & ManyChat HTTP Integrations',
      'OpenAPI 3.1.0 Schemas & Scoped No-Code Mini-Schemas',
      'Multi-Agent AI Vision Indexing',
      'Creem Merchant of Record Billing',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'support@botvexapi.com',
      availableLanguage: ['Spanish', 'English', 'Portuguese'],
    },
  };

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': websiteId,
    url: `${cleanOrigin}/`,
    name: 'BotVex API',
    alternateName: ['Search Link Core', 'BotVex Cloud API', 'API de catálogo e imagen de WhatsApp BotVex'],
    description: HOME_META.description,
    keywords: HOME_META.keywords?.join(', '),
    publisher: { '@id': organizationId },
    inLanguage: ['es', 'en', 'pt'],
  };

  const pricingOffers = buildPricingOffers(cleanOrigin);
  const softwareNode: Record<string, unknown> = {
    '@type': ['SoftwareApplication', 'WebApplication'],
    '@id': softwareId,
    name: 'BotVex API',
    alternateName: 'Search Link Core — BotVex API & Cloud API',
    applicationCategory: 'DeveloperApplication',
    applicationSubCategory: 'Visual Catalog REST API & Multimodal Cloud API (WebP, R2, Voice, Text, Vision)',
    operatingSystem: 'All (Web, REST JSON API, n8n, Make, Zapier, WhatsApp, Instagram, Telegram)',
    browserRequirements: 'Requires JavaScript for web studio; REST JSON API works with any HTTP client.',
    softwareVersion: '1.0',
    url: `${cleanOrigin}/`,
    image: `${cleanOrigin}/og/home.jpg`,
    screenshot: `${cleanOrigin}/og/home.jpg`,
    description: HOME_META.description,
    publisher: { '@id': organizationId },
    creator: { '@id': organizationId },
    featureList: [
      'API de catálogo: extracción automática desde Shopify, WooCommerce y URLs públicas a REST JSON',
      'Cloud API (sl_cloud_): compresión WebP al vuelo (mode: "binary") y CDN permanente en Cloudflare R2 (mode: "r2") desde el plan Gratuito',
      'Cloud API Audio (/api/v1/audio/transcribe): transcripción de notas de voz OGG/Opus, MP3, WAV y M4A de WhatsApp y Telegram',
      'Cloud API Texto (/api/v1/text/chat): generación de respuestas con Instrucciones de texto guardadas y failover multi-proveedor',
      'Cloud API Visión (/api/v1/vision/analyze): análisis visual por binario, base64, imageUrl o sourceKey > 4 MB con Instrucciones de visión persistentes',
      'Esquemas OpenAPI 3.1.0 y mini-esquemas modulares por función para ChatGPT Actions, n8n, Make, Zapier, ManyChat, Dify y Voiceflow',
      'Límites de tráfico, Quick Security HMAC-SHA256, protección sin sobrecargos HTTP 429 y Modo Agencia',
    ],
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice: '0',
      highPrice: '49',
      offerCount: pricingOffers.length,
      offers: pricingOffers,
    },
  };

  const graph: Array<Record<string, unknown>> = [organizationNode, websiteNode, breadcrumb];

  const routeKeywords =
    meta.keywords && meta.keywords.length > 0 ? meta.keywords.join(', ') : undefined;

  if (meta.canonicalPath === '/') {
    graph.push(
      {
        ...softwareNode,
        ...(routeKeywords ? { keywords: routeKeywords } : {}),
      },
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: meta.title,
        description: meta.description,
        ...(routeKeywords ? { keywords: routeKeywords } : {}),
        isPartOf: { '@id': websiteId },
        about: { '@id': softwareId },
        mainEntity: { '@id': softwareId },
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: fullImageUrl,
          width: 1200,
          height: 630,
        },
        breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
        inLanguage: 'es',
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        url: canonicalUrl,
        isPartOf: { '@id': `${canonicalUrl}#webpage` },
        mainEntity: [
          {
            '@type': 'Question',
            name: '¿Qué es BotVex API y para qué sirve?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'BotVex API (de Search Link Core) convierte cualquier URL de tienda (Shopify, WooCommerce, Tiendanube o sitio propio) o lote de fotos en una API de catálogo REST JSON optimizada en WebP e indexada con IA, lista para conectar con bots de WhatsApp, Instagram, Telegram, Messenger, Discord, n8n, Make y ManyChat.',
            },
          },
          {
            '@type': 'Question',
            name: '¿Cómo funciona BotVex Cloud API (WebP, R2, Voz, Texto y Visión)?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Con una sola clave sl_cloud_ (habilitada desde el Plan Gratuito a $0/mes con cuotas iniciales hasta Pro+ a $49/mes), Cloud API ofrece compresión WebP binaria y almacenamiento R2 (/api/v1/media/process), transcripción de notas de voz (/api/v1/audio/transcribe), chat de texto (/api/v1/text/chat) y análisis visual (/api/v1/vision/analyze) con Instrucciones persistentes de Texto y Visión y mini-esquemas OpenAPI 3.1.0 listos para n8n, Make y agentes de IA.',
            },
          },
          ...HOME_FAQ_ENTRIES.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        ],
      },
    );
  } else if (meta.canonicalPath === '/planes') {
    graph.push(softwareNode, {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      ...(routeKeywords ? { keywords: routeKeywords } : {}),
      isPartOf: { '@id': websiteId },
      mainEntity: { '@id': softwareId },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: fullImageUrl,
        width: 1200,
        height: 630,
      },
      breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
    });
  } else if (meta.canonicalPath === '/search-link-core') {
    graph.push({
      '@type': 'AboutPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      ...(routeKeywords ? { keywords: routeKeywords } : {}),
      isPartOf: { '@id': websiteId },
      mainEntity: { '@id': organizationId },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: fullImageUrl,
        width: 1200,
        height: 630,
      },
      breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
    });
  } else if (meta.canonicalPath === '/contactanos') {
    graph.push({
      '@type': 'ContactPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      ...(routeKeywords ? { keywords: routeKeywords } : {}),
      isPartOf: { '@id': websiteId },
      mainEntity: { '@id': organizationId },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: fullImageUrl,
        width: 1200,
        height: 630,
      },
      breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
    });
  } else if (meta.canonicalPath === '/manual-de-implementacion') {
    graph.push(
      softwareNode,
      {
        '@type': 'TechArticle',
        '@id': `${canonicalUrl}#article`,
        headline: meta.title,
        description: meta.description,
        ...(routeKeywords ? { keywords: routeKeywords } : {}),
        url: canonicalUrl,
        image: fullImageUrl,
        author: { '@id': organizationId },
        publisher: { '@id': organizationId },
        about: { '@id': softwareId },
        proficiencyLevel: 'Beginner to Enterprise',
        mainEntityOfPage: canonicalUrl,
      },
      {
        '@type': 'HowTo',
        '@id': `${canonicalUrl}#howto`,
        name: 'How to connect BotVex API to n8n, Make, ManyChat, WhatsApp & AI Agents',
        description:
          'Connect a visual catalog REST endpoint and OpenAPI 3.1.0 schema to messaging bots and No-Code workflows in four steps.',
        image: fullImageUrl,
        totalTime: 'PT5M',
        tool: [
          { '@type': 'HowToTool', name: 'BotVex API OpenAPI 3.1.0 Schema' },
          { '@type': 'HowToTool', name: 'n8n, Make, ManyChat or Custom AI Agent' },
        ],
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Extract or upload your product catalog',
            text: 'Paste your public storefront URL or upload JPG/PNG/WebP product photos to automatically convert and index them into 1024 px WebP assets.',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Copy your REST endpoint and API key',
            text: 'Retrieve your GET /api/v1/services/{slug} endpoint URL, private x-api-key header, or OpenAPI 3.1.0 JSON schema from Organization.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Connect to n8n, Make, ManyChat or GPT Actions',
            text: 'Import the OpenAPI 3.1.0 schema or paste your GET endpoint into your HTTP Request node with x-api-key or Bearer authentication.',
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Send live WebP product cards across channels',
            text: 'Return clean titles, categories, and fast CDN imagen_url links directly inside WhatsApp, Instagram, Telegram, Messenger, and Discord.',
          },
        ],
      },
    );
  } else if (meta.canonicalPath === '/documentacion-cloud-api') {
    graph.push(
      softwareNode,
      {
        '@type': 'TechArticle',
        '@id': `${canonicalUrl}#article`,
        headline: meta.title,
        description: meta.description,
        ...(routeKeywords ? { keywords: routeKeywords } : {}),
        url: canonicalUrl,
        image: fullImageUrl,
        author: { '@id': organizationId },
        publisher: { '@id': organizationId },
        about: { '@id': softwareId },
        proficiencyLevel: 'Beginner to Enterprise',
        mainEntityOfPage: canonicalUrl,
      },
      {
        '@type': 'HowTo',
        '@id': `${canonicalUrl}#howto`,
        name: 'How to integrate BotVex Cloud API (WebP, R2, Voice, Text & Vision)',
        description:
          'Generate one sl_cloud_ key, optionally save persistent Text and Vision instructions, and import scoped OpenAPI 3.1.0 mini-schemas into WhatsApp bots, n8n, Make, or Custom GPTs.',
        image: fullImageUrl,
        totalTime: 'PT5M',
        tool: [
          { '@type': 'HowToTool', name: 'sl_cloud_ API Key (x-cloud-api-key or Bearer)' },
          { '@type': 'HowToTool', name: 'BotVex Cloud API OpenAPI 3.1.0 ZIP & Mini-Schemas' },
        ],
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Generate your sl_cloud_ key',
            text: 'Open Account → Cloud API to generate your sl_cloud_ key (available from Free $0/mo through Pro+ $49/mo).',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Configure optional saved Text and Vision instructions',
            text: 'Save separate Text Instructions and Vision Instructions (up to 1,000 chars each) so your bot tone and visual inspection rules apply automatically.',
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Export a scoped OpenAPI 3.1.0 mini-schema',
            text: 'Download the single-capability or full-suite ZIP in Cloud API → No-code for Compression, R2 Cloud, Audio, Text, or Vision.',
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Send direct bytes, public imageUrl, or >4 MB upload-ticket requests',
            text: 'Call /api/v1/media/process, /api/v1/audio/transcribe, /api/v1/text/chat, or /api/v1/vision/analyze from WhatsApp bots, n8n, Make, or custom backends.',
          },
        ],
      },
    );
  } else if (PLAN_DOC_OFFERS[meta.canonicalPath]) {
    const planOffer = PLAN_DOC_OFFERS[meta.canonicalPath];
    graph.push(
      softwareNode,
      {
        '@type': 'TechArticle',
        '@id': `${canonicalUrl}#article`,
        headline: meta.title,
        description: meta.description,
        ...(routeKeywords ? { keywords: routeKeywords } : {}),
        url: canonicalUrl,
        image: fullImageUrl,
        author: { '@id': organizationId },
        publisher: { '@id': organizationId },
        about: {
          '@type': 'Offer',
          name: planOffer.name,
          price: planOffer.price,
          priceCurrency: 'USD',
          availability: 'https://schema.org/InStock',
          url: canonicalUrl,
          description: planOffer.description,
        },
        mainEntityOfPage: canonicalUrl,
      },
    );
  } else if (LEGAL_DOC_PATHS.has(meta.canonicalPath)) {
    graph.push({
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: meta.title,
      description: meta.description,
      ...(routeKeywords ? { keywords: routeKeywords } : {}),
      isPartOf: { '@id': websiteId },
      publisher: { '@id': organizationId },
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: fullImageUrl,
        width: 1200,
        height: 630,
      },
      breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
    });
  } else {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${canonicalUrl}#article`,
      headline: meta.title,
      description: meta.description,
      ...(routeKeywords ? { keywords: routeKeywords } : {}),
      url: canonicalUrl,
      image: fullImageUrl,
      author: { '@id': organizationId },
      publisher: { '@id': organizationId },
      about: { '@id': softwareId },
      mainEntityOfPage: canonicalUrl,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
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
  const jsonLd = buildRouteJsonLd(pathname, cleanOrigin);

  const escapedTitle = escapeHtmlText(meta.title);
  const escapedTitleAttr = escapeHtmlAttr(meta.title);
  const escapedDescAttr = escapeHtmlAttr(meta.description);
  const escapedUrlAttr = escapeHtmlAttr(fullUrl);
  const escapedImageAttr = escapeHtmlAttr(fullImageUrl);
  const escapedImageAltAttr = escapeHtmlAttr(meta.ogImageAlt);

  const isArticleRoute =
    meta.canonicalPath !== '/' &&
    meta.canonicalPath !== '/planes' &&
    meta.canonicalPath !== '/search-link-core' &&
    meta.canonicalPath !== '/banco-publico' &&
    meta.canonicalPath !== '/login' &&
    !LEGAL_DOC_PATHS.has(meta.canonicalPath);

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
      /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:type" content="${isArticleRoute ? 'article' : 'website'}" />`,
    )
    .replace(
      /<meta\s+name="twitter:card"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:card" content="summary_large_image" />`,
    );

  // Strip any existing dynamic SEO tags if present before re-injecting cleanly
  updated = updated
    .replace(/\s*<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:locale(?::alternate)?"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+property="og:image(?::[a-z_]+)?"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<meta\s+name="twitter:(?:title|description|image(?::alt)?)"\s+content="[^"]*"\s*\/?>/gi, '')
    .replace(/\s*<script\s+id="botvex-jsonld"[^>]*>[\s\S]*?<\/script>/gi, '');

  const jsonLdTag = jsonLd
    ? [
        `    <script id="botvex-jsonld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
      ]
    : [];

  const routeKeywordsAttr =
    meta.keywords && meta.keywords.length > 0
      ? escapeHtmlAttr(meta.keywords.join(', '))
      : null;

  const injectedTags = [
    `    <meta name="robots" content="${meta.robots}" />`,
    ...(routeKeywordsAttr
      ? [`    <meta name="keywords" content="${routeKeywordsAttr}" />`]
      : []),
    `    <link rel="canonical" href="${escapedUrlAttr}" />`,
    `    <meta property="og:site_name" content="BotVex API" />`,
    `    <meta property="og:locale" content="es_ES" />`,
    `    <meta property="og:locale:alternate" content="en_US" />`,
    `    <meta property="og:locale:alternate" content="pt_BR" />`,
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
    ...jsonLdTag,
  ].join('\n');

  if (updated.includes('</head>')) {
    updated = updated.replace('</head>', `${injectedTags}\n  </head>`);
  }

  // Inject unique, white-hat, crawlable semantic HTML for Googlebot & AI crawlers
  const prerenderHtml = buildPrerenderedBodyHtml(meta.canonicalPath, cleanOrigin);
  if (prerenderHtml) {
    const markedPrerender = `<!--botvex-prerender-start-->${prerenderHtml}<!--botvex-prerender-end-->`;
    const markerPattern =
      /<!--botvex-prerender-start-->[\s\S]*?<!--botvex-prerender-end-->/i;
    if (markerPattern.test(updated)) {
      updated = updated.replace(markerPattern, markedPrerender);
    } else if (updated.includes('<div id="root">')) {
      updated = updated.replace(
        /<div id="root">[\s\S]*?<\/div>(\s*<script\s+type="module")/i,
        `<div id="root">${markedPrerender}</div>$1`,
      );
    }
  }

  return updated;
}
