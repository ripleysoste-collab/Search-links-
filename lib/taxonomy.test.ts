import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDeterministicNormalizedTaxonomy,
  cleanTaxonomyLabel,
  normalizeCategoryAndSubcategoryPair,
} from './geminiMapper';
import {
  buildSchemaInputFromService,
  buildServiceOpenApiSchemaJson,
} from '../src/lib/schemaExport';

test('cleanTaxonomyLabel normalizes whitespace, casing, and trailing punctuation', () => {
  assert.equal(cleanTaxonomyLabel('  · zapatos blancos · ', 'General'), 'Zapatos blancos');
  assert.equal(cleanTaxonomyLabel('   ', 'General'), 'General');
  assert.equal(cleanTaxonomyLabel(null, 'General'), 'General');
});

test('normalizeCategoryAndSubcategoryPair splits legacy middle-dot categories cleanly', () => {
  const pair = normalizeCategoryAndSubcategoryPair('Zapatos · Zapatos blancos', '');
  assert.deepEqual(pair, {
    categoria: 'Zapatos',
    subcategoria: 'Zapatos blancos',
  });

  const explicitSub = normalizeCategoryAndSubcategoryPair(
    'Hamburguesas · Clásicas',
    'Hamburguesas con triple queso',
  );
  assert.deepEqual(explicitSub, {
    categoria: 'Hamburguesas',
    subcategoria: 'Hamburguesas con triple queso',
  });

  const fallbackSub = normalizeCategoryAndSubcategoryPair('Camisas', '');
  assert.deepEqual(fallbackSub, {
    categoria: 'Camisas',
    subcategoria: 'Camisas',
  });
});

test('buildDeterministicNormalizedTaxonomy unifies singular/plural/accent variants and honors existing service categories', () => {
  const normalized = buildDeterministicNormalizedTaxonomy(
    [
      {
        clientItemId: 'item-1',
        nombre: 'Nike Air Force 1',
        categoria: 'Zapato',
        subcategoria: 'Zapato blanco',
        descripcion: 'Tenis blancos casuales',
      },
      {
        clientItemId: 'item-2',
        nombre: 'Adidas Stan Smith',
        categoria: 'Zapatos',
        subcategoria: 'Zapatos blancos',
        descripcion: 'Tenis blancos de cuero',
      },
      {
        clientItemId: 'item-3',
        nombre: 'Burger Triple Cheddar',
        categoria: 'Hamburguesa',
        subcategoria: 'Hamburguesa con triple queso',
        descripcion: 'Hamburguesa artesanal triple queso',
      },
    ],
    new Map(),
    [
      {
        nombre: 'Zapato Clásico',
        categoria: 'Zapatos',
        subcategoria: 'Zapatos blancos',
      },
      {
        nombre: 'Burger Monster',
        categoria: 'Hamburguesas',
        subcategoria: 'Hamburguesas con triple queso',
      },
    ],
  );

  assert.equal(normalized['item-1'].categoria, 'Zapatos');
  assert.equal(normalized['item-2'].categoria, 'Zapatos');
  assert.equal(normalized['item-1'].subcategoria, 'Zapatos blancos');
  assert.equal(normalized['item-2'].subcategoria, 'Zapatos blancos');
  assert.equal(normalized['item-3'].categoria, 'Hamburguesas');
  assert.equal(normalized['item-3'].subcategoria, 'Hamburguesas con triple queso');
});

test('schemaExport includes subcategoria filter and SearchLinkCoreProduct subcategoria field', () => {
  const input = buildSchemaInputFromService(
    {
      name: 'Tienda Demo',
      slug: 'srv_demo',
      endpointUrl: 'https://search-links.onrender.com/api/v1/services/srv_demo',
      itemCount: 2,
      products: [
        { categoria: 'Zapatos', subcategoria: 'Zapatos blancos' },
        { categoria: 'Zapatos', subcategoria: 'Zapatos deportivos' },
      ],
    },
    'Demo Org',
    'es',
  );

  assert.deepEqual(input.categories, ['Zapatos', 'Zapatos']);
  assert.deepEqual(input.subcategories, ['Zapatos blancos', 'Zapatos deportivos']);

  const openApi = JSON.parse(buildServiceOpenApiSchemaJson(input)) as {
    paths: Record<string, { get: { parameters: Array<{ name: string }> } }>;
    components: {
      schemas: {
        SearchLinkCoreProduct: {
          properties: Record<string, unknown>;
          required: string[];
        };
        SearchLinkCoreResponse: {
          properties: {
            filtros: { properties: Record<string, unknown> };
          };
        };
      };
    };
  };

  const paramNames =
    openApi.paths['/api/v1/services/srv_demo'].get.parameters.map((p) => p.name);
  assert.ok(paramNames.includes('categoria'));
  assert.ok(paramNames.includes('subcategoria'));

  assert.ok('subcategoria' in openApi.components.schemas.SearchLinkCoreProduct.properties);
  assert.ok(openApi.components.schemas.SearchLinkCoreProduct.required.includes('subcategoria'));
  assert.ok(
    'subcategorias_disponibles' in
      openApi.components.schemas.SearchLinkCoreResponse.properties.filtros.properties,
  );
});
