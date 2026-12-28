import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCloudApiOpenApiSchemaJson,
  buildCloudApiOpenApiSchemaObject,
  buildCloudApiSchemaBundleFiles,
} from './cloudApiSchema.ts';

function collectRefs(node: unknown, refs: string[] = []): string[] {
  if (!node || typeof node !== 'object') return refs;
  if (Array.isArray(node)) {
    for (const item of node) collectRefs(item, refs);
    return refs;
  }
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (k === '$ref' && typeof v === 'string') {
      refs.push(v);
    } else {
      collectRefs(v, refs);
    }
  }
  return refs;
}

test('Cloud API OpenAPI 3.1.0 schema parses cleanly and resolves every $ref', () => {
  const raw = buildCloudApiOpenApiSchemaJson({
    serverOrigin: 'https://botvexapi.com',
  });
  const parsed = JSON.parse(raw) as {
    openapi: string;
    servers: Array<{ url: string }>;
    paths: Record<string, unknown>;
    components: {
      securitySchemes: Record<string, unknown>;
      schemas: Record<string, unknown>;
    };
  };

  assert.equal(parsed.openapi, '3.1.0');
  assert.equal(parsed.servers[0]?.url, 'https://botvexapi.com');

  assert.ok(parsed.paths['/api/v1/media/process']);
  assert.ok(parsed.paths['/api/v1/media/upload-ticket']);
  assert.ok(parsed.paths['/api/v1/media/image']);
  assert.ok(parsed.paths['/api/v1/media/status']);
  assert.ok(parsed.paths['/api/v1/audio/transcribe']);
  assert.ok(parsed.paths['/api/v1/audio/upload-ticket']);
  assert.ok(parsed.paths['/api/v1/audio/status']);

  assert.ok(parsed.components.securitySchemes.CloudApiKeyAuth);
  assert.ok(parsed.components.securitySchemes.BearerAuth);

  const refs = collectRefs(parsed);
  assert.ok(refs.length > 0);
  for (const ref of refs) {
    assert.ok(ref.startsWith('#/components/schemas/'), `Unexpected ref ${ref}`);
    const schemaName = ref.replace('#/components/schemas/', '');
    assert.ok(
      parsed.components.schemas[schemaName],
      `Missing component schema for ${schemaName}`,
    );
  }
});

test('Cloud API OpenAPI 3.1.0 schema includes audio endpoints globally and omits them when includeAudio is false', () => {
  const withoutAudio = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
    includeAudio: false,
    includeText: false,
    includeVision: false,
  }) as {
    info: { version: string };
    paths: Record<string, unknown>;
  };
  assert.equal(withoutAudio.info.version, '1.0.0');
  assert.equal(withoutAudio.paths['/api/v1/audio/transcribe'], undefined);
  assert.equal(withoutAudio.paths['/api/v1/audio/upload-ticket'], undefined);
  assert.equal(withoutAudio.paths['/api/v1/audio/status'], undefined);

  const parsed = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
    includeText: false,
    includeVision: false,
  }) as {
    openapi: string;
    info: { version: string; description: string };
    paths: Record<string, unknown>;
    components: {
      schemas: Record<string, unknown>;
    };
  };

  assert.equal(parsed.openapi, '3.1.0');
  assert.equal(parsed.info.version, '1.1.0');
  assert.ok(!parsed.info.description.toLowerCase().includes('vista previa admin'));
  assert.ok(parsed.paths['/api/v1/audio/transcribe']);
  assert.ok(parsed.paths['/api/v1/audio/upload-ticket']);
  assert.ok(parsed.paths['/api/v1/audio/status']);

  const refs = collectRefs(parsed);
  for (const ref of refs) {
    assert.ok(ref.startsWith('#/components/schemas/'), `Unexpected ref ${ref}`);
    const schemaName = ref.replace('#/components/schemas/', '');
    assert.ok(
      parsed.components.schemas[schemaName],
      `Missing component schema for ${schemaName}`,
    );
  }

  const bundleEs = buildCloudApiSchemaBundleFiles({
    serverOrigin: 'https://botvexapi.com',
    locale: 'es',
    includeText: false,
    includeVision: false,
  });
  const config = JSON.parse(bundleEs[1].content) as {
    version: string;
    workflows: Record<string, unknown>;
  };
  assert.equal(config.version, '1.1');
  assert.ok(config.workflows['7_transcribe_audio_multipart']);
  assert.ok(config.workflows['8_transcribe_audio_base64_json']);
  assert.ok(config.workflows['9_large_audio_over_4mb_two_steps']);
  assert.ok(config.workflows['10_audio_health_status']);
  assert.ok(bundleEs[2].content.includes('/api/v1/audio/transcribe'));
});

