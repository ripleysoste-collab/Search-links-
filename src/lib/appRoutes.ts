import type { LegalDocId } from '../components/LegalDocumentPage';
import type { PlanCardId } from '../components/PlanCard';
import type { CloudApiSchemaScope } from './cloudApiSchema';

export const PRIVACY_POLICY_PATH = '/politicas-de-privacidad';
export const TERMS_AND_CONDITIONS_PATH = '/terminos-y-condiciones';
export const CONTENT_POLICY_PATH = '/politicas-de-contenido';
export const COOKIE_POLICY_PATH = '/politicas-de-cookies';
export const REFUND_POLICY_PATH = '/politicas-de-reembolso';
export const AGENCY_MODE_PATH = '/modo-agencia';
export const AGENCY_GUIDE_PATH = '/cosas-a-tener-en-cuenta-modo-agencia';
export const AGENCY_LIABILITY_PATH = '/responsabilidad-modo-agencia';
export const INTELLECTUAL_PROPERTY_PATH = '/propiedad-intelectual-y-responsabilidad';
export const TRAFFIC_DOC_PATH = '/documentacion-trafico';
export const IMAGE_EDIT_DOC_PATH = '/documentacion-edicion-de-imagenes';
export const CATALOG_EXTRACTION_DOC_PATH = '/documentacion-extraccion-de-catalogo';
export const IMPLEMENTATION_GUIDE_DOC_PATH = '/manual-de-implementacion';
export const CLOUD_API_DOC_PATH = '/documentacion-cloud-api';
export const SUBSCRIPTIONS_DOC_PATH = '/documentacion-suscripciones';
export const CUSTOMER_PAYMENTS_DOC_PATH = '/documentacion-pagos-y-clientes';
export const CONTACT_PATH = '/contactanos';
export const COMPANY_DOC_PATH = '/search-link-core';
export const PLAN_FREE_DOC_PATH = '/documentacion-plan-gratuito';
export const PLAN_PLUS_DOC_PATH = '/documentacion-plan-plus';
export const PLAN_PLUS_MAX_DOC_PATH = '/documentacion-plan-plus-max';
export const PLAN_PRO_DOC_PATH = '/documentacion-plan-pro';
export const PLAN_PRO_MAX_DOC_PATH = '/documentacion-plan-pro-max';
export const IMAGE_BANK_PATH = '/banco-publico';
export const PLANS_PATH = '/planes';
export const PLAN_DETAIL_PATHS: Record<PlanCardId, string> = {
  free: '/planes/gratuito',
  plus: '/planes/plus',
  plusMax: '/planes/plus-max',
  pro: '/planes/pro',
  proMax: '/planes/pro-max',
};
export const DASHBOARD_PATH = '/dashboard';

export const LOGIN_PATH = '/login';
export const NOTIFICATIONS_PATH = '/notificaciones';
export const GOOGLE_ACCOUNT_PATH = '/cuenta-google';
export const ADVANCED_SETTINGS_PATH = '/ajustes-avanzados';
export const ORGANIZATION_PATH = '/organizacion';
export const QUOTA_PATH = '/cuota';
export const INSTRUCTIONS_PATH = '/instrucciones';
const INSTRUCTIONS_ALIASES = new Set([
  INSTRUCTIONS_PATH,
  '/instructions',
  '/instrucoes',
]);
export const CONNECT_SERVER_PATH = '/conectar-servidor';
export const SYNC_SECRET_PATH = '/clave-secreta';
export const LANGUAGE_PATH = '/idioma';
export const STORE_PATH = '/mi-tienda';
export const SCHEMA_PATH = '/esquema';
export const VIEW_API_PATH = '/ver-api';
export const TEST_ENDPOINT_PATH = '/probar-endpoint';
export const TRAFFIC_PATH = '/trafico';
export const TRAFFIC_LIMIT_PATH = '/limitar';
export const TRAFFIC_SECURITY_PATH = '/seguridad';
export const TRAFFIC_FILTER_PATH = '/filtrar';
export const TRAFFIC_SUSPEND_PATH = '/suspender';
export const SERVICE_IMAGES_PATH = '/imagenes';
export const SERVICE_EDIT_PATH = '/edicion';
export const SEARCH_IA_PATH = '/search-ia';

export const CLOUD_API_PATH = '/cloud-api';
export const CLOUD_API_STORAGE_PATH = '/cloud-api/almacenamiento';
export const CLOUD_API_IMAGES_PATH = '/cloud-api/imagenes';
export const CLOUD_API_NO_CODE_PATH = '/cloud-api/no-code';
export const CLOUD_API_INSTRUCTIONS_PATH = '/cloud-api/instrucciones';

export type CloudApiSubView =
  | 'key'
  | 'storage'
  | 'images'
  | 'no-code'
  | 'instructions';

