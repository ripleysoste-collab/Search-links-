import type { OrganizationServiceItem } from '../components/DesktopOrganizationView';
import type { SupportedLocale } from './i18n';

export interface AmbientCatalogItem {
  id: string;
  serviceId: string;
  serviceName: string;
  name: string;
  category: string;
  subcategory: string;
  description: string;
  imageUrl: string;
}

export interface AmbientChatExchange {
  id: string;
  item: AmbientCatalogItem;
  userQuestion: string;
  assistantReply: string;
}

export interface AmbientChatScript {
  greeting: string;
  exchanges: AmbientChatExchange[];
}

export type AmbientIntentDomain =
  | 'food'
  | 'apparel'
  | 'tech'
  | 'beauty'
  | 'home'
  | 'general';

const GENERIC_CATEGORY_LABELS = new Set([
  '',
  'general',
  'sin categoria',
  'sin categoría',
  'uncategorized',
  'other',
  'otros',
  'outros',
  'producto',
  'productos',
  'product',
  'products',
  'servicios',
  'service',
  'services',
  'catalogo',
  'catálogo',
  'catalog',
]);

function cleanText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim();
}

function isUsableCategory(raw: string): boolean {
  const normalized = cleanText(raw).toLowerCase();
  return Boolean(normalized && !GENERIC_CATEGORY_LABELS.has(normalized));
}

function isUsableServiceName(raw: string): boolean {
  const normalized = cleanText(raw).toLowerCase();
  return Boolean(
    normalized &&
      normalized !== 'sin nombre' &&
      normalized !== 'unnamed' &&
      normalized !== 'sem nome',
  );
}

/**
 * Normalizes a catalog product title into a concise, conversational phrase.
 */
export function summarizeItemName(rawName: string): string {
  let clean = cleanText(rawName)
    .replace(/\s*\([^)]{0,24}\)\s*$/g, '')
    .replace(/\s*[-–|]\s*SKU[:\s]*[A-Za-z0-9-]+$/i, '')
    .trim();

  if (!clean) return '';

  // Trim verbose prepositional tails when product titles are long SEO descriptions
  if (clean.length > 36) {
    const clauseMatch = clean.match(
      /^(.{12,34}?)\s+(?:with|con|com|in|en|served|topped|rolled)\b/i,
    );
    if (clauseMatch && clauseMatch[1]) {
      clean = clauseMatch[1].trim();
    }
  }

  if (clean.length > 38) {
    const words = clean.split(' ');
    let out = '';
    for (const word of words) {
      const next = out ? `${out} ${word}` : word;
      if (next.length > 36) break;
      out = next;
    }
    clean = (out || clean.slice(0, 36)).replace(/[,;:.]+$/, '').trim();
  }

  return clean;
}

/**
 * Extracts a short, non-redundant detail snippet from product JSON description.
 */
