import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAppRoutePath,
  parseAppRoute,
  PLANS_PATH,
  ORGANIZATION_PATH,
  QUOTA_PATH,
  DASHBOARD_PATH,
  LOGIN_PATH,
  PRIVACY_POLICY_PATH,
  TRAFFIC_DOC_PATH,
  CATALOG_EXTRACTION_DOC_PATH,
  CONTACT_PATH,
} from '../src/lib/appRoutes';
import {
  matchSuspendedRoute,
  parseSuspendTargetInput,
  type SuspendedServiceEntry,
} from './suspendedServicesShared';

function entryFromInput(raw: string): SuspendedServiceEntry {
  const parsed = parseSuspendTargetInput(raw);
  if (!parsed.ok) {
    assert.fail(`Expected ${raw} to parse cleanly: ${parsed.error}`);
  }
  return {
    targetKey: parsed.targetKey,
    targetType: parsed.targetType,
    displayPath: parsed.displayPath,
    originalInput: parsed.originalInput,
    routeKind: parsed.routeKind,
    createdAt: '2026-12-19T15:00:00.000Z',
  };
}

test('bare domain or "/" maps to full-platform suspension', () => {
  for (const raw of [
    '/',
    'https://botvexapi.com',
    'https://botvexapi.com/',
    'botvexapi.com',
    'http://localhost:3000/',
  ]) {
    const res = parseSuspendTargetInput(raw);
    assert.equal(res.ok, true, `Failed on ${raw}`);
    if (res.ok) {
      assert.equal(res.targetType, 'platform');
      assert.equal(res.targetKey, 'platform:*');
      assert.equal(res.displayPath, '/');
    }
  }
});

test('recognizes UI routes from full URLs, paths, bare names, and aliases', () => {
  const cases: Array<[string, string]> = [
    ['https://botvexapi.com/organizacion', ORGANIZATION_PATH],
    ['/cuota', QUOTA_PATH],
    ['planes', PLANS_PATH],
    ['/plans', PLANS_PATH],
    ['/planes/pro+', '/planes/pro-max'],
    ['/dashboard', DASHBOARD_PATH],
    ['https://botvexapi.com/login', LOGIN_PATH],
    ['/notificaciones', '/notificaciones'],
    ['/idioma', '/idioma'],
    ['/mi-tienda/fastbite', '/mi-tienda/fastbite'],
    ['/filtrar', '/filtrar'],
  ];

  for (const [input, expectedPath] of cases) {
    const res = parseSuspendTargetInput(input);
    assert.equal(res.ok, true, `Expected valid UI route for ${input}`);
    if (res.ok) {
      assert.equal(res.targetType, 'route');
      assert.equal(res.displayPath, expectedPath);
      assert.equal(res.targetKey, `route:${expectedPath}`);
    }
  }
});

test('blocks all documentation and contact routes from suspension', () => {
  const docInputs = [
    PRIVACY_POLICY_PATH,
    'https://botvexapi.com/terminos-y-condiciones',
    TRAFFIC_DOC_PATH,
    CATALOG_EXTRACTION_DOC_PATH,
    CONTACT_PATH,
    '/documentacion-plan-pro',
    '/manual-de-implementacion',
    '/documentacion-cloud-api',
    '/cloud-api-documentation',
    '/politicas-de-reembolso',
    '/privacy',
    '/n8n',
  ];

  for (const raw of docInputs) {
    const res = parseSuspendTargetInput(raw);
    assert.equal(res.ok, false, `Doc route ${raw} must be blocked`);
    if (!res.ok) {
      assert.match(res.error, /documentaci[oó]n/i);
    }
  }
});

test('rejects unknown routes and API endpoints', () => {
  for (const bad of [
    '',
    '   ',
    '/no-existe-esta-ruta',
    'https://botvexapi.com/ruta-inventada',
    '/api/v1/services/demo',
    'javascript:alert(1)',
  ]) {
    const res = parseSuspendTargetInput(bad);
    assert.equal(res.ok, false, `Expected rejection for ${bad}`);
  }
});

test('matchSuspendedRoute matches exact routes, aliases, subroutes, and spares documentation even on platform pause', () => {
  const list = [entryFromInput('/planes'), entryFromInput('/mi-tienda')];

  assert.equal(matchSuspendedRoute('/plans', list)?.displayPath, '/planes');
  assert.equal(matchSuspendedRoute('/planes/pro', list)?.displayPath, '/planes');
  assert.equal(matchSuspendedRoute('/mi-tienda/demo', list)?.displayPath, '/mi-tienda');
  assert.equal(matchSuspendedRoute('/organizacion', list), null);
  assert.equal(matchSuspendedRoute('/', list), null);

  // Full platform pause covers '/', '/organizacion', '/dashboard', etc., NEVER documentation
  const platformList = [entryFromInput('https://botvexapi.com')];
  assert.equal(matchSuspendedRoute('/', platformList)?.targetType, 'platform');
  assert.equal(matchSuspendedRoute('/organizacion', platformList)?.targetType, 'platform');
  assert.equal(matchSuspendedRoute('/dashboard', platformList)?.targetType, 'platform');
  assert.equal(matchSuspendedRoute('/politicas-de-privacidad', platformList), null);
  assert.equal(matchSuspendedRoute('/manual-de-implementacion', platformList), null);
});

test('route definitions stay aligned with src/lib/appRoutes.ts canonical routes', () => {
  const sampleUiRoutes = [
    '/dashboard',
    '/login',
    '/planes',
    '/planes/gratuito',
    '/planes/plus',
    '/planes/plus-max',
    '/planes/pro',
    '/planes/pro-max',
    '/banco-publico',
    '/notificaciones',
    '/cuenta-google',
    '/ajustes-avanzados',
    '/organizacion',
    '/cuota',
    '/conectar-servidor',
    '/clave-secreta',
    '/idioma',
    '/mi-tienda',
    '/esquema',
    '/ver-api',
    '/probar-endpoint',
    '/trafico',
    '/limitar',
    '/seguridad',
    '/filtrar',
    '/suspender',
    '/imagenes',
    '/edicion',
    '/search-ia',
  ];

  for (const path of sampleUiRoutes) {
    const appParsed = parseAppRoute(path);
    assert.notEqual(appParsed.kind, 'not-found', `appRoutes should recognize ${path}`);
    assert.notEqual(appParsed.kind, 'doc', `appRoutes should not treat ${path} as doc`);
    const canonicalFromApp = buildAppRoutePath(appParsed);
    const suspendParsed = parseSuspendTargetInput(canonicalFromApp);
    assert.equal(suspendParsed.ok, true, `suspendedServicesShared must accept ${canonicalFromApp}`);
  }
});