export type CloudApiRouteKind =
  | 'cloud-api'
  | 'cloud-api-storage'
  | 'cloud-api-images'
  | 'cloud-api-no-code'
  | 'cloud-api-instructions';

const CLOUD_API_ALIASES = new Set([CLOUD_API_PATH, '/api-cloud']);
const CLOUD_API_STORAGE_ALIASES = new Set([
  CLOUD_API_STORAGE_PATH,
  '/cloud-api/storage',
  '/cloud-api/armazenamento',
]);
const CLOUD_API_IMAGES_ALIASES = new Set([
  CLOUD_API_IMAGES_PATH,
  '/cloud-api/images',
  '/cloud-api/imagens',
]);
const CLOUD_API_NO_CODE_ALIASES = new Set([
  CLOUD_API_NO_CODE_PATH,
  '/cloud-api/esquema',
  '/cloud-api/schema',
]);
const CLOUD_API_NO_CODE_SCOPE_SEGMENT_MAP: Record<string, CloudApiSchemaScope> = {
  compresion: 'compress',
  compress: 'compress',
  compressao: 'compress',
  nube: 'cloud',
  cloud: 'cloud',
  nuvem: 'cloud',
  r2: 'cloud',
  subida: 'cloud',
  voz: 'audio',
  audio: 'audio',
  voice: 'audio',
  texto: 'text',
  text: 'text',
  vision: 'vision',
  visao: 'vision',
  'analisis-vision': 'vision',
  todos: 'all',
  all: 'all',
};
const CLOUD_API_NO_CODE_SCOPE_CANONICAL_SEGMENT: Record<
  Exclude<CloudApiSchemaScope, 'all'>,
  string
> = {
  compress: 'compresion',
  cloud: 'nube',
  audio: 'voz',
  text: 'texto',
  vision: 'vision',
};
export function buildCloudApiNoCodePath(scope?: CloudApiSchemaScope): string {
  if (!scope || scope === 'all') {
    return CLOUD_API_NO_CODE_PATH;
  }
  return `${CLOUD_API_NO_CODE_PATH}/${CLOUD_API_NO_CODE_SCOPE_CANONICAL_SEGMENT[scope]}`;
}
const CLOUD_API_INSTRUCTIONS_ALIASES = new Set([
  CLOUD_API_INSTRUCTIONS_PATH,
  '/cloud-api/instructions',
  '/cloud-api/instrucoes',
]);

export function isCloudApiRouteKind(kind: string): kind is CloudApiRouteKind {
  return (
    kind === 'cloud-api' ||
    kind === 'cloud-api-storage' ||
    kind === 'cloud-api-images' ||
    kind === 'cloud-api-no-code' ||
    kind === 'cloud-api-instructions'
  );
}

export function cloudApiSubViewFromRouteKind(
  kind: CloudApiRouteKind,
): CloudApiSubView {
  if (kind === 'cloud-api-storage') return 'storage';
  if (kind === 'cloud-api-images') return 'images';
  if (kind === 'cloud-api-no-code') return 'no-code';
  if (kind === 'cloud-api-instructions') return 'instructions';
  return 'key';
}

export function cloudApiRouteKindFromSubView(
  subView: CloudApiSubView,
): CloudApiRouteKind {
  if (subView === 'storage') return 'cloud-api-storage';
  if (subView === 'images') return 'cloud-api-images';
  if (subView === 'no-code') return 'cloud-api-no-code';
  if (subView === 'instructions') return 'cloud-api-instructions';
  return 'cloud-api';
}

export type TrafficFilterPeriod = 'minute' | 'hour' | 'day' | 'total';

export type AppRoute =
  | { kind: 'home' }
  | { kind: 'dashboard' }
  | { kind: 'not-found' }
  | { kind: 'api-endpoint'; slug: string }
  | { kind: 'login' }
  | { kind: 'plans' }
  | { kind: 'plan-detail'; planId: PlanCardId }
  | { kind: 'image-bank' }
  | { kind: 'doc'; docId: LegalDocId }
  | { kind: 'notifications' }
  | { kind: 'google-account' }
  | { kind: 'advanced-settings' }
  | { kind: 'organization' }
  | { kind: 'quota' }
  | { kind: 'instructions' }
  | { kind: 'connect-server' }
  | { kind: 'sync-secret' }
  | { kind: 'language' }
  | { kind: 'store'; slug?: string }
  | { kind: 'schema'; slug?: string }
  | { kind: 'api-key'; slug?: string }
  | { kind: 'endpoint-test'; slug?: string }
  | { kind: 'traffic'; slug?: string }
  | { kind: 'traffic-limit'; slug?: string }
  | { kind: 'traffic-security'; slug?: string }
  | { kind: 'traffic-filter'; period: TrafficFilterPeriod; slug?: string }
  | { kind: 'traffic-suspend'; slug?: string }
  | { kind: 'service-images'; slug?: string }
  | { kind: 'service-edit'; slug?: string }
  | { kind: 'search-ia'; slug?: string }
  | { kind: 'cloud-api' }
  | { kind: 'cloud-api-storage' }
  | { kind: 'cloud-api-images' }
  | { kind: 'cloud-api-no-code'; scope?: CloudApiSchemaScope }
  | { kind: 'cloud-api-instructions' };