export function extractDistinctDetail(
  name: string,
  description: string,
  category: string,
): string {
  const cleanDesc = cleanText(description);
  if (!cleanDesc || /^https?:\/\//i.test(cleanDesc)) return '';

  const nameLower = cleanText(name).toLowerCase();
  const descLower = cleanDesc.toLowerCase();
  if (descLower === nameLower || descLower === cleanText(category).toLowerCase()) {
    return '';
  }

  // Prefer the first concise sentence or clause
  const firstClause = cleanDesc
    .split(/[.!?;\n]/)[0]
    ?.replace(/\s+/g, ' ')
    .trim();
  if (!firstClause || firstClause.length < 4) return '';

  const trimmed =
    firstClause.length > 68
      ? `${firstClause.slice(0, 65).replace(/\s+\S*$/, '').trim()}…`
      : firstClause;

  if (trimmed.toLowerCase() === nameLower) return '';
  return trimmed;
}

export function detectItemIntentDomain(item: {
  name: string;
  category: string;
  subcategory: string;
  description: string;
  serviceName?: string;
}): AmbientIntentDomain {
  const combined = `${item.serviceName || ''} ${item.category} ${item.subcategory} ${item.name} ${item.description}`.toLowerCase();

  if (
    /\b(pizza|burger|hamburguesa|taco|burrito|quesadilla|sandwich|sándwich|fries|papas|wings|alitas|hot dog|perro|arepa|empanada|comida|food|fast food|menu|menú|bebida|drink|shake|cafe|café|coffee|postre|dessert|donut|dona|sushi|pasta|pollo|chicken|carne|restaurant|restaurante|pizzeria|pizzería|bakery|panaderia|panadería)\b/.test(
      combined,
    )
  ) {
    return 'food';
  }

  if (
    /\b(camisa|camiseta|shirt|t-shirt|hoodie|sudadera|jacket|chaqueta|pantalon|pantalón|jeans|vestido|dress|zapato|zapatos|tenis|sneaker|shoes|ropa|apparel|fashion|moda|calzado|bolso|bag|gorra|cap|reloj|watch|gafas|lentes)\b/.test(
      combined,
    )
  ) {
    return 'apparel';
  }

  if (
    /\b(laptop|computador|pc|phone|celular|smartphone|tablet|audifono|audífono|headphone|auricular|teclado|keyboard|mouse|monitor|camara|cámara|camera|tecnologia|tecnología|tech|electronica|electrónica|gadget|consola|console|tv|cargador|speaker|parlante)\b/.test(
      combined,
    )
  ) {
    return 'tech';
  }

  if (
    /\b(perfume|crema|serum|sérum|shampoo|maquillaje|makeup|labial|lipstick|skincare|belleza|beauty|cosmetico|cosmético|jabon|jabón|locion|loción|cuidado)\b/.test(
      combined,
    )
  ) {
    return 'beauty';
  }

  if (
    /\b(silla|chair|mesa|table|sofa|sofá|lampara|lámpara|lamp|mueble|furniture|decor|decoracion|decoración|hogar|home|casa|cojin|cojín|alfombra|espejo|cocina|kitchen)\b/.test(
      combined,
    )
  ) {
    return 'home';
  }

  return 'general';
}

/**
 * Reads all organization services and extracts every valid catalog product/image
 * that can be shown cleanly in the ambient live-chat backdrop.
 */
export function extractOrganizationCatalogPool(
  services: ReadonlyArray<OrganizationServiceItem>,
): AmbientCatalogItem[] {
  const pool: AmbientCatalogItem[] = [];
  const seenUrls = new Set<string>();

  for (const service of services) {
    if (!service || typeof service !== 'object') continue;
    const serviceId = cleanText(service.id) || 'service';
    const serviceName = cleanText(service.name) || 'Catálogo';

    const products = Array.isArray(service.products) ? service.products : [];
    let addedFromProducts = 0;

    for (let idx = 0; idx < products.length; idx += 1) {
      const prod = products[idx];
      if (!prod || typeof prod !== 'object') continue;
      const imageUrl = cleanText(prod.url);
      if (!imageUrl || seenUrls.has(imageUrl)) continue;

      const name = cleanText(prod.nombre) || `${serviceName} ${idx + 1}`;
      const category = cleanText(prod.categoria);
      const subcategory = cleanText(prod.subcategoria) || category;
      const description = cleanText(prod.descripcion);

      seenUrls.add(imageUrl);
      pool.push({
        id: cleanText(prod.id) || `${serviceId}-prod-${idx}`,
        serviceId,
        serviceName,
        name,
        category,
        subcategory,
        description,
        imageUrl,
      });
      addedFromProducts += 1;
    }

    if (addedFromProducts === 0 && service.snapshot) {
      const snapImages = Array.isArray(service.snapshot.images)
        ? service.snapshot.images
        : [];
      const mappedResults = service.snapshot.mappedResults || {};

      for (let idx = 0; idx < snapImages.length; idx += 1) {
        const img = snapImages[idx];
        if (!img || typeof img !== 'object') continue;
        const mapped = img.id ? mappedResults[img.id] : undefined;
        const imageUrl =
          cleanText(mapped?.url) ||
          cleanText(img.cleanUrl) ||
          cleanText(img.url);
        if (!imageUrl || seenUrls.has(imageUrl)) continue;

        const name =
          cleanText(mapped?.nombre) ||
          cleanText(img.alt) ||
          `${serviceName} ${idx + 1}`;
        const category = cleanText(mapped?.categoria);
        const subcategory = cleanText(mapped?.subcategoria) || category;
        const description = cleanText(mapped?.descripcion);

        seenUrls.add(imageUrl);
        pool.push({
          id: cleanText(img.id) || `${serviceId}-img-${idx}`,
          serviceId,
          serviceName,
          name,
          category,
          subcategory,
          description,
          imageUrl,
        });
      }
    }
  }

  return pool;
}

function pickRandomIndex(length: number, randomFn: () => number): number {
  if (length <= 1) return 0;
  const raw = randomFn();
  const clamped = Number.isFinite(raw) ? Math.min(0.999999, Math.max(0, raw)) : 0;
  return Math.floor(clamped * length);
}

/**
 * Picks up to `count` distinct items from the pool, rotating across different
 * services and avoiding recently shown items when alternatives exist.
 */
export function pickAmbientChatItems(
  pool: ReadonlyArray<AmbientCatalogItem>,
  options: {
    count?: number;
    randomFn?: () => number;
    recentIds?: ReadonlySet<string>;
  } = {},
): AmbientCatalogItem[] {
  const count = Math.max(1, options.count ?? 2);
  const randomFn = options.randomFn ?? Math.random;
  const recentIds = options.recentIds;

  if (pool.length === 0) return [];
  if (pool.length === 1) return [pool[0]];

  const freshCandidates = recentIds
    ? pool.filter((item) => !recentIds.has(item.id))
    : [...pool];
  const workingPool = freshCandidates.length > 0 ? [...freshCandidates] : [...pool];

  const selected: AmbientCatalogItem[] = [];
  const usedServiceIds = new Set<string>();
  const usedItemIds = new Set<string>();

  while (selected.length < count && usedItemIds.size < pool.length) {
    // Prefer items from a service not yet used in this cycle
    let candidates = workingPool.filter(
      (item) => !usedItemIds.has(item.id) && !usedServiceIds.has(item.serviceId),
    );
    if (candidates.length === 0) {
      candidates = workingPool.filter((item) => !usedItemIds.has(item.id));
    }
    if (candidates.length === 0) {
      candidates = pool.filter((item) => !usedItemIds.has(item.id));
    }
    if (candidates.length === 0) break;

    const chosen = candidates[pickRandomIndex(candidates.length, randomFn)];
    selected.push(chosen);
    usedItemIds.add(chosen.id);
    usedServiceIds.add(chosen.serviceId);
  }

  return selected;
}

function buildLocalizedQuestionAndReply(
  item: AmbientCatalogItem,
  turnIndex: number,
  locale: SupportedLocale,
  randomFn: () => number,
): { userQuestion: string; assistantReply: string } {
  const shortName = summarizeItemName(item.name) || item.serviceName;
  const domain = detectItemIntentDomain(item);
  const detail = extractDistinctDetail(item.name, item.description, item.category);
  const hasCat = isUsableCategory(item.category);
  const categoryLabel = hasCat ? item.category : '';

  if (locale === 'en') {
    const firstTurnQuestions: string[] = [
      `Hi! Do you have ${shortName} available?`,
      `Could you show me ${shortName}?`,
      ...(hasCat
        ? [`What do you have in ${categoryLabel}, like ${shortName}?`]
        : []),
      ...(domain === 'food'
        ? [`Hey! Can I see how ${shortName} looks?`]
        : domain === 'apparel'
          ? [`Hi, I'm looking for ${shortName} — can you show it?`]
          : domain === 'tech'
            ? [`Hello! Do you have specs and photos for ${shortName}?`]
            : []),
    ];

    const followUpQuestions: string[] = [
      `Do you also have ${shortName}?`,
      `How about ${shortName}, can I see that too?`,
      ...(hasCat
        ? [`And in ${categoryLabel}, could you show me ${shortName}?`]
        : []),
    ];

    const questions = turnIndex === 0 ? firstTurnQuestions : followUpQuestions;
    const userQuestion = questions[pickRandomIndex(questions.length, randomFn)];

    const replies: string[] = detail
      ? [
          `Here is ${shortName} — ${detail}.`,
          `Sure! This is ${shortName}: ${detail}.`,
        ]
      : [
          `Here you go! Here's ${shortName}.`,
          `Of course, here is ${shortName}${hasCat ? ` from ${categoryLabel}` : ''}.`,
        ];
    const assistantReply = replies[pickRandomIndex(replies.length, randomFn)];
    return { userQuestion, assistantReply };
  }

  if (locale === 'pt') {
    const firstTurnQuestions: string[] = [
      `Olá! Vocês têm ${shortName} disponível?`,
      `Pode me mostrar ${shortName}?`,
      ...(hasCat
        ? [`O que vocês têm em ${categoryLabel}, como ${shortName}?`]
        : []),
      ...(domain === 'food'
        ? [`Oi! Como é ${shortName}? Pode me mostrar?`]
        : domain === 'apparel'
          ? [`Oi, estou procurando ${shortName}. Tem foto?`]
          : []),
    ];

    const followUpQuestions: string[] = [
      `E vocês também têm ${shortName}?`,
      `Pode me mostrar ${shortName} também?`,
      ...(hasCat ? [`E em ${categoryLabel}, tem ${shortName}?`] : []),
    ];

    const questions = turnIndex === 0 ? firstTurnQuestions : followUpQuestions;
    const userQuestion = questions[pickRandomIndex(questions.length, randomFn)];

    const replies: string[] = detail
      ? [
          `Aqui está ${shortName} — ${detail}.`,
          `Claro! Veja ${shortName}: ${detail}.`,
        ]
      : [
          `Claro! Aqui está ${shortName}.`,
          `Com certeza, veja ${shortName}${hasCat ? ` em ${categoryLabel}` : ''}.`,
        ];
    const assistantReply = replies[pickRandomIndex(replies.length, randomFn)];
    return { userQuestion, assistantReply };
  }

  // Default: Spanish ('es')
  const firstTurnQuestions: string[] = [
    `Hola, ¿me muestras ${shortName}?`,
    `¿Tienen ${shortName} disponible?`,
    ...(hasCat
      ? [`¿Qué tienes en ${categoryLabel}, como ${shortName}?`]
      : []),
    ...(domain === 'food'
      ? [`¡Hola! ¿Cómo se ve ${shortName}?`, `Quiero pedir ${shortName}, ¿tienen?`]
      : domain === 'apparel'
        ? [`Hola, busco ${shortName}, ¿cómo luce?`]
        : domain === 'tech'
          ? [`Hola, ¿tienen foto de ${shortName}?`]
          : []),
  ];

  const followUpQuestions: string[] = [
    `¿Y también tienen ${shortName}?`,
    `Muéstrame ${shortName} también, por favor`,
    ...(hasCat ? [`Y de ${categoryLabel}, ¿me enseñas ${shortName}?`] : []),
  ];

  const questions = turnIndex === 0 ? firstTurnQuestions : followUpQuestions;
  const userQuestion = questions[pickRandomIndex(questions.length, randomFn)];

  const replies: string[] = detail
    ? [
        `Claro, aquí tienes ${shortName}: ${detail}.`,
        `Mira ${shortName} — ${detail}.`,
      ]
    : [
        `¡Claro! Aquí tienes ${shortName}.`,
        `Con gusto, te muestro ${shortName}${hasCat ? ` en ${categoryLabel}` : ''}.`,
      ];
  const assistantReply = replies[pickRandomIndex(replies.length, randomFn)];
  return { userQuestion, assistantReply };
}

function buildLocalizedGreeting(
  locale: SupportedLocale,
  primaryServiceName: string,
  multipleServices: boolean,
  randomFn: () => number,
): string {
  const named = !multipleServices && isUsableServiceName(primaryServiceName);

  if (locale === 'en') {
    const options = named
      ? [
          `Hi! What would you like to see from ${primaryServiceName}?`,
          `Welcome to ${primaryServiceName}. What are you looking for today?`,
        ]
      : [
          'Hi! What would you like to see from our catalog today?',
          'Welcome! Ask me for any product and I will show it to you.',
        ];
    return options[pickRandomIndex(options.length, randomFn)];
  }

  if (locale === 'pt') {
    const options = named
      ? [
          `Olá! O que você gostaria de ver em ${primaryServiceName}?`,
          `Bem-vindo a ${primaryServiceName}. O que procura hoje?`,
        ]
      : [
          'Olá! O que você gostaria de ver do nosso catálogo hoje?',
          'Bem-vindo! Peça qualquer produto e eu mostro na hora.',
        ];
    return options[pickRandomIndex(options.length, randomFn)];
  }

  const options = named
    ? [
        `¡Hola! ¿Qué te gustaría ver hoy en ${primaryServiceName}?`,
        `Bienvenido a ${primaryServiceName}, ¿qué buscas hoy?`,
      ]
    : [
        '¡Hola! ¿Qué te gustaría ver hoy de nuestros servicios?',
        '¡Bienvenido! Pídeme lo que necesites y te lo muestro al instante.',
      ];
  return options[pickRandomIndex(options.length, randomFn)];
}

/**
 * Generates a realistic, grounded ambient live-chat script by analyzing the
 * organization's real service & product JSON objects. Returns null when there
 * are zero catalog images so the caller falls back cleanly to the static photo.
 */
export function buildAmbientChatScript(
  services: ReadonlyArray<OrganizationServiceItem>,
  options: {
    locale: SupportedLocale;
    randomFn?: () => number;
    recentIds?: ReadonlySet<string>;
    maxExchanges?: number;
  },
): AmbientChatScript | null {
  const randomFn = options.randomFn ?? Math.random;
  const pool = extractOrganizationCatalogPool(services);
  if (pool.length === 0) return null;

  const chosen = pickAmbientChatItems(pool, {
    count: options.maxExchanges ?? 2,
    randomFn,
    recentIds: options.recentIds,
  });
  if (chosen.length === 0) return null;

  const distinctServiceIds = new Set(pool.map((item) => item.serviceId));
  const greeting = buildLocalizedGreeting(
    options.locale,
    chosen[0].serviceName,
    distinctServiceIds.size > 1,
    randomFn,
  );

  const exchanges: AmbientChatExchange[] = chosen.map((item, idx) => {
    const { userQuestion, assistantReply } = buildLocalizedQuestionAndReply(
      item,
      idx,
      options.locale,
      randomFn,
    );
    return {
      id: `${item.serviceId}-${item.id}-${idx}`,
      item,
      userQuestion,
      assistantReply,
    };
  });

  return { greeting, exchanges };
}