test('Cloud API No-code ZIP bundle exports valid OpenAPI JSON, config JSON, and localized README', () => {
  const filesEs = buildCloudApiSchemaBundleFiles({
    serverOrigin: 'https://example.run.app',
    locale: 'es',
  });
  const filesEn = buildCloudApiSchemaBundleFiles({
    serverOrigin: 'https://example.run.app',
    locale: 'en',
  });
  const filesPt = buildCloudApiSchemaBundleFiles({
    serverOrigin: 'https://example.run.app',
    locale: 'pt',
  });

  assert.deepEqual(
    filesEs.map((f) => f.name),
    ['openapi-botvex-cloud-api.json', 'cloud-api-nocode-config.json', 'README.txt'],
  );

  const openApi = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://example.run.app',
  });
  assert.equal(
    JSON.stringify(openApi, null, 2),
    filesEs[0].content,
  );

  const config = JSON.parse(filesEs[1].content) as {
    server_origin: string;
    auth: { header: string; value_placeholder: string };
    workflows: Record<string, unknown>;
  };
  assert.equal(config.server_origin, 'https://example.run.app');
  assert.equal(config.auth.header, 'x-cloud-api-key');
  assert.ok(!filesEs[1].content.includes('sl_cloud_live_real'));
  assert.ok(config.workflows['1_compress_and_get_public_url']);
  assert.ok(config.workflows['3_large_image_over_4mb_two_steps']);
  assert.ok(config.workflows['5_delete_saved_image']);
  assert.ok(config.workflows['7_transcribe_audio_multipart']);

  assert.ok(filesEs[2].content.includes('Paquete de Integración'));
  assert.ok(filesEn[2].content.includes('Integration Bundle'));
  assert.ok(filesPt[2].content.includes('Pacote de Integração'));
});

test('Cloud API OpenAPI 3.1.0 schema includes text routes globally by default and omits them only when includeText is false', () => {
  const withoutTextOrVision = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
    includeText: false,
    includeVision: false,
  }) as {
    info: { version: string };
    paths: Record<string, unknown>;
  };
  assert.equal(withoutTextOrVision.info.version, '1.1.0');
  assert.equal(withoutTextOrVision.paths['/api/v1/text/chat'], undefined);
  assert.equal(withoutTextOrVision.paths['/api/v1/text/status'], undefined);

  const textSchema = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
    includeVision: false,
  }) as {
    openapi: string;
    info: { version: string };
    paths: Record<string, unknown>;
    components: { schemas: Record<string, unknown> };
  };
  assert.equal(textSchema.openapi, '3.1.0');
  assert.equal(textSchema.info.version, '1.2.0');
  assert.ok(textSchema.paths['/api/v1/text/chat']);
  assert.ok(textSchema.paths['/api/v1/text/status']);

  const refs = collectRefs(textSchema);
  for (const ref of refs) {
    assert.ok(ref.startsWith('#/components/schemas/'), `Unexpected ref ${ref}`);
    const schemaName = ref.replace('#/components/schemas/', '');
    assert.ok(
      textSchema.components.schemas[schemaName],
      `Missing component schema for ${schemaName}`,
    );
  }

  const bundleEs = buildCloudApiSchemaBundleFiles({
    serverOrigin: 'https://botvexapi.com',
    locale: 'es',
    includeVision: false,
  });
  const config = JSON.parse(bundleEs[1].content) as {
    version: string;
    workflows: Record<string, unknown>;
  };
  assert.equal(config.version, '1.2');
  assert.ok(config.workflows['11_text_chat_simple']);
  assert.ok(config.workflows['12_text_chat_messages']);
  assert.ok(config.workflows['13_text_health_status']);
  assert.ok(bundleEs[2].content.includes('/api/v1/text/chat'));
});