const PRIVACY_POLICY_ALIASES = new Set([
  '/politicas-de-privacidad',
  '/politica-de-privacidad',
  '/privacidad',
  '/privacy',
  '/privacidade',
  '/politicas-de-privacidade',
]);

const TERMS_ALIASES = new Set([
  '/terminos-y-condiciones',
  '/terminos',
  '/terms-and-conditions',
  '/terms',
  '/termos-e-condicoes',
  '/termos',
]);

const CONTENT_POLICY_ALIASES = new Set([
  '/politicas-de-contenido',
  '/politica-de-contenido',
  '/content-policies',
  '/content-policy',
  '/politicas-de-conteudo',
  '/politica-de-conteudo',
]);

const COOKIE_POLICY_ALIASES = new Set([
  '/politicas-de-cookies',
  '/politica-de-cookies',
  '/cookie-policies',
  '/cookie-policy',
  '/cookies',
]);

const REFUND_POLICY_ALIASES = new Set([
  '/politicas-de-reembolso',
  '/politica-de-reembolso',
  '/reembolsos',
  '/reembolso',
  '/refund-policy',
  '/refund-policies',
  '/refunds',
  '/refund',
]);

const AGENCY_MODE_ALIASES = new Set([
  '/modo-agencia',
  '/modo-desarrollador',
  '/agency-mode',
  '/developer-mode',
  '/modo-agencia-desarrollo',
]);

const AGENCY_GUIDE_ALIASES = new Set([
  '/cosas-a-tener-en-cuenta-modo-agencia',
  '/guia-modo-agencia',
  '/informacion-modo-agencia',
  '/agency-guide',
  '/agency-mode-guide',
  '/things-to-keep-in-mind-agency-mode',
  '/o-que-considerar-modo-agencia',
]);

const AGENCY_LIABILITY_ALIASES = new Set([
  '/responsabilidad-modo-agencia',
  '/responsabilidad-agencia',
  '/propiedad-modo-agencia',
  '/agency-liability',
  '/agency-mode-liability',
  '/responsabilidade-modo-agencia',
]);

const INTELLECTUAL_PROPERTY_ALIASES = new Set([
  '/propiedad-intelectual-y-responsabilidad',
  '/propiedad-intelectual',
  '/limites-y-responsabilidad',
  '/responsabilidad',
  '/intellectual-property',
  '/intellectual-property-and-liability',
  '/liability',
  '/dmca',
  '/propriedade-intelectual-e-responsabilidade',
  '/propriedade-intelectual',
  '/responsabilidade',
]);

const TRAFFIC_DOC_ALIASES = new Set([
  '/documentacion-trafico',
  '/documentacion-de-trafico',
  '/guia-trafico',
  '/guia-de-trafico',
  '/traffic-documentation',
  '/traffic-docs',
  '/traffic-guide',
  '/documentacao-de-trafego',
  '/documentacao-trafego',
  '/guia-trafego',
]);

const IMAGE_EDIT_DOC_ALIASES = new Set([
  '/documentacion-edicion-de-imagenes',
  '/documentacion-ediciones-de-imagenes',
  '/documentacion-edicion',
  '/documentacion-de-edicion',
  '/image-editing-documentation',
  '/image-edit-documentation',
  '/documentacao-edicao-de-imagens',
  '/documentacao-de-edicao-de-imagens',
]);

const CATALOG_EXTRACTION_DOC_ALIASES = new Set([
  '/extraccion-de-catalogo',
  '/extraccion-de-catalogos',
  '/catalog-extraction',
  '/extracao-de-catalogo',
  '/extracao-de-catalogos',
  '/documentacion-extraccion-de-catalogo',
  '/documentacion-almacenamiento-y-url',
  '/documentacion-extraccion',
  '/documentacion-pegar-url',
  '/documentacion-subir-almacenamiento',
  '/catalog-extraction-documentation',
  '/storage-and-url-documentation',
  '/storage-first-documentation',
  '/documentacao-extracao-de-catalogo',
  '/documentacao-armazenamento-e-url',
]);

const IMPLEMENTATION_GUIDE_DOC_ALIASES = new Set([
  '/manual-de-implementacion',
  '/guia-de-implementacion',
  '/implementacion-no-code',
  '/no-code',
  '/n8n',
  '/make',
  '/manychat',
  '/documentacion-implementacion',
  '/implementation-guide',
  '/implementation-manual',
  '/no-code-guide',
  '/manual-de-implementacao',
  '/guia-de-implementacao',
  '/implementacao',
]);

