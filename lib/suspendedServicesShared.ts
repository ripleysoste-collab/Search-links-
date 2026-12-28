export type SuspendedTargetType = 'platform' | 'route';

export interface SuspendedServiceEntry {
  targetKey: string;
  targetType: SuspendedTargetType;
  displayPath: string;
  originalInput: string;
  routeKind: string;
  createdAt: string | null;
}

export type ParseSuspendTargetResult =
  | {
      ok: true;
      targetKey: string;
      targetType: SuspendedTargetType;
      displayPath: string;
      originalInput: string;
      routeKind: string;
    }
  | {
      ok: false;
      error: string;
    };

function normalizePath(pathname: string): string {
  const clean = String(pathname ?? '')
    .trim()
    .replace(/%2b/gi, '+')
    .replace(/\/+$/, '');
  return clean ? clean.toLowerCase() : '/';
}

const DOC_EXACT_PATHS = new Set([
  // Privacy
  '/politicas-de-privacidad',
  '/politica-de-privacidad',
  '/privacidad',
  '/privacy',
  '/privacidade',
  '/politicas-de-privacidade',
  // Terms
  '/terminos-y-condiciones',
  '/terminos',
  '/terms-and-conditions',
  '/terms',
  '/termos-e-condicoes',
  '/termos',
  // Content policy
  '/politicas-de-contenido',
  '/politica-de-contenido',
  '/content-policies',
  '/content-policy',
  '/politicas-de-conteudo',
  '/politica-de-conteudo',
  // Cookies
  '/politicas-de-cookies',
  '/politica-de-cookies',
  '/cookie-policies',
  '/cookie-policy',
  '/cookies',
  // Refund policy
  '/politicas-de-reembolso',
  '/politica-de-reembolso',
  '/reembolsos',
  '/reembolso',
  '/refund-policy',
  '/refund-policies',
  '/refunds',
  '/refund',
  // Agency mode docs
  '/modo-agencia',
  '/modo-desarrollador',
  '/agency-mode',
  '/developer-mode',
  '/modo-agencia-desarrollo',
  '/cosas-a-tener-en-cuenta-modo-agencia',
  '/guia-modo-agencia',
  '/informacion-modo-agencia',
  '/agency-guide',
  '/agency-mode-guide',
  '/things-to-keep-in-mind-agency-mode',
  '/o-que-considerar-modo-agencia',
  '/responsabilidad-modo-agencia',
  '/responsabilidad-agencia',
  '/propiedad-modo-agencia',
  '/agency-liability',
  '/agency-mode-liability',
  '/responsabilidade-modo-agencia',
  // Intellectual property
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
  // Traffic doc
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
  // Image edit doc
  '/documentacion-edicion-de-imagenes',
  '/documentacion-ediciones-de-imagenes',
  '/documentacion-edicion',
  '/documentacion-de-edicion',
  '/image-editing-documentation',
  '/image-edit-documentation',
  '/documentacao-edicao-de-imagens',
  '/documentacao-de-edicao-de-imagens',
  // Catalog extraction doc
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
  // Implementation guide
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
  // Cloud API documentation
  '/documentacion-cloud-api',
  '/documentacion-de-cloud-api',
  '/cloud-api-documentation',
  '/cloud-api-docs',
  '/documentacao-cloud-api',
  '/documentacao-de-cloud-api',
  // Subscriptions & payments docs
  '/documentacion-suscripciones',
  '/documentacion-de-suscripciones',
  '/documentacion-planes',
  '/documentacion-de-planes',
  '/subscriptions-documentation',
  '/subscription-documentation',
  '/documentacao-assinaturas',
  '/documentacao-de-assinaturas',
  '/documentacion-pagos-y-clientes',
  '/documentacion-de-pagos-y-clientes',
  '/pagos-y-clientes',
  '/documentacion-clientes-y-pagos',
  '/customer-payments-documentation',
  '/customer-and-payments-documentation',
  '/payments-and-customers',
  '/documentacao-pagamentos-e-clientes',
  '/documentacao-de-pagamentos-e-clientes',
  // Plan docs
  '/documentacion-plan-gratuito',
  '/documentacion-de-plan-gratuito',
  '/documentacion-del-plan-gratuito',
  '/free-plan-documentation',
  '/documentacao-plano-gratuito',
  '/documentacao-do-plano-gratuito',
  '/documentacion-plan-plus',
  '/documentacion-de-plan-plus',
  '/documentacion-del-plan-plus',
  '/plus-plan-documentation',
  '/documentacao-plano-plus',
  '/documentacao-do-plano-plus',
  '/documentacion-plan-plus-max',
  '/documentacion-plan-plus-plus',
  '/documentacion-plan-plus+',
  '/documentacion-de-plan-plus-max',
  '/documentacion-de-plan-plus+',
  '/plus-max-plan-documentation',
  '/plus-plus-plan-documentation',
  '/documentacao-plano-plus-max',
  '/documentacao-do-plano-plus+',
  '/documentacion-plan-pro',
  '/documentacion-de-plan-pro',
  '/documentacion-del-plan-pro',
  '/pro-plan-documentation',
  '/documentacao-plano-pro',
  '/documentacao-do-plano-pro',
  '/documentacion-plan-pro-max',
  '/documentacion-plan-pro-plus',
  '/documentacion-plan-pro+',
  '/documentacion-de-plan-pro-max',
  '/documentacion-de-plan-pro+',
  '/pro-max-plan-documentation',
  '/pro-plus-plan-documentation',
  '/documentacao-plano-pro-max',
  '/documentacao-do-plano-pro+',
  // Company doc
  '/search-link-core',
  '/sobre-search-link-core',
  '/empresa',
  '/empresa-oficial',
  '/company',
  '/about-search-link-core',
  '/sobre-a-search-link-core',
  // Support / contact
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

const PLAN_DETAIL_ALIAS_TO_CANONICAL: Record<string, string> = {
  '/planes/gratuito': '/planes/gratuito',
  '/planes/gratis': '/planes/gratuito',
  '/planes/free': '/planes/gratuito',
  '/plan/gratuito': '/planes/gratuito',
  '/plan/free': '/planes/gratuito',
  '/plans/free': '/planes/gratuito',
  '/planos/gratuito': '/planes/gratuito',
  '/planes/plus': '/planes/plus',
  '/plan/plus': '/planes/plus',
  '/plans/plus': '/planes/plus',
  '/planos/plus': '/planes/plus',
  '/planes/plus-max': '/planes/plus-max',
  '/planes/plus+': '/planes/plus-max',
  '/planes/plus-plus': '/planes/plus-max',
  '/plan/plus-max': '/planes/plus-max',
  '/plan/plus+': '/planes/plus-max',
  '/plans/plus-max': '/planes/plus-max',
  '/plans/plus+': '/planes/plus-max',
  '/planos/plus-max': '/planes/plus-max',
  '/planos/plus+': '/planes/plus-max',
  '/planes/pro': '/planes/pro',
  '/plan/pro': '/planes/pro',
  '/plans/pro': '/planes/pro',
  '/planos/pro': '/planes/pro',
  '/planes/pro-max': '/planes/pro-max',
  '/planes/pro+': '/planes/pro-max',
  '/planes/pro-plus': '/planes/pro-max',
  '/plan/pro-max': '/planes/pro-max',
  '/plan/pro+': '/planes/pro-max',
  '/plans/pro-max': '/planes/pro-max',
  '/plans/pro+': '/planes/pro-max',
  '/planos/pro-max': '/planes/pro-max',
  '/planos/pro+': '/planes/pro-max',
};

const EXACT_UI_PATHS: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/login': 'login',
  '/banco-publico': 'image-bank',
  '/notificaciones': 'notifications',
  '/cuenta-google': 'google-account',
  '/ajustes-avanzados': 'advanced-settings',
  '/organizacion': 'organization',
  '/cuota': 'quota',
  '/conectar-servidor': 'connect-server',
  '/clave-secreta': 'sync-secret',
  '/idioma': 'language',
};

const SLUGGED_UI_ROUTES: Array<{ base: string; kind: string; aliasBases?: string[] }> = [
  { base: '/mi-tienda', kind: 'store' },
  { base: '/esquema', kind: 'schema' },
  { base: '/ver-api', kind: 'api-key' },
  { base: '/probar-endpoint', kind: 'endpoint-test' },
  { base: '/trafico', kind: 'traffic' },
  { base: '/limitar', kind: 'traffic-limit' },
  { base: '/seguridad', kind: 'traffic-security' },
  { base: '/suspender', kind: 'traffic-suspend' },
  { base: '/imagenes', kind: 'service-images' },
  { base: '/edicion', kind: 'service-edit' },
  { base: '/search-ia', kind: 'search-ia', aliasBases: ['/botvex-assistant'] },
];

const TRAFFIC_FILTER_PERIOD_CANONICAL: Record<string, string> = {
  minuto: 'minuto',
  'por-minuto': 'minuto',
  minute: 'minuto',
  hora: 'hora',
  'por-hora': 'hora',
  hour: 'hora',
  dia: 'dia',
  'por-dia': 'dia',
  day: 'dia',
  total: 'total',
  'en-total': 'total',
};

export function isDocumentationPathname(pathname: string): boolean {
  const normalized = normalizePath(pathname);
  return DOC_EXACT_PATHS.has(normalized);
}

interface ResolvedKnownRoute {
  type: 'platform' | 'doc' | 'ui' | 'api' | 'unknown';
  canonicalPath: string;
  routeKind: string;
}

export function resolveKnownPathname(pathname: string): ResolvedKnownRoute {
  const normalized = normalizePath(pathname);

  if (normalized === '/' || normalized === '/auth/callback') {
    return {
      type: normalized === '/' ? 'platform' : 'ui',
      canonicalPath: normalized === '/' ? '/' : '/login',
      routeKind: normalized === '/' ? 'platform' : 'login',
    };
  }

  if (normalized.startsWith('/api/')) {
    return {
      type: 'api',
      canonicalPath: normalized,
      routeKind: 'api',
    };
  }

  if (isDocumentationPathname(normalized)) {
    return {
      type: 'doc',
      canonicalPath: normalized,
      routeKind: 'doc',
    };
  }

  const planDetailCanonical = PLAN_DETAIL_ALIAS_TO_CANONICAL[normalized];
  if (planDetailCanonical) {
    return {
      type: 'ui',
      canonicalPath: planDetailCanonical,
      routeKind: 'plan-detail',
    };
  }

  if (PLANS_ALIASES.has(normalized)) {
    return {
      type: 'ui',
      canonicalPath: '/planes',
      routeKind: 'plans',
    };
  }

  const exactKind = EXACT_UI_PATHS[normalized];
  if (exactKind) {
    return {
      type: 'ui',
      canonicalPath: normalized,
      routeKind: exactKind,
    };
  }

  if (normalized === '/filtrar') {
    return {
      type: 'ui',
      canonicalPath: '/filtrar',
      routeKind: 'traffic-filter',
    };
  }

  if (normalized.startsWith('/filtrar/')) {
    const rest = normalized.slice('/filtrar'.length).replace(/^\/+/, '');
    const segments = rest ? rest.split('/').filter(Boolean) : [];
    if (segments.length > 2) {
      return { type: 'unknown', canonicalPath: normalized, routeKind: 'not-found' };
    }
    const first = segments[0] || '';
    const canonicalPeriod = TRAFFIC_FILTER_PERIOD_CANONICAL[first];
    if (canonicalPeriod) {
      const slugSeg = segments[1] ? `/${segments[1]}` : '';
      return {
        type: 'ui',
        canonicalPath: `/filtrar/${canonicalPeriod}${slugSeg}`,
        routeKind: 'traffic-filter',
      };
    }
    if (segments.length === 1) {
      return {
        type: 'ui',
        canonicalPath: `/filtrar/minuto/${segments[0]}`,
        routeKind: 'traffic-filter',
      };
    }
    return { type: 'unknown', canonicalPath: normalized, routeKind: 'not-found' };
  }

  for (const spec of SLUGGED_UI_ROUTES) {
    const bases = [spec.base, ...(spec.aliasBases ?? [])];
    for (const candidateBase of bases) {
      if (normalized === candidateBase) {
        return {
          type: 'ui',
          canonicalPath: spec.base,
          routeKind: spec.kind,
        };
      }
      if (normalized.startsWith(`${candidateBase}/`)) {
        const rest = normalized.slice(candidateBase.length).replace(/^\/+/, '');
        const segments = rest ? rest.split('/').filter(Boolean) : [];
        if (segments.length === 1) {
          return {
            type: 'ui',
            canonicalPath: `${spec.base}/${segments[0]}`,
            routeKind: spec.kind,
          };
        }
        return { type: 'unknown', canonicalPath: normalized, routeKind: 'not-found' };
      }
    }
  }

  return { type: 'unknown', canonicalPath: normalized, routeKind: 'not-found' };
}

function extractPathnameFromUserInput(rawInput: string): { ok: true; pathname: string } | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Ingresa la URL o ruta que deseas suspender.' };
  }
  if (trimmed.length > 512 || /[\r\n\u0000-\u001f\u007f]/.test(trimmed)) {
    return { ok: false, error: 'Formato de URL inválido.' };
  }
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { ok: false, error: 'Esquema de URL no permitido.' };
  }

  // Full URL with scheme
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return { ok: true, pathname: normalizePath(parsed.pathname) };
    } catch {
      return { ok: false, error: 'Ingresa una URL válida.' };
    }
  }

  // Starts with "/" -> treat directly as pathname (strip query/hash cleanly)
  if (trimmed.startsWith('/')) {
    const cleanPath = trimmed.split(/[?#]/)[0] || '/';
    return { ok: true, pathname: normalizePath(cleanPath) };
  }

  // Strip query/hash before inspecting bare domain vs path
  const withoutQuery = trimmed.split(/[?#]/)[0] || '';
  const slashIndex = withoutQuery.indexOf('/');
  const firstSegment = slashIndex === -1 ? withoutQuery : withoutQuery.slice(0, slashIndex);

  // Bare domain or localhost:port (e.g. "botvexapi.com", "botvexapi.com/planes", "localhost:3000/organizacion")
  if (
    firstSegment.includes('.') ||
    /^localhost(:\d+)?$/i.test(firstSegment) ||
    firstSegment.includes(':')
  ) {
    try {
      const parsed = new URL(`https://${trimmed}`);
      return { ok: true, pathname: normalizePath(parsed.pathname) };
    } catch {
      return { ok: false, error: 'Ingresa una URL válida.' };
    }
  }

  // Bare route word like "planes", "organizacion", "dashboard", "login"
  return { ok: true, pathname: normalizePath(`/${withoutQuery}`) };
}

export function parseSuspendTargetInput(rawInput: string): ParseSuspendTargetResult {
  const extracted = extractPathnameFromUserInput(rawInput);
  if (!extracted.ok) {
    return extracted;
  }

  const resolved = resolveKnownPathname(extracted.pathname);

  if (resolved.type === 'doc') {
    return {
      ok: false,
      error: 'Las rutas de documentación no se pueden suspender.',
    };
  }

  if (resolved.type === 'api') {
    return {
      ok: false,
      error: 'Las rutas de API se gestionan desde las herramientas del servicio, no aquí.',
    };
  }

  if (resolved.type === 'unknown') {
    return {
      ok: false,
      error:
        'Ruta no reconocida. Ingresa una ruta válida de la plataforma o solo el dominio para suspender toda la plataforma.',
    };
  }

  if (resolved.type === 'platform') {
    return {
      ok: true,
      targetKey: 'platform:*',
      targetType: 'platform',
      displayPath: '/',
      originalInput: rawInput.trim(),
      routeKind: 'platform',
    };
  }

  return {
    ok: true,
    targetKey: `route:${resolved.canonicalPath}`,
    targetType: 'route',
    displayPath: resolved.canonicalPath,
    originalInput: rawInput.trim(),
    routeKind: resolved.routeKind,
  };
}

export function matchSuspendedRoute(
  pathname: string,
  entries: readonly SuspendedServiceEntry[],
): SuspendedServiceEntry | null {
  if (!entries || entries.length === 0) return null;

  const resolved = resolveKnownPathname(pathname);

  // Documentation routes are ALWAYS excluded from suspension — even on full-platform suspension.
  if (resolved.type === 'doc') {
    return null;
  }

  const platformEntry = entries.find((item) => item.targetType === 'platform');
  if (platformEntry) {
    return platformEntry;
  }

  if (resolved.type !== 'ui') {
    return null;
  }

  const currentPath = resolved.canonicalPath;

  for (const item of entries) {
    if (!item || item.targetType !== 'route' || typeof item.displayPath !== 'string') continue;
    const suspendedPath = normalizePath(item.displayPath);
    if (currentPath === suspendedPath) {
      return item;
    }
    if (currentPath.startsWith(`${suspendedPath}/`)) {
      return item;
    }
  }

  return null;
}
