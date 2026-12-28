import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAppRoutePath,
  buildCloudApiNoCodePath,
  CLOUD_API_IMAGES_PATH,
  CLOUD_API_INSTRUCTIONS_PATH,
  CLOUD_API_NO_CODE_PATH,
  CLOUD_API_PATH,
  CLOUD_API_STORAGE_PATH,
  cloudApiRouteKindFromSubView,
  cloudApiSubViewFromRouteKind,
  isCloudApiRouteKind,
  isProtectedAppRoute,
  parseAppRoute,
} from './appRoutes.ts';

test('parses and builds all five canonical Cloud API routes', () => {
  const cases = [
    { path: CLOUD_API_PATH, kind: 'cloud-api', subView: 'key' },
    { path: CLOUD_API_STORAGE_PATH, kind: 'cloud-api-storage', subView: 'storage' },
    { path: CLOUD_API_IMAGES_PATH, kind: 'cloud-api-images', subView: 'images' },
    { path: CLOUD_API_NO_CODE_PATH, kind: 'cloud-api-no-code', subView: 'no-code' },
    {
      path: CLOUD_API_INSTRUCTIONS_PATH,
      kind: 'cloud-api-instructions',
      subView: 'instructions',
    },
  ] as const;

  for (const item of cases) {
    const parsed = parseAppRoute(item.path);
    assert.deepEqual(parsed, { kind: item.kind });
    assert.equal(buildAppRoutePath(parsed), item.path);
    assert.equal(isProtectedAppRoute(parsed), true);
    assert.equal(isCloudApiRouteKind(item.kind), true);
    assert.equal(cloudApiSubViewFromRouteKind(item.kind), item.subView);
    assert.equal(cloudApiRouteKindFromSubView(item.subView), item.kind);
  }
});

test('resolves ES/EN/PT aliases for Cloud API sub-routes', () => {
  assert.deepEqual(parseAppRoute('/api-cloud'), { kind: 'cloud-api' });
  assert.deepEqual(parseAppRoute('/cloud-api/storage/'), {
    kind: 'cloud-api-storage',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/armazenamento'), {
    kind: 'cloud-api-storage',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/images'), {
    kind: 'cloud-api-images',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/imagens'), {
    kind: 'cloud-api-images',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/esquema'), {
    kind: 'cloud-api-no-code',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/schema'), {
    kind: 'cloud-api-no-code',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/instructions'), {
    kind: 'cloud-api-instructions',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/instrucoes'), {
    kind: 'cloud-api-instructions',
  });
  assert.equal(isCloudApiRouteKind('organization'), false);
});

test('parses and builds scoped Cloud API No-code mini-schema routes', () => {
  assert.equal(buildCloudApiNoCodePath('all'), '/cloud-api/no-code');
  assert.equal(buildCloudApiNoCodePath(undefined), '/cloud-api/no-code');
  assert.equal(buildCloudApiNoCodePath('compress'), '/cloud-api/no-code/compresion');
  assert.equal(buildCloudApiNoCodePath('cloud'), '/cloud-api/no-code/nube');
  assert.equal(buildCloudApiNoCodePath('audio'), '/cloud-api/no-code/voz');
  assert.equal(buildCloudApiNoCodePath('text'), '/cloud-api/no-code/texto');
  assert.equal(buildCloudApiNoCodePath('vision'), '/cloud-api/no-code/vision');

  assert.deepEqual(parseAppRoute('/cloud-api/no-code/compresion'), {
    kind: 'cloud-api-no-code',
    scope: 'compress',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/compressao'), {
    kind: 'cloud-api-no-code',
    scope: 'compress',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/esquema/nube'), {
    kind: 'cloud-api-no-code',
    scope: 'cloud',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/schema/cloud'), {
    kind: 'cloud-api-no-code',
    scope: 'cloud',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/voz'), {
    kind: 'cloud-api-no-code',
    scope: 'audio',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/audio'), {
    kind: 'cloud-api-no-code',
    scope: 'audio',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/texto'), {
    kind: 'cloud-api-no-code',
    scope: 'text',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/text'), {
    kind: 'cloud-api-no-code',
    scope: 'text',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/vision'), {
    kind: 'cloud-api-no-code',
    scope: 'vision',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/visao'), {
    kind: 'cloud-api-no-code',
    scope: 'vision',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/analisis-vision'), {
    kind: 'cloud-api-no-code',
    scope: 'vision',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/todos'), {
    kind: 'cloud-api-no-code',
  });
  assert.deepEqual(parseAppRoute('/cloud-api/no-code/all'), {
    kind: 'cloud-api-no-code',
  });

  assert.equal(
    buildAppRoutePath({ kind: 'cloud-api-no-code', scope: 'compress' }),
    '/cloud-api/no-code/compresion',
  );
  assert.equal(
    buildAppRoutePath({ kind: 'cloud-api-no-code', scope: 'all' }),
    '/cloud-api/no-code',
  );
});

test('resolves Cloud API Documentation canonical path and aliases without colliding with /cloud-api', () => {
  for (const path of [
    '/documentacion-cloud-api',
    '/documentacion-de-cloud-api',
    '/cloud-api-documentation',
    '/cloud-api-docs',
    '/documentacao-cloud-api',
    '/documentacao-de-cloud-api',
  ]) {
    const parsed = parseAppRoute(path);
    assert.deepEqual(parsed, { kind: 'doc', docId: 'cloud-api-doc' });
    assert.equal(buildAppRoutePath(parsed), '/documentacion-cloud-api');
  }
  assert.deepEqual(parseAppRoute('/cloud-api'), { kind: 'cloud-api' });
});