const CLOUD_API_DOC_ALIASES = new Set([
  '/documentacion-cloud-api',
  '/documentacion-de-cloud-api',
  '/cloud-api-documentation',
  '/cloud-api-docs',
  '/documentacao-cloud-api',
  '/documentacao-de-cloud-api',
]);

const SUBSCRIPTIONS_DOC_ALIASES = new Set([
  '/documentacion-suscripciones',
  '/documentacion-de-suscripciones',
  '/documentacion-planes',
  '/documentacion-de-planes',
  '/subscriptions-documentation',
  '/subscription-documentation',
  '/documentacao-assinaturas',
  '/documentacao-de-assinaturas',
]);

const CUSTOMER_PAYMENTS_DOC_ALIASES = new Set([
  '/documentacion-pagos-y-clientes',
  '/documentacion-de-pagos-y-clientes',
  '/pagos-y-clientes',
  '/documentacion-clientes-y-pagos',
  '/customer-payments-documentation',
  '/customer-and-payments-documentation',
  '/payments-and-customers',
  '/documentacao-pagamentos-e-clientes',
  '/documentacao-de-pagamentos-e-clientes',
]);

const PLAN_FREE_DOC_ALIASES = new Set([
  '/documentacion-plan-gratuito',
  '/documentacion-de-plan-gratuito',
  '/documentacion-del-plan-gratuito',
  '/free-plan-documentation',
  '/documentacao-plano-gratuito',
  '/documentacao-do-plano-gratuito',
]);

const PLAN_PLUS_DOC_ALIASES = new Set([
  '/documentacion-plan-plus',
  '/documentacion-de-plan-plus',
  '/documentacion-del-plan-plus',
  '/plus-plan-documentation',
  '/documentacao-plano-plus',
  '/documentacao-do-plano-plus',
]);

const PLAN_PLUS_MAX_DOC_ALIASES = new Set([
  '/documentacion-plan-plus-max',
  '/documentacion-plan-plus-plus',
  '/documentacion-plan-plus+',
  '/documentacion-de-plan-plus-max',
  '/documentacion-de-plan-plus+',
  '/plus-max-plan-documentation',
  '/plus-plus-plan-documentation',
  '/documentacao-plano-plus-max',
  '/documentacao-do-plano-plus+',
]);

const PLAN_PRO_DOC_ALIASES = new Set([
  '/documentacion-plan-pro',
  '/documentacion-de-plan-pro',
  '/documentacion-del-plan-pro',
  '/pro-plan-documentation',
  '/documentacao-plano-pro',
  '/documentacao-do-plano-pro',
]);

const PLAN_PRO_MAX_DOC_ALIASES = new Set([
  '/documentacion-plan-pro-max',
  '/documentacion-plan-pro-plus',
  '/documentacion-plan-pro+',
  '/documentacion-de-plan-pro-max',
  '/documentacion-de-plan-pro+',
  '/pro-max-plan-documentation',
  '/pro-plus-plan-documentation',
  '/documentacao-plano-pro-max',
  '/documentacao-do-plano-pro+',
]);

const COMPANY_DOC_ALIASES = new Set([
  '/search-link-core',
  '/sobre-search-link-core',
  '/empresa',
  '/empresa-oficial',
  '/company',
  '/about-search-link-core',
  '/sobre-a-search-link-core',
]);

const CONTACT_ALIASES = new Set([
  '/contactanos',
  '/contacto',
  '/soporte',
  '/ayuda',
  '/centro-de-ayuda',
  '/contact',
  '/contact-us',
  '/support',
  '/help',
  '/contato',
  '/fale-conosco',
  '/suporte',
  '/ajuda',
]);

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

const PLAN_DETAIL_ALIAS_MAP: Record<string, PlanCardId> = {
  '/planes/gratuito': 'free',
  '/planes/gratis': 'free',
  '/planes/free': 'free',
  '/plan/gratuito': 'free',
  '/plan/free': 'free',
  '/plans/free': 'free',
  '/planos/gratuito': 'free',

  '/planes/plus': 'plus',
  '/plan/plus': 'plus',
  '/plans/plus': 'plus',
  '/planos/plus': 'plus',

  '/planes/plus-max': 'plusMax',
  '/planes/plus+': 'plusMax',
  '/planes/plus-plus': 'plusMax',
  '/plan/plus-max': 'plusMax',
  '/plan/plus+': 'plusMax',
  '/plans/plus-max': 'plusMax',
  '/plans/plus+': 'plusMax',
  '/planos/plus-max': 'plusMax',
  '/planos/plus+': 'plusMax',

  '/planes/pro': 'pro',
  '/plan/pro': 'pro',
  '/plans/pro': 'pro',
  '/planos/pro': 'pro',

  '/planes/pro-max': 'proMax',
  '/planes/pro+': 'proMax',
  '/planes/pro-plus': 'proMax',
  '/plan/pro-max': 'proMax',
  '/plan/pro+': 'proMax',
  '/plans/pro-max': 'proMax',
  '/plans/pro+': 'proMax',
  '/planos/pro-max': 'proMax',
  '/planos/pro+': 'proMax',
};

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '').replace(/%2b/gi, '+');
  return trimmed ? trimmed.toLowerCase() : '/';
}

