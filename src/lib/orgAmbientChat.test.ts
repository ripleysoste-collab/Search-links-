import test from 'node:test';
import assert from 'node:assert/strict';
import type { OrganizationServiceItem } from '../components/DesktopOrganizationView';
import {
  buildAmbientChatScript,
  detectItemIntentDomain,
  extractDistinctDetail,
  extractOrganizationCatalogPool,
  pickAmbientChatItems,
  summarizeItemName,
} from './orgAmbientChat';

function makeService(
  overrides: Partial<OrganizationServiceItem>,
): OrganizationServiceItem {
  return {
    id: overrides.id ?? 'srv-1',
    name: overrides.name ?? 'Pizzería Central',
    apiKey: overrides.apiKey ?? 'sl_core_test',
    endpointUrl: overrides.endpointUrl ?? 'https://botvexapi.com/api/v1/pizzeria',
    itemCount: overrides.itemCount ?? 0,
    createdAt: overrides.createdAt ?? '2026-12-25T00:00:00.000Z',
    ...overrides,
  };
}

test('returns null script and empty pool when organization has no services or images', () => {
  assert.deepEqual(extractOrganizationCatalogPool([]), []);
  assert.equal(buildAmbientChatScript([], { locale: 'es' }), null);

  const emptyService = makeService({
    id: 'srv-empty',
    products: [],
    snapshot: {
      images: [],
      compressionStatuses: {},
      uploadStatuses: {},
      receiveStatuses: {},
      mapStatuses: {},
      mappedResults: {},
      compressionResults: {},
    },
  });
  assert.deepEqual(extractOrganizationCatalogPool([emptyService]), []);
  assert.equal(buildAmbientChatScript([emptyService], { locale: 'es' }), null);
});

test('extracts items across products and snapshot fallback while deduplicating identical URLs', () => {
  const srvA = makeService({
    id: 'srv-a',
    name: 'FastBite',
    products: [
      {
        id: 'p1',
        nombre: 'Hamburguesa Doble Clásica',
        categoria: 'Hamburguesas',
        subcategoria: 'Res',
        descripcion: 'Con doble queso cheddar y papas artesanales',
        url: 'https://cdn.example.com/burger.webp',
      },
      {
        id: 'p1-dup',
        nombre: 'Hamburguesa Repetida',
        categoria: 'Hamburguesas',
        descripcion: 'Duplicada',
        url: 'https://cdn.example.com/burger.webp',
      },
    ],
  });

  const srvB = makeService({
    id: 'srv-b',
    name: 'Café Norte',
    products: [],
    snapshot: {
      images: [
        {
          id: 'img-1',
          url: 'https://cdn.example.com/latte-raw.jpg',
          cleanUrl: 'https://cdn.example.com/latte.webp',
          alt: 'Latte frío de vainilla',
        },
      ],
      compressionStatuses: {},
      uploadStatuses: {},
      receiveStatuses: {},
      mapStatuses: {},
      mappedResults: {
        'img-1': {
          nombre: 'Latte Vainilla Frío',
          categoria: 'Bebidas',
          subcategoria: 'Café',
          descripcion: 'Espresso doble sobre leche fría con vainilla natural',
          url: 'https://cdn.example.com/latte.webp',
        },
      },
      compressionResults: {},
    },
  });

  const pool = extractOrganizationCatalogPool([srvA, srvB]);
  assert.equal(pool.length, 2);
  assert.equal(pool[0].name, 'Hamburguesa Doble Clásica');
  assert.equal(pool[0].serviceName, 'FastBite');
  assert.equal(pool[1].name, 'Latte Vainilla Frío');
  assert.equal(pool[1].serviceName, 'Café Norte');
});

test('never invents products not present in the organization and adapts across all 3 locales', () => {
  const services = [
    makeService({
      id: 'srv-food',
      name: 'Parrilla Urbana',
      products: [
        {
          id: 'b1',
          nombre: 'Hamburguesa Artesanal',
          categoria: 'Hamburguesas',
          descripcion: 'Carne angus a la parrilla con pan brioche',
          url: 'https://cdn.example.com/burger1.webp',
        },
        {
          id: 'p2',
          nombre: 'Limonada de Hierbabuena',
          categoria: 'Bebidas',
          descripcion: 'Preparada al instante con hielo frappé',
          url: 'https://cdn.example.com/lemonade.webp',
        },
      ],
    }),
  ];

  for (const locale of ['es', 'en', 'pt'] as const) {
    const script = buildAmbientChatScript(services, {
      locale,
      randomFn: () => 0.15,
    });
    assert.ok(script, `expected script for locale ${locale}`);
    assert.ok(script.greeting.length > 8);
    assert.equal(script.exchanges.length, 2);

    const validUrls = new Set([
      'https://cdn.example.com/burger1.webp',
      'https://cdn.example.com/lemonade.webp',
    ]);
    for (const exchange of script.exchanges) {
      assert.ok(validUrls.has(exchange.item.imageUrl));
      assert.ok(
        exchange.userQuestion.includes(summarizeItemName(exchange.item.name)),
        `expected question "${exchange.userQuestion}" to ask for real item "${exchange.item.name}"`,
      );
      assert.ok(exchange.assistantReply.length > 6);
    }
  }
});

test('prefers unseen items and distinct services when picking ambient chat items', () => {
  const pool = extractOrganizationCatalogPool([
    makeService({
      id: 's1',
      name: 'Tienda 1',
      products: [
        {
          id: 'a1',
          nombre: 'Camisa Lino',
          categoria: 'Ropa',
          descripcion: 'Corte relajado',
          url: 'https://cdn.example.com/a1.webp',
        },
        {
          id: 'a2',
          nombre: 'Chaqueta Denim',
          categoria: 'Ropa',
          descripcion: 'Lavado clásico',
          url: 'https://cdn.example.com/a2.webp',
        },
      ],
    }),
    makeService({
      id: 's2',
      name: 'Tienda 2',
      products: [
        {
          id: 'b1',
          nombre: 'Tenis Urbanos',
          categoria: 'Calzado',
          descripcion: 'Suela liviana',
          url: 'https://cdn.example.com/b1.webp',
        },
      ],
    }),
  ]);

  const picked = pickAmbientChatItems(pool, {
    count: 2,
    randomFn: () => 0,
    recentIds: new Set(['a1']),
  });

  assert.equal(picked.length, 2);
  assert.equal(picked[0].id, 'a2');
  assert.equal(picked[1].id, 'b1');
});

test('helpers summarize verbose names, extract non-redundant descriptions, and detect domain intent', () => {
  assert.equal(
    summarizeItemName('Classic cheeseburger platter with shoestring fries (SKU-99)'),
    'Classic cheeseburger platter',
  );
  assert.equal(
    extractDistinctDetail('Pizza Pepperoni', 'Pizza Pepperoni', 'Pizzas'),
    '',
  );
  assert.equal(
    extractDistinctDetail(
      'Pizza Pepperoni',
      'Masa madre horneada a la piedra con mozzarella fresca. Incluye salsa picante.',
      'Pizzas',
    ),
    'Masa madre horneada a la piedra con mozzarella fresca',
  );
  assert.equal(
    detectItemIntentDomain({
      name: 'Tenis Blancos',
      category: 'Calzado',
      subcategory: 'Deportivo',
      description: 'Cuero sintético',
    }),
    'apparel',
  );
  assert.equal(
    detectItemIntentDomain({
      name: 'Audífonos Pro',
      category: 'Tecnología',
      subcategory: 'Audio',
      description: 'Cancelación de ruido',
    }),
    'tech',
  );
});