test('Cloud API mini-schemas filter paths, prune $refs, and emit scoped bundles and filenames', () => {
  const cases = [
    {
      scope: 'compress' as const,
      expectedPaths: [
        '/api/v1/media/process',
        '/api/v1/media/upload-ticket',
        '/api/v1/media/status',
      ],
      unexpectedPaths: [
        '/api/v1/media/image',
        '/api/v1/audio/transcribe',
        '/api/v1/text/chat',
      ],
      openApiFile: 'openapi-botvex-cloud-compresion.json',
      expectedWorkflow: '2_compress_only_return_webp_binary',
      unexpectedWorkflow: '5_delete_saved_image',
    },
    {
      scope: 'cloud' as const,
      expectedPaths: [
        '/api/v1/media/process',
        '/api/v1/media/upload-ticket',
        '/api/v1/media/image',
        '/api/v1/media/status',
      ],
      unexpectedPaths: [
        '/api/v1/audio/transcribe',
        '/api/v1/text/chat',
      ],
      openApiFile: 'openapi-botvex-cloud-nube.json',
      expectedWorkflow: '5_delete_saved_image',
      unexpectedWorkflow: '7_transcribe_audio_multipart',
    },
    {
      scope: 'audio' as const,
      expectedPaths: [
        '/api/v1/audio/transcribe',
        '/api/v1/audio/upload-ticket',
        '/api/v1/audio/status',
      ],
      unexpectedPaths: [
        '/api/v1/media/process',
        '/api/v1/text/chat',
      ],
      openApiFile: 'openapi-botvex-cloud-voz.json',
      expectedWorkflow: '7_transcribe_audio_multipart',
      unexpectedWorkflow: '1_compress_and_get_public_url',
    },
    {
      scope: 'text' as const,
      expectedPaths: ['/api/v1/text/chat', '/api/v1/text/status'],
      unexpectedPaths: [
        '/api/v1/media/process',
        '/api/v1/audio/transcribe',
        '/api/v1/vision/analyze',
      ],
      openApiFile: 'openapi-botvex-cloud-texto.json',
      expectedWorkflow: '11_text_chat_simple',
      unexpectedWorkflow: '7_transcribe_audio_multipart',
    },
    {
      scope: 'vision' as const,
      expectedPaths: [
        '/api/v1/vision/analyze',
        '/api/v1/vision/upload-ticket',
        '/api/v1/vision/status',
      ],
      unexpectedPaths: [
        '/api/v1/media/process',
        '/api/v1/audio/transcribe',
        '/api/v1/text/chat',
      ],
      openApiFile: 'openapi-botvex-cloud-vision.json',
      expectedWorkflow: '14_vision_analyze_url',
      unexpectedWorkflow: '11_text_chat_simple',
    },
  ];

  const fullSchema = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
    includeAudio: true,
    includeText: true,
    includeVision: true,
    scope: 'all',
  }) as {
    info: { version: string };
    paths: Record<string, unknown>;
    components: { schemas: Record<string, unknown> };
  };
  assert.equal(fullSchema.info.version, '1.3.0');
  assert.ok(fullSchema.paths['/api/v1/vision/analyze']);
  const fullSchemaCount = Object.keys(fullSchema.components.schemas).length;

  for (const item of cases) {
    const schema = buildCloudApiOpenApiSchemaObject({
      serverOrigin: 'https://botvexapi.com',
      includeAudio: true,
      includeText: true,
      includeVision: true,
      scope: item.scope,
    }) as {
      openapi: string;
      paths: Record<string, unknown>;
      components: { schemas: Record<string, unknown> };
    };

    assert.equal(schema.openapi, '3.1.0');
    for (const p of item.expectedPaths) {
      assert.ok(schema.paths[p], `Expected path ${p} in scope ${item.scope}`);
    }
    for (const p of item.unexpectedPaths) {
      assert.equal(schema.paths[p], undefined, `Unexpected path ${p} in scope ${item.scope}`);
    }
    assert.ok(
      Object.keys(schema.components.schemas).length < fullSchemaCount,
      `Expected pruned schemas in scope ${item.scope}`,
    );

    const refs = collectRefs(schema);
    assert.ok(refs.length > 0);
    for (const ref of refs) {
      assert.ok(ref.startsWith('#/components/schemas/'));
      const schemaName = ref.replace('#/components/schemas/', '');
      assert.ok(
        schema.components.schemas[schemaName],
        `Missing schema ${schemaName} in scope ${item.scope}`,
      );
    }

    const bundle = buildCloudApiSchemaBundleFiles({
      serverOrigin: 'https://botvexapi.com',
      locale: 'es',
      includeAudio: true,
      includeText: true,
      includeVision: true,
      scope: item.scope,
    });
    assert.equal(bundle[0].name, item.openApiFile);
    const config = JSON.parse(bundle[1].content) as {
      scope: string;
      workflows: Record<string, unknown>;
    };
    assert.equal(config.scope, item.scope);
    assert.ok(config.workflows[item.expectedWorkflow]);
    assert.equal(config.workflows[item.unexpectedWorkflow], undefined);
    assert.ok(bundle[2].content.includes(item.openApiFile));
  }
});

test('Cloud API includes all 5 services (compress, cloud, audio, text, vision) globally by default', () => {
  const defaultSchema = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
  }) as {
    info: { version: string };
    paths: Record<string, unknown>;
  };
  assert.equal(defaultSchema.info.version, '1.3.0');
  assert.ok(defaultSchema.paths['/api/v1/media/process']);
  assert.ok(defaultSchema.paths['/api/v1/audio/transcribe']);
  assert.ok(defaultSchema.paths['/api/v1/text/chat']);
  assert.ok(defaultSchema.paths['/api/v1/vision/analyze']);
  assert.ok(defaultSchema.paths['/api/v1/vision/upload-ticket']);
  assert.ok(defaultSchema.paths['/api/v1/vision/status']);

  const optedOutSchema = buildCloudApiOpenApiSchemaObject({
    serverOrigin: 'https://botvexapi.com',
    includeVision: false,
  }) as {
    paths: Record<string, unknown>;
  };
  assert.equal(optedOutSchema.paths['/api/v1/vision/analyze'], undefined);
  assert.equal(optedOutSchema.paths['/api/v1/vision/upload-ticket'], undefined);
  assert.equal(optedOutSchema.paths['/api/v1/vision/status'], undefined);
});