export function isImageBankPathname(pathname: string): boolean {
  return normalizePathname(pathname) === IMAGE_BANK_PATH;
}

export function resolvePlansRouteFromPathname(pathname: string): boolean {
  return PLANS_ALIASES.has(normalizePathname(pathname));
}

export function resolvePlanDetailRouteFromPathname(
  pathname: string,
): PlanCardId | null {
  return PLAN_DETAIL_ALIAS_MAP[normalizePathname(pathname)] ?? null;
}

export function getCanonicalPlanDetailPath(planId: PlanCardId): string {
  return PLAN_DETAIL_PATHS[planId];
}

export function isAuthCallbackPathname(pathname: string): boolean {
  return normalizePathname(pathname) === '/auth/callback';
}

export function resolveLegalDocRouteFromPathname(pathname: string): LegalDocId | null {
  const normalized = normalizePathname(pathname);
  if (PRIVACY_POLICY_ALIASES.has(normalized)) return 'privacy';
  if (TERMS_ALIASES.has(normalized)) return 'terms';
  if (CONTENT_POLICY_ALIASES.has(normalized)) return 'content';
  if (COOKIE_POLICY_ALIASES.has(normalized)) return 'cookies';
  if (REFUND_POLICY_ALIASES.has(normalized)) return 'refund';
  if (AGENCY_MODE_ALIASES.has(normalized)) return 'agency';
  if (AGENCY_GUIDE_ALIASES.has(normalized)) return 'agency-guide';
  if (AGENCY_LIABILITY_ALIASES.has(normalized)) return 'agency-liability';
  if (INTELLECTUAL_PROPERTY_ALIASES.has(normalized)) return 'liability';
  if (TRAFFIC_DOC_ALIASES.has(normalized)) return 'traffic';
  if (IMAGE_EDIT_DOC_ALIASES.has(normalized)) return 'image-edit';
  if (CATALOG_EXTRACTION_DOC_ALIASES.has(normalized)) return 'catalog-extraction';
  if (IMPLEMENTATION_GUIDE_DOC_ALIASES.has(normalized)) return 'implementation-guide';
  if (CLOUD_API_DOC_ALIASES.has(normalized)) return 'cloud-api-doc';
  if (SUBSCRIPTIONS_DOC_ALIASES.has(normalized)) return 'subscriptions';
  if (CUSTOMER_PAYMENTS_DOC_ALIASES.has(normalized)) return 'customer-payments';
  if (COMPANY_DOC_ALIASES.has(normalized)) return 'company';
  if (CONTACT_ALIASES.has(normalized)) return 'contact';
  if (PLAN_FREE_DOC_ALIASES.has(normalized)) return 'plan-free';
  if (PLAN_PLUS_MAX_DOC_ALIASES.has(normalized)) return 'plan-plus-max';
  if (PLAN_PLUS_DOC_ALIASES.has(normalized)) return 'plan-plus';
  if (PLAN_PRO_MAX_DOC_ALIASES.has(normalized)) return 'plan-pro-max';
  if (PLAN_PRO_DOC_ALIASES.has(normalized)) return 'plan-pro';
  return null;
}

export function getCanonicalLegalDocPath(docId: LegalDocId): string {
  if (docId === 'contact') return CONTACT_PATH;
  if (docId === 'terms') return TERMS_AND_CONDITIONS_PATH;
  if (docId === 'content') return CONTENT_POLICY_PATH;
  if (docId === 'cookies') return COOKIE_POLICY_PATH;
  if (docId === 'refund') return REFUND_POLICY_PATH;
  if (docId === 'agency') return AGENCY_MODE_PATH;
  if (docId === 'agency-guide') return AGENCY_GUIDE_PATH;
  if (docId === 'agency-liability') return AGENCY_LIABILITY_PATH;
  if (docId === 'liability') return INTELLECTUAL_PROPERTY_PATH;
  if (docId === 'traffic') return TRAFFIC_DOC_PATH;
  if (docId === 'image-edit') return IMAGE_EDIT_DOC_PATH;
  if (docId === 'catalog-extraction') return CATALOG_EXTRACTION_DOC_PATH;
  if (docId === 'implementation-guide') return IMPLEMENTATION_GUIDE_DOC_PATH;
  if (docId === 'cloud-api-doc') return CLOUD_API_DOC_PATH;
  if (docId === 'subscriptions') return SUBSCRIPTIONS_DOC_PATH;
  if (docId === 'customer-payments') return CUSTOMER_PAYMENTS_DOC_PATH;
  if (docId === 'company') return COMPANY_DOC_PATH;
  if (docId === 'plan-free') return PLAN_FREE_DOC_PATH;
  if (docId === 'plan-plus') return PLAN_PLUS_DOC_PATH;
  if (docId === 'plan-plus-max') return PLAN_PLUS_MAX_DOC_PATH;
  if (docId === 'plan-pro') return PLAN_PRO_DOC_PATH;
  if (docId === 'plan-pro-max') return PLAN_PRO_MAX_DOC_PATH;
  return PRIVACY_POLICY_PATH;
}

function decodeSlugSegment(segment: string | undefined): string | undefined {
  if (!segment) return undefined;
  try {
    const clean = decodeURIComponent(segment).trim();
    return clean || undefined;
  } catch {
    return segment.trim() || undefined;
  }
}

const FILTER_PERIOD_SEGMENT_TO_PERIOD: Record<string, TrafficFilterPeriod> = {
  minuto: 'minute',
  'por-minuto': 'minute',
  minute: 'minute',
  hora: 'hour',
  'por-hora': 'hour',
  hour: 'hour',
  dia: 'day',
  'por-dia': 'day',
  day: 'day',
  total: 'total',
  'en-total': 'total',
};

const FILTER_PERIOD_TO_CANONICAL_SEGMENT: Record<TrafficFilterPeriod, string> = {
  minute: 'minuto',
  hour: 'hora',
  day: 'dia',
  total: 'total',
};

function parseSingleSlug(
  normalized: string,
  basePath: string,
): { matched: true; slug?: string } | { matched: false } {
  if (normalized === basePath) {
    return { matched: true };
  }
  if (!normalized.startsWith(`${basePath}/`)) {
    return { matched: false };
  }
  const rest = normalized.slice(basePath.length).replace(/^\/+/, '');
  const segments = rest ? rest.split('/').filter(Boolean) : [];
  if (segments.length !== 1) {
    return { matched: false };
  }
  return { matched: true, slug: decodeSlugSegment(segments[0]) };
}

export function parseAppRoute(pathname: string): AppRoute {
  const normalized = normalizePathname(pathname);

  if (normalized === '/' || isAuthCallbackPathname(normalized)) {
    return { kind: 'home' };
  }

  if (normalized.startsWith('/api/v1/services/')) {
    const rest = normalized.slice('/api/v1/services/'.length).replace(/^\/+/, '');
    const segments = rest ? rest.split('/').filter(Boolean) : [];
    const decodedSlug = segments.length === 1 ? decodeSlugSegment(segments[0]) : undefined;
    if (decodedSlug) {
      return { kind: 'api-endpoint', slug: decodedSlug };
    }
    return { kind: 'not-found' };
  }

  const docId = resolveLegalDocRouteFromPathname(normalized);
  if (docId) return { kind: 'doc', docId };

  const planDetailId = resolvePlanDetailRouteFromPathname(normalized);
  if (planDetailId) return { kind: 'plan-detail', planId: planDetailId };

  if (PLANS_ALIASES.has(normalized)) return { kind: 'plans' };
  if (normalized === DASHBOARD_PATH) return { kind: 'dashboard' };
  if (normalized === LOGIN_PATH) return { kind: 'login' };
  if (normalized === IMAGE_BANK_PATH) return { kind: 'image-bank' };
  if (normalized === NOTIFICATIONS_PATH) return { kind: 'notifications' };
  if (normalized === GOOGLE_ACCOUNT_PATH) return { kind: 'google-account' };
  if (normalized === ADVANCED_SETTINGS_PATH) return { kind: 'advanced-settings' };
  if (normalized === ORGANIZATION_PATH) return { kind: 'organization' };
  if (normalized === QUOTA_PATH) return { kind: 'quota' };
  if (INSTRUCTIONS_ALIASES.has(normalized)) return { kind: 'instructions' };
  if (normalized === CONNECT_SERVER_PATH) return { kind: 'connect-server' };
  if (normalized === SYNC_SECRET_PATH) return { kind: 'sync-secret' };
  if (normalized === LANGUAGE_PATH) return { kind: 'language' };
  if (CLOUD_API_ALIASES.has(normalized)) return { kind: 'cloud-api' };
  if (CLOUD_API_STORAGE_ALIASES.has(normalized)) return { kind: 'cloud-api-storage' };
  if (CLOUD_API_IMAGES_ALIASES.has(normalized)) return { kind: 'cloud-api-images' };
  if (CLOUD_API_NO_CODE_ALIASES.has(normalized)) return { kind: 'cloud-api-no-code' };
  for (const base of CLOUD_API_NO_CODE_ALIASES) {
    if (normalized.startsWith(`${base}/`)) {
      const rest = normalized.slice(base.length).replace(/^\/+/, '');
      const segments = rest ? rest.split('/').filter(Boolean) : [];
      if (segments.length === 1) {
        const mappedScope =
          CLOUD_API_NO_CODE_SCOPE_SEGMENT_MAP[segments[0].toLowerCase()];
        if (mappedScope) {
          return mappedScope === 'all'
            ? { kind: 'cloud-api-no-code' }
            : { kind: 'cloud-api-no-code', scope: mappedScope };
        }
      }
      return { kind: 'not-found' };
    }
  }
  if (CLOUD_API_INSTRUCTIONS_ALIASES.has(normalized)) {
    return { kind: 'cloud-api-instructions' };
  }

  const storeMatch = parseSingleSlug(normalized, STORE_PATH);
  if (storeMatch.matched) return { kind: 'store', slug: storeMatch.slug };

  const schemaMatch = parseSingleSlug(normalized, SCHEMA_PATH);
  if (schemaMatch.matched) return { kind: 'schema', slug: schemaMatch.slug };

  const apiKeyMatch = parseSingleSlug(normalized, VIEW_API_PATH);
  if (apiKeyMatch.matched) return { kind: 'api-key', slug: apiKeyMatch.slug };

  const endpointTestMatch = parseSingleSlug(normalized, TEST_ENDPOINT_PATH);
  if (endpointTestMatch.matched) {
    return { kind: 'endpoint-test', slug: endpointTestMatch.slug };
  }

  const trafficMatch = parseSingleSlug(normalized, TRAFFIC_PATH);
  if (trafficMatch.matched) return { kind: 'traffic', slug: trafficMatch.slug };

  const trafficLimitMatch = parseSingleSlug(normalized, TRAFFIC_LIMIT_PATH);
  if (trafficLimitMatch.matched) {
    return { kind: 'traffic-limit', slug: trafficLimitMatch.slug };
  }

  const trafficSecurityMatch = parseSingleSlug(normalized, TRAFFIC_SECURITY_PATH);
  if (trafficSecurityMatch.matched) {
    return { kind: 'traffic-security', slug: trafficSecurityMatch.slug };
  }

  if (
    normalized === TRAFFIC_FILTER_PATH ||
    normalized.startsWith(`${TRAFFIC_FILTER_PATH}/`)
  ) {
    const rest = normalized.slice(TRAFFIC_FILTER_PATH.length).replace(/^\/+/, '');
    const segments = rest ? rest.split('/').filter(Boolean) : [];
    if (segments.length > 2) {
      return { kind: 'not-found' };
    }
    const firstDecoded = decodeSlugSegment(segments[0]);
    const matchedPeriod = firstDecoded
      ? FILTER_PERIOD_SEGMENT_TO_PERIOD[firstDecoded.toLowerCase()]
      : undefined;

    if (matchedPeriod) {
      return {
        kind: 'traffic-filter',
        period: matchedPeriod,
        slug: decodeSlugSegment(segments[1]),
      };
    }

    if (segments.length <= 1) {
      return {
        kind: 'traffic-filter',
        period: 'minute',
        slug: firstDecoded,
      };
    }

    return { kind: 'not-found' };
  }

  const trafficSuspendMatch = parseSingleSlug(normalized, TRAFFIC_SUSPEND_PATH);
  if (trafficSuspendMatch.matched) {
    return { kind: 'traffic-suspend', slug: trafficSuspendMatch.slug };
  }

  const serviceImagesMatch = parseSingleSlug(normalized, SERVICE_IMAGES_PATH);
  if (serviceImagesMatch.matched) {
    return { kind: 'service-images', slug: serviceImagesMatch.slug };
  }

  const serviceEditMatch = parseSingleSlug(normalized, SERVICE_EDIT_PATH);
  if (serviceEditMatch.matched) {
    return { kind: 'service-edit', slug: serviceEditMatch.slug };
  }

  const searchIaMatch = parseSingleSlug(normalized, SEARCH_IA_PATH);
  if (searchIaMatch.matched) {
    return { kind: 'search-ia', slug: searchIaMatch.slug };
  }

  const botvexIaMatch = parseSingleSlug(normalized, '/botvex-assistant');
  if (botvexIaMatch.matched) {
    return { kind: 'search-ia', slug: botvexIaMatch.slug };
  }

  return { kind: 'not-found' };
}

export function buildAppRoutePath(route: AppRoute): string {
  switch (route.kind) {
    case 'home':
    case 'not-found':
      return '/';
    case 'dashboard':
      return DASHBOARD_PATH;
    case 'api-endpoint':
      return `/api/v1/services/${encodeURIComponent(route.slug)}`;
    case 'login':
      return LOGIN_PATH;
    case 'plans':
      return PLANS_PATH;
    case 'plan-detail':
      return getCanonicalPlanDetailPath(route.planId);
    case 'image-bank':
      return IMAGE_BANK_PATH;
    case 'doc':
      return getCanonicalLegalDocPath(route.docId);
    case 'notifications':
      return NOTIFICATIONS_PATH;
    case 'google-account':
      return GOOGLE_ACCOUNT_PATH;
    case 'advanced-settings':
      return ADVANCED_SETTINGS_PATH;
    case 'organization':
      return ORGANIZATION_PATH;
    case 'quota':
      return QUOTA_PATH;
    case 'instructions':
      return INSTRUCTIONS_PATH;
    case 'connect-server':
      return CONNECT_SERVER_PATH;
    case 'sync-secret':
      return SYNC_SECRET_PATH;
    case 'language':
      return LANGUAGE_PATH;
    case 'store':
      return route.slug
        ? `${STORE_PATH}/${encodeURIComponent(route.slug)}`
        : STORE_PATH;
    case 'schema':
      return route.slug
        ? `${SCHEMA_PATH}/${encodeURIComponent(route.slug)}`
        : SCHEMA_PATH;
    case 'api-key':
      return route.slug
        ? `${VIEW_API_PATH}/${encodeURIComponent(route.slug)}`
        : VIEW_API_PATH;
    case 'endpoint-test':
      return route.slug
        ? `${TEST_ENDPOINT_PATH}/${encodeURIComponent(route.slug)}`
        : TEST_ENDPOINT_PATH;
    case 'traffic':
      return route.slug
        ? `${TRAFFIC_PATH}/${encodeURIComponent(route.slug)}`
        : TRAFFIC_PATH;
    case 'traffic-limit':
      return route.slug
        ? `${TRAFFIC_LIMIT_PATH}/${encodeURIComponent(route.slug)}`
        : TRAFFIC_LIMIT_PATH;
    case 'traffic-security':
      return route.slug
        ? `${TRAFFIC_SECURITY_PATH}/${encodeURIComponent(route.slug)}`
        : TRAFFIC_SECURITY_PATH;
    case 'traffic-filter': {
      const periodSeg = FILTER_PERIOD_TO_CANONICAL_SEGMENT[route.period];
      return route.slug
        ? `${TRAFFIC_FILTER_PATH}/${periodSeg}/${encodeURIComponent(route.slug)}`
        : `${TRAFFIC_FILTER_PATH}/${periodSeg}`;
    }
    case 'traffic-suspend':
      return route.slug
        ? `${TRAFFIC_SUSPEND_PATH}/${encodeURIComponent(route.slug)}`
        : TRAFFIC_SUSPEND_PATH;
    case 'service-images':
      return route.slug
        ? `${SERVICE_IMAGES_PATH}/${encodeURIComponent(route.slug)}`
        : SERVICE_IMAGES_PATH;
    case 'service-edit':
      return route.slug
        ? `${SERVICE_EDIT_PATH}/${encodeURIComponent(route.slug)}`
        : SERVICE_EDIT_PATH;
    case 'search-ia':
      return route.slug
        ? `${SEARCH_IA_PATH}/${encodeURIComponent(route.slug)}`
        : SEARCH_IA_PATH;
    case 'cloud-api':
      return CLOUD_API_PATH;
    case 'cloud-api-storage':
      return CLOUD_API_STORAGE_PATH;
    case 'cloud-api-images':
      return CLOUD_API_IMAGES_PATH;
    case 'cloud-api-no-code':
      return buildCloudApiNoCodePath(route.scope);
    case 'cloud-api-instructions':
      return CLOUD_API_INSTRUCTIONS_PATH;
  }
}

export function isProtectedAppRoute(route: AppRoute): boolean {
  return (
    route.kind === 'notifications' ||
    route.kind === 'google-account' ||
    route.kind === 'advanced-settings' ||
    route.kind === 'organization' ||
    route.kind === 'quota' ||
    route.kind === 'instructions' ||
    route.kind === 'connect-server' ||
    route.kind === 'sync-secret' ||
    route.kind === 'language' ||
    route.kind === 'store' ||
    route.kind === 'schema' ||
    route.kind === 'api-key' ||
    route.kind === 'endpoint-test' ||
    route.kind === 'traffic' ||
    route.kind === 'traffic-limit' ||
    route.kind === 'traffic-security' ||
    route.kind === 'traffic-filter' ||
    route.kind === 'traffic-suspend' ||
    route.kind === 'service-images' ||
    route.kind === 'service-edit' ||
    route.kind === 'search-ia' ||
    isCloudApiRouteKind(route.kind)
  );
}
