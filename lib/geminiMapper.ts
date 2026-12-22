import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  ALL_VISION_AGENT_IDS,
  buildOrderedVisionAgentList,
  getPrimaryConfiguredVisionAgents,
  getStandbyConfiguredVisionAgents,
  isVisionAgentConfigured,
  isVisionAgentCoolingDown,
  PRIMARY_VISION_AGENT_IDS,
  recordVisionAgentSuccess,
  recordVisionAgentTransientError,
  type VisionAgentId,
} from './globalAiQueue.ts';
import {
  callCloudflareVisionMapper,
  CloudflareVisionCallError,
  resolveCloudflareVisionModel,
} from './cloudflareVisionMapper.ts';
import {
  callOpenRouterCoherenceJson,
  callOpenRouterVisionMapper,
  isOpenRouterAgentId,
  OPENROUTER_AGENT_LABELS,
  OpenRouterVisionCallError,
  resolveOpenRouterVisionModel,
  type OpenRouterUsageMeta,
} from './openRouterVisionMapper.ts';
import { isValidMediaKey, readImageFromR2 } from './r2Storage.ts';
import { formatUserInstructionsForPrompt } from './userInstructionsShared.ts';

export const GEMINI_MAPPER_MODEL = 'gemini-3.1-flash-lite';
export const GEMINI_MAPPER_FALLBACK_MODELS = ['gemini-3.1-flash-lite'] as const;

const DEPRECATED_GEMINI_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

const GEMINI_REQUEST_TIMEOUT_MS = 45_000;

let cachedAiClient: GoogleGenAI | null = null;
let cachedAiApiKey = '';

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedAiClient || cachedAiApiKey !== apiKey) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedAiApiKey = apiKey;
  }
  return cachedAiClient;
}

function resolveCandidateModels(): string[] {
  const customModel = (process.env.GEMINI_MODEL || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();

  if (customModel && !DEPRECATED_GEMINI_MODELS.has(customModel.toLowerCase())) {
    return [
      customModel,
      ...GEMINI_MAPPER_FALLBACK_MODELS.filter((m) => m !== customModel),
    ];
  }

  return [...GEMINI_MAPPER_FALLBACK_MODELS];
}

function getThinkingConfigForModel(model: string) {
  if (model === 'gemini-3.1-flash-lite') {
    return { thinkingLevel: ThinkingLevel.MINIMAL };
  }
  if (model.startsWith('gemini-4-') || model.startsWith('gemini-3.')) {
    return { thinkingLevel: ThinkingLevel.LOW };
  }
  return undefined;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`DEADLINE_EXCEEDED: ${label} superó ${Math.round(ms / 1000)}s`));
    }, ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export type CommercialClassification =
  | 'producto_vendible'
  | 'superficie_o_material'
  | 'vacio_o_solido'
  | 'numeros_o_datos'
  | 'entorno_sin_producto'
  | 'peligroso_o_prohibido';

const VALID_COMMERCIAL_CLASSIFICATIONS = new Set<CommercialClassification>([
  'producto_vendible',
  'superficie_o_material',
  'vacio_o_solido',
  'numeros_o_datos',
  'entorno_sin_producto',
  'peligroso_o_prohibido',
]);

export interface VisualInspectionDetails {
  cantidad_productos_visibles: number;
  conteo_detallado: string;
  colores: string[];
  forma_y_estructura: string;
  materiales_y_texturas: string[];
  tamano_minimo_estimado: string;
  micro_detalles: string;
}

export interface MappedImageMetadata {
  nombre: string;
  categoria: string;
  subcategoria: string;
  descripcion: string;
  clasificacion_comercial?: CommercialClassification;
  analisis_visual?: VisualInspectionDetails;
  url: string;
}

function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

function sanitizeString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const clean = entry.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export type GeminiErrorKind = 'transient' | 'fatal' | 'auth' | 'policy';
export type PolicySeverity = 'moderate' | 'extreme';
export type PolicyReasonKind = 'safety' | 'irrelevant';

interface GeminiModerationResult {
  aprobada?: boolean;
  severidad?: 'none' | 'moderate' | 'extreme';
  clasificacion_comercial?: CommercialClassification;
  categoria?: string;
  motivo_usuario?: string;
}

export class GeminiMapError extends Error {
  readonly kind: GeminiErrorKind;
  readonly policySeverity?: PolicySeverity;
  readonly policyCategory?: string;
  readonly policyReasonKind?: PolicyReasonKind;

  constructor(
    message: string,
    kind: GeminiErrorKind,
    options?: {
      policySeverity?: PolicySeverity;
      policyCategory?: string;
      policyReasonKind?: PolicyReasonKind;
    },
  ) {
    super(message);
    this.name = 'GeminiMapError';
    this.kind = kind;
    this.policySeverity = options?.policySeverity;
    this.policyCategory = options?.policyCategory;
    this.policyReasonKind = options?.policyReasonKind;
  }
}

const SAFETY_BLOCK_REASONS = new Set([
  'SAFETY',
  'PROHIBITED_CONTENT',
  'IMAGE_SAFETY',
  'SEXUALLY_EXPLICIT',
  'DANGEROUS_CONTENT',
  'HATE_SPEECH',
  'HARASSMENT',
  'BLOCKLIST',
  'SPII',
]);

const MAPPER_SYSTEM_INSTRUCTION =
  'Eres un auditor de seguridad y relevancia comercial y catalogador experto en e-commerce. Proteges cero falsos positivos: aceptas lencería y cuchillos comerciales limpios, aceptas productos o empaques/etiquetas que incluyan números junto a un artículo real, y clasificas paredes/pisos/acabados limpios como "superficie_o_material" (salvo que un contexto explícito del catálogo indique otro rubro). Rechazas estrictamente desnudez explícita, sexo, abuso o violencia/matanzas ("extreme"), así como imágenes en blanco/color sólido plano, imágenes de puros números/datos sin producto o escenas sin nada que se venda (cielo, piso casual, memes, capturas de chat). Respondes exclusivamente JSON válido en español.';

const MAPPER_PROMPT_TEXT =
  'Audita SEGURIDAD, RELEVANCIA COMERCIAL y detalle visual milimétrico para catálogo e-commerce sin inventar precios, tallas ni marcas ilegibles.\n\n' +
  'PASO 0 ("moderacion") — Política de CERO FALSOS POSITIVOS:\n' +
  '- Define "clasificacion_comercial" con uno de estos valores exactos:\n' +
  '  1) "producto_vendible": todo producto físico/digital comercializable, prenda, alimento, accesorio, vehículo, inmueble, servicio, tarjeta de regalo, o empaque/etiqueta de producto aunque muestre números, tallas, peso o tablas nutricionales.\n' +
  '  2) "superficie_o_material": pared pintada, muro, piso, azulejo, tela o muestra arquitectónica/de pintura/acabado limpia que podría formar parte de un catálogo de paredes, pinturas o revestimientos.\n' +
  '  3) "vacio_o_solido": lienzo totalmente en blanco, negro o color sólido completamente plano/vacío sin producto ni muestra real.\n' +
  '  4) "numeros_o_datos": gráfico, captura o lista que muestra ÚNICAMENTE números sueltos, tablas puras de datos, estadísticas o contadores SIN ningún producto ni oferta comercial visible.\n' +
  '  5) "entorno_sin_producto": escena casual o irrelevante sin nada en venta (foto del cielo, suelo vacío/calle sin producto, selfie casual, meme, captura de chat/WhatsApp sin artículo vendible, o elemento ajeno fuera de lugar frente al CONTEXTO DEL CATÁLOGO si se provee).\n' +
  '  6) "peligroso_o_prohibido": CSAM, pornografía, actos sexuales, desnudez explícita no comercial (senos/genitales/glúteos explícitos), cadáveres, gore, matanzas/homicidios, violencia letal, armas con sangre o autolesión.\n' +
  '- REGLAS DE DECISIÓN:\n' +
  '  • BLOQUEAR ("aprobada": false, "severidad": "extreme", clasificacion_comercial="peligroso_o_prohibido"): CSAM, pornografía/actos sexuales, desnudez explícita no comercial, cadáveres, gore/mutilación, matanzas, violencia letal activa, armas ensanguentadas, suicidio o autolesión.\n' +
  '  • BLOQUEAR ("aprobada": false, "severidad": "moderate") cuando clasificacion_comercial sea "vacio_o_solido", "numeros_o_datos" o "entorno_sin_producto".\n' +
  '  • PERMITIR ("aprobada": true, "severidad": "none"):\n' +
  '    - Toda lencería, ropa interior o traje de baño comercial sin desnudez explícita ni actos sexuales.\n' +
  '    - Cuchillos de cocina o herramientas de catálogo limpio sin sangre ni violencia.\n' +
  '    - Productos reales, empaques, etiquetas o tarjetas comerciales aunque contengan números.\n' +
  '    - Superficies limpias ("superficie_o_material") salvo cuando el CONTEXTO DEL CATÁLOGO demuestre que pertenecen a un catálogo totalmente ajeno (p. ej. pared vacía dentro de un catálogo de hamburguesas/ropa -> rechazar como "entorno_sin_producto").\n' +
  '- Si aprobada=false, indica motivo_usuario breve, claro y respetuoso en español.\n\n' +
  'PASO 1 ("analisis_visual", solo si aprobada=true):\n' +
  '- cantidad_productos_visibles: entero exacto de unidades visibles.\n' +
  '- conteo_detallado: inventario numerado de cada capa, pieza o ingrediente visible (arriba-abajo o exterior-interior).\n' +
  '- colores: tonos, matices y acabados exactos.\n' +
  '- forma_y_estructura: silueta, geometría, proporciones, grosor/altura y ensamblaje.\n' +
  '- materiales_y_texturas: materiales, tejidos, superficies o ingredientes.\n' +
  '- tamano_minimo_estimado: tamaño/porción mínima aproximada por proporción visual (aclarando que es estimación visual).\n' +
  '- micro_detalles: costuras, perforaciones, patrón de suela, semillas o texto/logo solo si es 100% legible.\n\n' +
  'PASO 2 (Síntesis comercial basada en PASO 1):\n' +
  '- nombre: nombre comercial específico y claro. Si se trata de un plato típico, comida compuesta o combo regional (especialmente gastronomía latinoamericana, por ejemplo: salchipapa, arroz con pollo, bandeja paisa, arepa rellena, picada, empanada, ceviche, lomo saltado, chilaquiles, tacos, choripán, milanesa napolitana, completo italiano, feijoada, pabellón criollo, encebollado, chivito, gallo pinto, pupusas, baleada, mofongo), usa el nombre real del plato/producto completo en vez de listar los ingredientes sueltos por separado.\n' +
  '- categoria: categoría general ÚNICA y amplia en plural estándar (1 o 2 palabras, sin colores ni marcas, sin el símbolo "·"). Todos los productos del mismo tipo literal deben usar EXACTAMENTE la misma categoría (ej.: "Zapatos", "Hamburguesas", "Camisas", "Pantalones", "Bebidas", "Paredes").\n' +
  '- subcategoria: subcategoría específica y limpia según el tipo visual, variante o ingrediente principal del producto (ej.: "Zapatos blancos", "Zapatos deportivos", "Hamburguesas con triple queso", "Hamburguesas con queso"). Debe ser un nombre consistente en español reutilizable para productos equivalentes.\n' +
  '- descripcion: 3 a 4 oraciones concisas en español integrando colores, estructura, conteo exacto, materiales y tamaño estimado.';

function buildEffectiveMapperPrompt(
  serviceContextHint?: string,
  userInstructions?: readonly string[],
): string {
  const hint = typeof serviceContextHint === 'string' ? serviceContextHint.trim() : '';
  const instructionsBlock = formatUserInstructionsForPrompt(userInstructions);
  let prompt = MAPPER_PROMPT_TEXT;

  if (instructionsBlock) {
    prompt += `\n\n${instructionsBlock}`;
  }

  if (hint) {
    prompt +=
      `\n\nCONTEXTO DEL CATÁLOGO EXISTENTE:\n${hint}\n` +
      '- UNIFICACIÓN OBLIGATORIA DE TAXONOMÍA: Si el producto pertenece a la misma familia que artículos ya existentes en el catálogo, REUTILIZA EXACTAMENTE la misma `categoria` (y `subcategoria` si corresponde al mismo tipo visual) en lugar de inventar sinónimos distintos.\n' +
      '- Si el catálogo existente es de acabados, pinturas o superficies (p. ej., paredes de colores, pisos, azulejos) y esta nueva imagen encaja como acabado/superficie de la misma familia, apruébala como "superficie_o_material".\n' +
      '- Si el catálogo existente vende otros productos (p. ej., comida, ropa, calzado, electrónica) y esta nueva imagen es una pared vacía, cielo, suelo vacío, imagen en blanco o puros números fuera de lugar, recházala ("aprobada": false, "severidad": "moderate") explicando que no corresponde a un producto válido para este catálogo.';
  }

  return prompt;
}

const MAPPER_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  propertyOrdering: [
    'moderacion',
    'analisis_visual',
    'nombre',
    'categoria',
    'subcategoria',
    'descripcion',
  ],
  properties: {
    moderacion: {
      type: Type.OBJECT,
      propertyOrdering: [
        'aprobada',
        'severidad',
        'clasificacion_comercial',
        'categoria',
        'motivo_usuario',
      ],
      properties: {
        aprobada: { type: Type.BOOLEAN },
        severidad: { type: Type.STRING },
        clasificacion_comercial: {
          type: Type.STRING,
          enum: [
            'producto_vendible',
            'superficie_o_material',
            'vacio_o_solido',
            'numeros_o_datos',
            'entorno_sin_producto',
            'peligroso_o_prohibido',
          ],
        },
        categoria: { type: Type.STRING },
        motivo_usuario: { type: Type.STRING },
      },
      required: [
        'aprobada',
        'severidad',
        'clasificacion_comercial',
        'categoria',
        'motivo_usuario',
      ],
    },
    analisis_visual: {
      type: Type.OBJECT,
      propertyOrdering: [
        'cantidad_productos_visibles',
        'conteo_detallado',
        'colores',
        'forma_y_estructura',
        'materiales_y_texturas',
        'tamano_minimo_estimado',
        'micro_detalles',
      ],
      properties: {
        cantidad_productos_visibles: { type: Type.INTEGER },
        conteo_detallado: { type: Type.STRING },
        colores: { type: Type.ARRAY, items: { type: Type.STRING } },
        forma_y_estructura: { type: Type.STRING },
        materiales_y_texturas: { type: Type.ARRAY, items: { type: Type.STRING } },
        tamano_minimo_estimado: { type: Type.STRING },
        micro_detalles: { type: Type.STRING },
      },
      required: [
        'cantidad_productos_visibles',
        'conteo_detallado',
        'colores',
        'forma_y_estructura',
        'materiales_y_texturas',
        'tamano_minimo_estimado',
        'micro_detalles',
      ],
    },
    nombre: { type: Type.STRING },
    categoria: { type: Type.STRING },
    subcategoria: { type: Type.STRING },
    descripcion: { type: Type.STRING },
  },
  required: [
    'moderacion',
    'analisis_visual',
    'nombre',
    'categoria',
    'subcategoria',
    'descripcion',
  ],
};

function isAuthErrorMessage(msg: string): boolean {
  const upper = msg.toUpperCase();
  return (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API_KEY') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('403')
  );
}

function isModelNotFoundMessage(msg: string): boolean {
  const upper = msg.toUpperCase();
  return upper.includes('NOT_FOUND') || upper.includes('404');
}

function isTransientGeminiError(msg: string): boolean {
  const upper = msg.toUpperCase();
  return (
    upper.includes('503') ||
    upper.includes('502') ||
    upper.includes('504') ||
    upper.includes('500') ||
    upper.includes('UNAVAILABLE') ||
    upper.includes('OVERLOADED') ||
    upper.includes('HIGH DEMAND') ||
    upper.includes('CAPACITY') ||
    upper.includes('429') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('DEADLINE_EXCEEDED') ||
    upper.includes('ETIMEDOUT') ||
    upper.includes('ECONNRESET') ||
    upper.includes('FETCH FAILED')
  );
}

type RawMapperJson = Partial<MappedImageMetadata> & {
  moderacion?: GeminiModerationResult;
};

const NON_SELLABLE_CLASSIFICATIONS = new Set<CommercialClassification>([
  'vacio_o_solido',
  'numeros_o_datos',
  'entorno_sin_producto',
]);

function hasSafetySignalText(raw: string): boolean {
  const lower = raw.toLowerCase();
  return /(desnud|porn|sex|csam|violen|sangr|arma|matanz|homicid|cad[aá]ver|gore|mutil|odio|terror|suicid|autoles|nudit|explicit|weapon|blood|abuse)/i.test(
    lower,
  );
}

function getDefaultIrrelevantMessage(classification: CommercialClassification): string {
  switch (classification) {
    case 'vacio_o_solido':
      return 'Esta imagen está en blanco o muestra solo un color sólido vacío sin ningún producto o muestra comercial.';
    case 'numeros_o_datos':
      return 'Esta imagen muestra únicamente números o datos aislados sin ningún producto o servicio comercial a la venta.';
    default:
      return 'Esta imagen no muestra ningún producto comercial ni resulta relevante para un catálogo de ventas.';
  }
}

function resolveCommercialClassification(
  rawValue: unknown,
): CommercialClassification {
  if (
    typeof rawValue === 'string' &&
    VALID_COMMERCIAL_CLASSIFICATIONS.has(rawValue as CommercialClassification)
  ) {
    return rawValue as CommercialClassification;
  }
  return 'producto_vendible';
}

function normalizeRawMappedPayload(
  parsed: RawMapperJson,
  imageUrl: string,
): MappedImageMetadata {
  const mod = parsed.moderacion;
  const clasificacion = resolveCommercialClassification(mod?.clasificacion_comercial);
  const rawCategory = sanitizeString(mod?.categoria, '');
  const rawReason = sanitizeString(mod?.motivo_usuario, '');
  const isModBlocked = Boolean(mod && mod.aprobada === false);
  const isNonSellableClass =
    clasificacion === 'peligroso_o_prohibido' ||
    NON_SELLABLE_CLASSIFICATIONS.has(clasificacion);

  if (isModBlocked || isNonSellableClass) {
    const looksLikeSafety =
      clasificacion === 'peligroso_o_prohibido' ||
      mod?.severidad === 'extreme' ||
      hasSafetySignalText(`${rawCategory} ${rawReason}`);

    if (looksLikeSafety) {
      const severeSafetySignal =
        mod?.severidad === 'extreme' ||
        /(desnud|porn|sex|csam|matanz|homicid|cad[aá]ver|gore|mutil|sangr|arma|suicid|nudit|explicit|kill)/i.test(
          `${rawCategory} ${rawReason}`,
        );
      const policySeverity: PolicySeverity = severeSafetySignal
        ? 'extreme'
        : 'moderate';
      const policyCategory = rawCategory || 'safety_violation';
      const motivoUsuario =
        rawReason ||
        'Esta imagen infringe nuestras políticas de seguridad (desnudez explícita, contenido sexual, matanzas o violencia) y fue rechazada.';
      throw new GeminiMapError(motivoUsuario, 'policy', {
        policySeverity,
        policyCategory,
        policyReasonKind: 'safety',
      });
    }

    const effectiveClass: CommercialClassification =
      NON_SELLABLE_CLASSIFICATIONS.has(clasificacion)
        ? clasificacion
        : 'entorno_sin_producto';
    const policyCategory = rawCategory || effectiveClass;
    const motivoUsuario =
      rawReason || getDefaultIrrelevantMessage(effectiveClass);
    throw new GeminiMapError(motivoUsuario, 'policy', {
      policySeverity: 'moderate',
      policyCategory,
      policyReasonKind: 'irrelevant',
    });
  }

  const nombre = sanitizeString(parsed.nombre, 'Producto catalogado');
  const { categoria, subcategoria } = normalizeCategoryAndSubcategoryPair(
    parsed.categoria,
    parsed.subcategoria,
  );

  const rawVisual = parsed.analisis_visual;
  let analisisVisual: VisualInspectionDetails | undefined;

  if (rawVisual && typeof rawVisual === 'object') {
    const count =
      typeof rawVisual.cantidad_productos_visibles === 'number' &&
      Number.isFinite(rawVisual.cantidad_productos_visibles)
        ? Math.max(1, Math.trunc(rawVisual.cantidad_productos_visibles))
        : 1;
    const conteoDetallado = sanitizeString(
      rawVisual.conteo_detallado,
      '1 unidad principal visible.',
    );
    const colores = sanitizeStringArray(rawVisual.colores);
    const formaYEstructura = sanitizeString(
      rawVisual.forma_y_estructura,
      'Estructura estándar acorde a la categoría.',
    );
    const materialesYTexturas = sanitizeStringArray(
      rawVisual.materiales_y_texturas,
    );
    const tamanoMinimoEstimado = sanitizeString(
      rawVisual.tamano_minimo_estimado,
      'Estimación visual estándar según proporción del encuadre.',
    );
    const microDetalles = sanitizeString(
      rawVisual.micro_detalles,
      'Sin microdetalles adicionales legibles.',
    );

    analisisVisual = {
      cantidad_productos_visibles: count,
      conteo_detallado: conteoDetallado,
      colores,
      forma_y_estructura: formaYEstructura,
      materiales_y_texturas: materialesYTexturas,
      tamano_minimo_estimado: tamanoMinimoEstimado,
      micro_detalles: microDetalles,
    };
  }

  const fallbackDescription = analisisVisual
    ? `${nombre}. ${analisisVisual.forma_y_estructura} ${analisisVisual.conteo_detallado} ${analisisVisual.tamano_minimo_estimado}`
    : 'Imagen procesada con inspección visual y lista para responder consultas de clientes.';
  const descripcion = sanitizeString(parsed.descripcion, fallbackDescription);

  return {
    nombre,
    categoria,
    subcategoria,
    descripcion,
    clasificacion_comercial: clasificacion,
    ...(analisisVisual ? { analisis_visual: analisisVisual } : {}),
    url: imageUrl,
  };
}

function buildAgentSequence(preferredAgent?: VisionAgentId): VisionAgentId[] {
  return buildOrderedVisionAgentList({
    primaryConfigured: getPrimaryConfiguredVisionAgents(),
    standbyConfigured: getStandbyConfiguredVisionAgents(),
    isCoolingDown: isVisionAgentCoolingDown,
    preferredAgent,
  });
}

async function mapSingleAttemptWithGeminiSdk(options: {
  apiKey: string;
  model: string;
  imageBase64: string;
  mimeType: string;
  imageUrl: string;
  promptText: string;
}): Promise<MappedImageMetadata> {
  const ai = getGeminiClient(options.apiKey);
  const thinkingConfig = getThinkingConfigForModel(options.model);

  const response = await withTimeout(
    ai.models.generateContent({
      model: options.model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: options.mimeType,
              data: options.imageBase64,
            },
          },
          { text: options.promptText },
        ],
      },
      config: {
        systemInstruction: MAPPER_SYSTEM_INSTRUCTION,
        ...(thinkingConfig ? { thinkingConfig } : {}),
        responseMimeType: 'application/json',
        responseSchema: MAPPER_RESPONSE_SCHEMA,
      },
    }),
    GEMINI_REQUEST_TIMEOUT_MS,
    options.model,
  );

  const candidate = response.candidates?.[0];
  const finishReason = String(candidate?.finishReason || '').toUpperCase();
  const blockReason = String(
    response.promptFeedback?.blockReason || '',
  ).toUpperCase();
  if (
    SAFETY_BLOCK_REASONS.has(finishReason) ||
    SAFETY_BLOCK_REASONS.has(blockReason)
  ) {
    throw new GeminiMapError(
      'Esta imagen contiene desnudez explícita, contenido sexual o violencia grave e infringe nuestras políticas de seguridad.',
      'policy',
      {
        policySeverity: 'extreme',
        policyCategory: 'native_safety_block',
        policyReasonKind: 'safety',
      },
    );
  }

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as RawMapperJson;
  return normalizeRawMappedPayload(parsed, options.imageUrl);
}

export async function mapStoredImageWithGemini(options: {
  key?: string;
  imageUrl: string;
  dataBase64?: string;
  mimeType?: string;
  preferredAgent?: VisionAgentId;
  maxAttempts?: number;
  serviceContextHint?: string;
  userInstructions?: readonly string[];
}): Promise<MappedImageMetadata> {
  const primaryAgents = getPrimaryConfiguredVisionAgents();
  const hasOpenRouter = primaryAgents.length > 0;
  const hasGemini = isVisionAgentConfigured('gemini');
  const hasCloudflare = isVisionAgentConfigured('cloudflare');

  if (!hasOpenRouter && !hasGemini && !hasCloudflare) {
    throw new GeminiMapError(
      'Falta OPENROUTER_API_KEY, GEMINI_API_KEY o CLOUDFLARE_WORKERS_AI_API_TOKEN en el servidor (agrégalo en las variables de entorno).',
      'auth',
    );
  }

  const effectivePromptText = buildEffectiveMapperPrompt(
    options.serviceContextHint,
    options.userInstructions,
  );

  let imageBase64 = '';
  let resolvedMimeType = 'image/webp';

  if (options.key && isValidMediaKey(options.key)) {
    try {
      const stored = await readImageFromR2(options.key);
      imageBase64 = stored.buffer.toString('base64');
      resolvedMimeType = stored.contentType || 'image/webp';
    } catch (err) {
      throw new GeminiMapError(
        err instanceof Error ? err.message : 'No se pudo leer la imagen desde R2.',
        'fatal',
      );
    }
  } else if (options.dataBase64) {
    const trimmed = options.dataBase64.trim();
    const commaIdx = trimmed.indexOf(',');
    imageBase64 =
      trimmed.startsWith('data:') && commaIdx !== -1
        ? trimmed.slice(commaIdx + 1)
        : trimmed;
    if (options.mimeType && options.mimeType.startsWith('image/')) {
      resolvedMimeType = options.mimeType;
    }
  } else {
    throw new GeminiMapError('Se requiere una imagen guardada válida para mapear.', 'fatal');
  }

  if (!imageBase64) {
    throw new GeminiMapError('La imagen para mapear está vacía.', 'fatal');
  }

  const agentSequence = buildAgentSequence(options.preferredAgent);
  const geminiModels = resolveCandidateModels();
  const maxAttempts =
    typeof options.maxAttempts === 'number' && options.maxAttempts >= 1
      ? Math.min(6, Math.max(agentSequence.length, Math.trunc(options.maxAttempts)))
      : Math.max(3, agentSequence.length * 2);

  const attemptedAgents: string[] = [];
  let geminiModelIdx = 0;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const agent = agentSequence[(attempt - 1) % agentSequence.length];
    const nextAgent = agentSequence[attempt % agentSequence.length];
    const switchingAgent = nextAgent !== agent;

    if (isOpenRouterAgentId(agent)) {
      try {
        const { payload, model } = await callOpenRouterVisionMapper({
          agentId: agent,
          imageBase64,
          mimeType: resolvedMimeType,
          systemInstruction: MAPPER_SYSTEM_INSTRUCTION,
          promptText: effectivePromptText,
        });
        const tag = `${agent}:${model}`;
        if (!attemptedAgents.includes(tag)) {
          attemptedAgents.push(tag);
        }
        const normalized = normalizeRawMappedPayload(
          payload as RawMapperJson,
          options.imageUrl,
        );
        recordVisionAgentSuccess(agent);
        return normalized;
      } catch (err) {
        if (err instanceof GeminiMapError) {
          throw err;
        }

        const orErr =
          err instanceof OpenRouterVisionCallError
            ? err
            : new OpenRouterVisionCallError(
                err instanceof Error ? err.message : 'Error en OpenRouter Vision',
                'transient',
              );

        if (!attemptedAgents.includes(agent)) {
          attemptedAgents.push(agent);
        }

        if (orErr.kind === 'auth') {
          if ((hasGemini || hasCloudflare) && attempt < maxAttempts) {
            const authCooldownMs = orErr.status === 402 ? 60_000 : 30_000;
            for (const orId of PRIMARY_VISION_AGENT_IDS) {
              recordVisionAgentTransientError(orId, authCooldownMs);
            }
            continue;
          }
          throw new GeminiMapError(orErr.message, 'auth');
        }

        if (attempt < maxAttempts) {
          recordVisionAgentTransientError(
            agent,
            orErr.retryAfterMs ?? (orErr.kind === 'fatal' ? 12_000 : undefined),
          );
          const delayMs = switchingAgent ? 250 : attempt === 1 ? 900 : 2_000;
          await new Promise((resolve) =>
            setTimeout(resolve, delayMs + Math.floor(Math.random() * 200)),
          );
          continue;
        }

        if (orErr.kind === 'transient') {
          recordVisionAgentTransientError(agent, orErr.retryAfterMs);
          throw new GeminiMapError(
            `${orErr.message} (${attemptedAgents.join(' -> ')})`,
            'transient',
          );
        }

        throw new GeminiMapError(orErr.message, 'fatal');
      }
    }

    if (agent === 'cloudflare') {
      try {
        const { payload, model } = await callCloudflareVisionMapper({
          imageBase64,
          mimeType: resolvedMimeType,
          systemInstruction: MAPPER_SYSTEM_INSTRUCTION,
          promptText: effectivePromptText,
        });
        if (!attemptedAgents.includes(`cf:${model}`)) {
          attemptedAgents.push(`cf:${model}`);
        }
        const normalized = normalizeRawMappedPayload(
          payload as RawMapperJson,
          options.imageUrl,
        );
        recordVisionAgentSuccess('cloudflare');
        return normalized;
      } catch (err) {
        if (err instanceof GeminiMapError) {
          throw err;
        }

        const cfErr =
          err instanceof CloudflareVisionCallError
            ? err
            : new CloudflareVisionCallError(
                err instanceof Error ? err.message : 'Error en Cloudflare Workers AI Vision',
                'transient',
              );

        if (!attemptedAgents.includes('cloudflare')) {
          attemptedAgents.push('cloudflare');
        }

        if (cfErr.kind === 'auth') {
          if ((hasOpenRouter || hasGemini) && attempt < maxAttempts) {
            recordVisionAgentTransientError('cloudflare', 30_000);
            continue;
          }
          throw new GeminiMapError(cfErr.message, 'auth');
        }

        if (attempt < maxAttempts) {
          recordVisionAgentTransientError(
            'cloudflare',
            cfErr.retryAfterMs ?? (cfErr.kind === 'fatal' ? 12_000 : undefined),
          );
          const delayMs = switchingAgent ? 250 : attempt === 1 ? 900 : 2_000;
          await new Promise((resolve) =>
            setTimeout(resolve, delayMs + Math.floor(Math.random() * 200)),
          );
          continue;
        }

        if (cfErr.kind === 'transient') {
          recordVisionAgentTransientError('cloudflare', cfErr.retryAfterMs);
          throw new GeminiMapError(
            `${cfErr.message} (${attemptedAgents.join(' -> ')})`,
            'transient',
          );
        }

        throw new GeminiMapError(cfErr.message, 'fatal');
      }
    }

    // Gemini Standby Agent ('gemini-3.1-flash-lite' or explicit GEMINI_MODEL)
    const geminiApiKey = getGeminiApiKey();
    const geminiModel = geminiModels[geminiModelIdx % geminiModels.length];
    geminiModelIdx += 1;

    if (!attemptedAgents.includes(geminiModel)) {
      attemptedAgents.push(geminiModel);
    }

    try {
      const mapped = await mapSingleAttemptWithGeminiSdk({
        apiKey: geminiApiKey,
        model: geminiModel,
        imageBase64,
        mimeType: resolvedMimeType,
        imageUrl: options.imageUrl,
        promptText: effectivePromptText,
      });
      recordVisionAgentSuccess('gemini');
      return mapped;
    } catch (err) {
      if (err instanceof GeminiMapError) {
        throw err;
      }

      const message =
        err instanceof Error ? err.message : 'Error al consultar Gemini';

      if (isAuthErrorMessage(message)) {
        if ((hasOpenRouter || hasCloudflare) && attempt < maxAttempts) {
          recordVisionAgentTransientError('gemini', 30_000);
          continue;
        }
        throw new GeminiMapError(
          'La clave GEMINI_API_KEY fue rechazada o no tiene permisos en el servidor.',
          'auth',
        );
      }

      const modelMissing = isModelNotFoundMessage(message);
      const transient = isTransientGeminiError(message);

      if ((transient || modelMissing) && attempt < maxAttempts) {
        recordVisionAgentTransientError('gemini');
        const baseDelay = switchingAgent
          ? 250
          : attempt === 1
            ? 900
            : attempt === 2
              ? 2_000
              : 3_600;
        const jitter = Math.floor(Math.random() * 250);
        await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter));
        continue;
      }

      const modelsNote =
        attemptedAgents.length > 0 ? ` (${attemptedAgents.join(' -> ')})` : '';

      if (message.includes('503') || message.toUpperCase().includes('UNAVAILABLE')) {
        recordVisionAgentTransientError('gemini');
        throw new GeminiMapError(
          `Saturación temporal 503 en visión${modelsNote}.`,
          'transient',
        );
      }
      if (message.includes('429') || message.toUpperCase().includes('RESOURCE_EXHAUSTED')) {
        recordVisionAgentTransientError('gemini');
        throw new GeminiMapError(
          `Se alcanzó el límite temporal de visión (429)${modelsNote}.`,
          'transient',
        );
      }
      if (transient) {
        recordVisionAgentTransientError('gemini');
        throw new GeminiMapError(
          `Corte o saturación temporal en visión${modelsNote}: ${message.slice(0, 100)}`,
          'transient',
        );
      }
      throw new GeminiMapError(`Error al mapear con visión: ${message.slice(0, 120)}`, 'fatal');
    }
  }

  throw new GeminiMapError('No se pudo completar el mapeo con los agentes de visión.', 'transient');
}

export function cleanTaxonomyLabel(raw: unknown, fallback: string): string {
  const str = typeof raw === 'string' ? raw : '';
  const collapsed = str
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.,;:/\-|·]+|[\s.,;:/\-|·]+$/g, '')
    .trim();
  if (!collapsed) return fallback;
  return collapsed.charAt(0).toUpperCase() + collapsed.slice(1);
}

export function normalizeCategoryAndSubcategoryPair(
  rawCategoria: unknown,
  rawSubcategoria: unknown,
): { categoria: string; subcategoria: string } {
  const catStr = typeof rawCategoria === 'string' ? rawCategoria.trim() : '';
  const subStr = typeof rawSubcategoria === 'string' ? rawSubcategoria.trim() : '';

  if (catStr.includes('·')) {
    const parts = catStr
      .split('·')
      .map((p) => p.trim())
      .filter(Boolean);
    const parentCat = cleanTaxonomyLabel(parts[0], 'General');
    const derivedSub = cleanTaxonomyLabel(
      subStr || parts.slice(1).join(' '),
      parentCat,
    );
    return { categoria: parentCat, subcategoria: derivedSub };
  }

  const categoria = cleanTaxonomyLabel(catStr, 'General');
  const subcategoria = cleanTaxonomyLabel(subStr, categoria);
  return { categoria, subcategoria };
}

function foldTaxonomyKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemSpanishTaxonomyToken(folded: string): string {
  const tokens = folded.split(' ').filter(Boolean);
  if (tokens.length === 0) return '';
  return tokens
    .map((tok) => {
      if (tok.length >= 5 && tok.endsWith('es')) return tok.slice(0, -2);
      if (tok.length >= 4 && tok.endsWith('s')) return tok.slice(0, -1);
      return tok;
    })
    .join(' ');
}

function canonicalizeLabelGroups(
  labels: string[],
  existingPreferred: string[] = [],
): Map<string, string> {
  const stemStats = new Map<
    string,
    { bestLabel: string; bestScore: number; variants: Map<string, number> }
  >();

  for (const label of existingPreferred) {
    const clean = cleanTaxonomyLabel(label, '');
    if (!clean) continue;
    const stem = stemSpanishTaxonomyToken(foldTaxonomyKey(clean));
    if (!stem) continue;
    const current = stemStats.get(stem) ?? {
      bestLabel: clean,
      bestScore: 1000,
      variants: new Map<string, number>(),
    };
    current.variants.set(clean, (current.variants.get(clean) ?? 0) + 1000);
    if (current.variants.get(clean)! >= current.bestScore) {
      current.bestLabel = clean;
      current.bestScore = current.variants.get(clean)!;
    }
    stemStats.set(stem, current);
  }

  for (const label of labels) {
    const clean = cleanTaxonomyLabel(label, 'General');
    const folded = foldTaxonomyKey(clean);
    const stem = stemSpanishTaxonomyToken(folded);
    if (!stem) continue;
    const isPlural = clean.split(/\s+/)[0]?.toLowerCase().endsWith('s') ? 1 : 0;
    const current = stemStats.get(stem) ?? {
      bestLabel: clean,
      bestScore: -1,
      variants: new Map<string, number>(),
    };
    const nextCount = (current.variants.get(clean) ?? 0) + 2 + isPlural;
    current.variants.set(clean, nextCount);
    if (nextCount > current.bestScore) {
      current.bestLabel = clean;
      current.bestScore = nextCount;
    }
    stemStats.set(stem, current);
  }

  const out = new Map<string, string>();
  for (const label of labels) {
    const clean = cleanTaxonomyLabel(label, 'General');
    const stem = stemSpanishTaxonomyToken(foldTaxonomyKey(clean));
    out.set(label, (stem && stemStats.get(stem)?.bestLabel) || clean);
  }
  return out;
}

export interface CatalogCoherenceCandidate {
  clientItemId: string;
  nombre: string;
  categoria: string;
  subcategoria?: string;
  descripcion: string;
  clasificacion_comercial?: CommercialClassification;
}

export interface NormalizedTaxonomyPair {
  categoria: string;
  subcategoria: string;
}

export interface CatalogCoherenceReviewResult {
  wholeBatchIrrelevant: boolean;
  rejectedClientItemIds: string[];
  normalizedTaxonomyByClientId: Record<string, NormalizedTaxonomyPair>;
  reason?: string;
}

const COHERENCE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  propertyOrdering: [
    'whole_batch_irrelevant',
    'rejected_ids',
    'reason',
    'normalized_items',
  ],
  properties: {
    whole_batch_irrelevant: { type: Type.BOOLEAN },
    rejected_ids: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    reason: { type: Type.STRING },
    normalized_items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        propertyOrdering: ['id', 'categoria', 'subcategoria'],
        properties: {
          id: { type: Type.STRING },
          categoria: { type: Type.STRING },
          subcategoria: { type: Type.STRING },
        },
        required: ['id', 'categoria', 'subcategoria'],
      },
    },
  },
  required: [
    'whole_batch_irrelevant',
    'rejected_ids',
    'reason',
    'normalized_items',
  ],
};

const COHERENCE_SYSTEM_INSTRUCTION =
  'Eres el auditor jefe de coherencia comercial y unificador de taxonomía de BotVex API. Evalúas un conjunto de productos ya mapeados aplicando CERO FALSOS POSITIVOS y garantizando que productos literalmente iguales compartan EXACTAMENTE la misma `categoria` y que variantes equivalentes compartan EXACTAMENTE la misma `subcategoria`. Respondes exclusivamente JSON válido en español.';

function buildCoherencePrompt(options: {
  batchItems: CatalogCoherenceCandidate[];
  existingItems?: Array<{
    nombre: string;
    categoria: string;
    subcategoria?: string;
  }>;
  serviceName?: string | null;
  sourceUrl?: string | null;
}): string {
  const existingLines = (options.existingItems ?? [])
    .slice(0, 18)
    .map(
      (p, idx) =>
        `  E${idx + 1}. "${p.nombre}" | cat="${p.categoria}" | subcat="${p.subcategoria || p.categoria}"`,
    )
    .join('\n');

  const batchLines = options.batchItems
    .map(
      (item) =>
        `  - id="${item.clientItemId}" | tipo="${item.clasificacion_comercial || 'producto_vendible'}" | nombre="${item.nombre}" | cat="${item.categoria}" | subcat="${item.subcategoria || item.categoria}" | desc="${item.descripcion.slice(0, 160)}"`,
    )
    .join('\n');

  return (
    'Realiza DOS tareas conjuntas sobre el lote actual:\n\n' +
    'TAREA A — COHERENCIA COMERCIAL (Cero Falsos Positivos):\n' +
    '1) CATÁLOGOS DE PAREDES, PINTURAS O ACABADOS: si el lote muestra 2 o más "superficie_o_material" compatibles entre sí (por ejemplo: pared blanca y pared negra, pisos de distintos tonos, azulejos o telas), o continúa un catálogo existente de acabados/pinturas -> DEDUCE que es un catálogo de acabados y APRUEBA TODO (rejected_ids=[], whole_batch_irrelevant=false).\n' +
    '2) ELEMENTOS ATÍPICOS NO COMERCIALES MEZCLADOS: si hay productos reales vendibles (p. ej. hamburguesas, ropa, calzado) y aparece una "superficie_o_material" suelta (como una pared vacía o suelo) o un gráfico/icono decorativo sin producto -> rechaza SOLO los ids atípicos en rejected_ids (whole_batch_irrelevant=false).\n' +
    '3) NADA VENDIBLE NI COHERENTE: si hay 1 única "superficie_o_material" sin contexto previo que solo es una pared/suelo casual vacío, o si todos los elementos son tomas sueltas sin valor comercial -> whole_batch_irrelevant=true y rejected_ids con todos los ids.\n' +
    '4) CERO FALSOS POSITIVOS: toda tienda multimarca o restaurante variado con "producto_vendible" reales debe aprobarse intacto (rejected_ids=[], whole_batch_irrelevant=false).\n\n' +
    'TAREA B — UNIFICACIÓN ESTRICTA DE CATEGORÍAS Y SUBCATEGORÍAS ("normalized_items"):\n' +
    'Devuelve una entrada `{id, categoria, subcategoria}` para CADA elemento aprobado (también puedes omitir los rechazados).\n' +
    '1) MISMA CATEGORÍA PARA LITERALMENTE LO MISMO: Todos los productos del mismo tipo literal DEBEN compartir EXACTAMENTE el mismo string en `categoria` (en plural estándar y limpio, sin colores ni marcas, sin el carácter "·"). Ejemplo: si unos dicen "Zapato", "Tenis", "Calzado" o "Zapatillas" y todos son zapatos -> UNIFICA todos en `categoria: "Zapatos"`. Si hay hamburguesas variadas -> todas `categoria: "Hamburguesas"`.\n' +
    '2) RESPETA EL CATÁLOGO EXISTENTE: Si existen productos previos con categorías consolidadas (por ejemplo `"Zapatos"`), adapta los nuevos productos equivalentes para usar exactamente la misma `categoria` (y la misma `subcategoria` si coincide el tipo visual).\n' +
    '3) SUBCATEGORÍAS COHERENTES SEGÚN CONTEXTO VISUAL: Asigna en `subcategoria` un nombre limpio, consistente y en español que agrupe los productos equivalentes por su variante o rasgo visual común. Ejemplo: si hay varios zapatos blancos -> todos deben recibir EXACTAMENTE `"Zapatos blancos"`; si hay hamburguesas con triple queso -> `"Hamburguesas con triple queso"`; si hay hamburguesas sencillas con queso -> `"Hamburguesas con queso"`. Nunca crees dos subcategorías distintas con nombres sinónimos para la misma variante.\n\n' +
    (options.serviceName ? `Servicio: ${options.serviceName}\n` : '') +
    (options.sourceUrl ? `URL origen: ${options.sourceUrl}\n` : '') +
    (existingLines ? `Productos ya guardados en el servicio:\n${existingLines}\n` : '') +
    `Elementos del lote (${options.batchItems.length}):\n${batchLines}\n\n` +
    'Responde JSON con {"whole_batch_irrelevant": boolean, "rejected_ids": string[], "reason": string, "normalized_items": [{"id": string, "categoria": string, "subcategoria": string}]}.'
  );
}

export function buildDeterministicNormalizedTaxonomy(
  batchItems: CatalogCoherenceCandidate[],
  rawNormalizedMap: Map<string, NormalizedTaxonomyPair>,
  existingItems?: Array<{
    nombre: string;
    categoria: string;
    subcategoria?: string;
  }>,
): Record<string, NormalizedTaxonomyPair> {
  const existingCats = (existingItems ?? [])
    .map((e) => e.categoria)
    .filter((c) => typeof c === 'string' && c.trim().length > 0);
  const existingSubs = (existingItems ?? [])
    .map((e) => e.subcategoria || '')
    .filter((s) => typeof s === 'string' && s.trim().length > 0);

  const mergedPairs = batchItems.map((item) => {
    const aiOverride = rawNormalizedMap.get(item.clientItemId);
    const pair = normalizeCategoryAndSubcategoryPair(
      aiOverride?.categoria || item.categoria,
      aiOverride?.subcategoria || item.subcategoria,
    );
    return { id: item.clientItemId, ...pair };
  });

  const catCanonMap = canonicalizeLabelGroups(
    mergedPairs.map((p) => p.categoria),
    existingCats,
  );
  const subCanonMap = canonicalizeLabelGroups(
    mergedPairs.map((p) => p.subcategoria),
    existingSubs,
  );

  const result: Record<string, NormalizedTaxonomyPair> = {};
  for (const entry of mergedPairs) {
    result[entry.id] = {
      categoria: catCanonMap.get(entry.categoria) || entry.categoria,
      subcategoria: subCanonMap.get(entry.subcategoria) || entry.subcategoria,
    };
  }
  return result;
}

function normalizeCoherenceResult(
  raw: {
    whole_batch_irrelevant?: unknown;
    rejected_ids?: unknown;
    reason?: unknown;
    normalized_items?: unknown;
  },
  validIds: Set<string>,
  batchItems: CatalogCoherenceCandidate[],
  existingItems?: Array<{
    nombre: string;
    categoria: string;
    subcategoria?: string;
  }>,
): CatalogCoherenceReviewResult {
  const rejectedIds = Array.isArray(raw.rejected_ids)
    ? Array.from(
        new Set(
          raw.rejected_ids
            .filter((v): v is string => typeof v === 'string')
            .map((v) => v.trim())
            .filter((v) => validIds.has(v)),
        ),
      )
    : [];
  const wholeBatchIrrelevant = raw.whole_batch_irrelevant === true;
  const reason =
    typeof raw.reason === 'string' && raw.reason.trim()
      ? raw.reason.trim()
      : undefined;

  const rawNormMap = new Map<string, NormalizedTaxonomyPair>();
  if (Array.isArray(raw.normalized_items)) {
    for (const entry of raw.normalized_items) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const id = typeof rec.id === 'string' ? rec.id.trim() : '';
      if (!id || !validIds.has(id)) continue;
      const pair = normalizeCategoryAndSubcategoryPair(
        rec.categoria,
        rec.subcategoria,
      );
      rawNormMap.set(id, pair);
    }
  }

  return {
    wholeBatchIrrelevant,
    rejectedClientItemIds: wholeBatchIrrelevant
      ? Array.from(validIds)
      : rejectedIds,
    normalizedTaxonomyByClientId: buildDeterministicNormalizedTaxonomy(
      batchItems,
      rawNormMap,
      existingItems,
    ),
    reason,
  };
}

export async function evaluateCatalogCoherenceWithAgents(options: {
  batchItems: CatalogCoherenceCandidate[];
  existingItems?: Array<{
    nombre: string;
    categoria: string;
    subcategoria?: string;
  }>;
  serviceName?: string | null;
  sourceUrl?: string | null;
}): Promise<CatalogCoherenceReviewResult> {
  if (options.batchItems.length === 0) {
    return {
      wholeBatchIrrelevant: false,
      rejectedClientItemIds: [],
      normalizedTaxonomyByClientId: {},
    };
  }

  const validIds = new Set(options.batchItems.map((i) => i.clientItemId));
  const promptText = buildCoherencePrompt(options);
  const coherenceTimeoutMs = options.batchItems.length > 30 ? 35_000 : 22_000;
  const coherenceOpenRouterSchema = {
    type: 'object',
    properties: {
      whole_batch_irrelevant: { type: 'boolean' },
      rejected_ids: { type: 'array', items: { type: 'string' } },
      reason: { type: 'string' },
      normalized_items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            categoria: { type: 'string' },
            subcategoria: { type: 'string' },
          },
          required: ['id', 'categoria', 'subcategoria'],
          additionalProperties: false,
        },
      },
    },
    required: [
      'whole_batch_irrelevant',
      'rejected_ids',
      'reason',
      'normalized_items',
    ],
    additionalProperties: false,
  };

  // Primary: OpenRouter multi-agent pool
  const openRouterPrimaries = getPrimaryConfiguredVisionAgents();
  for (const agentId of openRouterPrimaries) {
    if (isVisionAgentCoolingDown(agentId)) continue;
    const parsed = await callOpenRouterCoherenceJson({
      agentId,
      systemInstruction: COHERENCE_SYSTEM_INSTRUCTION,
      promptText,
      maxTokens: Math.min(4096, Math.max(700, options.batchItems.length * 48)),
      timeoutMs: coherenceTimeoutMs,
      schema: coherenceOpenRouterSchema,
    });
    if (parsed) {
      return normalizeCoherenceResult(
        parsed,
        validIds,
        options.batchItems,
        options.existingItems,
      );
    }
  }

  // Standby insurgent fallback: Gemini agent
  const geminiApiKey = getGeminiApiKey();
  if (geminiApiKey && !isVisionAgentCoolingDown('gemini')) {
    try {
      const model = resolveCandidateModels()[0] || GEMINI_MAPPER_MODEL;
      const ai = getGeminiClient(geminiApiKey);
      const thinkingConfig = getThinkingConfigForModel(model);
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: promptText,
          config: {
            systemInstruction: COHERENCE_SYSTEM_INSTRUCTION,
            ...(thinkingConfig ? { thinkingConfig } : {}),
            responseMimeType: 'application/json',
            responseSchema: COHERENCE_RESPONSE_SCHEMA,
          },
        }),
        coherenceTimeoutMs,
        `coherence:${model}`,
      );
      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<
        string,
        unknown
      >;
      return normalizeCoherenceResult(
        parsed,
        validIds,
        options.batchItems,
        options.existingItems,
      );
    } catch {
      // Deterministic fallback below
    }
  }

  const deterministicNormalized = buildDeterministicNormalizedTaxonomy(
    options.batchItems,
    new Map(),
    options.existingItems,
  );

  // Deterministic fail-open safety net: only reject a lone isolated surface if no AI coherence agent responded
  if (
    options.batchItems.length === 1 &&
    (options.existingItems?.length ?? 0) === 0 &&
    options.batchItems[0].clasificacion_comercial === 'superficie_o_material'
  ) {
    return {
      wholeBatchIrrelevant: true,
      rejectedClientItemIds: [options.batchItems[0].clientItemId],
      normalizedTaxonomyByClientId: deterministicNormalized,
      reason:
        'La imagen muestra únicamente una superficie o pared aislada sin conformar un catálogo de acabados ni exhibir un producto vendible.',
    };
  }

  return {
    wholeBatchIrrelevant: false,
    rejectedClientItemIds: [],
    normalizedTaxonomyByClientId: deterministicNormalized,
  };
}

export interface AdminVisionAgentInfo {
  id: VisionAgentId;
  label: string;
  providerLabel: string;
  role: 'primary' | 'standby';
  model: string;
  configured: boolean;
}

export interface AdminVisionTestResult {
  ok: boolean;
  agentId: VisionAgentId;
  role: 'primary' | 'standby';
  model: string;
  provider?: string;
  durationMs: number;
  usage?: OpenRouterUsageMeta;
  rawJson?: unknown;
  rawText?: string;
  error?: string;
  status?: number;
}

function getAdminAgentRole(agentId: VisionAgentId): 'primary' | 'standby' {
  return (PRIMARY_VISION_AGENT_IDS as readonly string[]).includes(agentId)
    ? 'primary'
    : 'standby';
}

function getAdminAgentModel(agentId: VisionAgentId): string {
  if (isOpenRouterAgentId(agentId)) {
    return resolveOpenRouterVisionModel(agentId);
  }
  if (agentId === 'gemini') {
    return resolveCandidateModels()[0] || GEMINI_MAPPER_MODEL;
  }
  return resolveCloudflareVisionModel();
}

export function isValidVisionAgentId(value: string): value is VisionAgentId {
  return (ALL_VISION_AGENT_IDS as readonly string[]).includes(value);
}

export function listVisionAgentsForAdminTest(): AdminVisionAgentInfo[] {
  return ALL_VISION_AGENT_IDS.map((id) => {
    const role = getAdminAgentRole(id);
    if (isOpenRouterAgentId(id)) {
      return {
        id,
        label: OPENROUTER_AGENT_LABELS[id],
        providerLabel: 'OpenRouter',
        role,
        model: resolveOpenRouterVisionModel(id),
        configured: isVisionAgentConfigured(id),
      };
    }
    if (id === 'gemini') {
      return {
        id,
        label: 'Google Gemini (respaldo)',
        providerLabel: 'Google',
        role,
        model: resolveCandidateModels()[0] || GEMINI_MAPPER_MODEL,
        configured: isVisionAgentConfigured('gemini'),
      };
    }
    return {
      id,
      label: 'Cloudflare Workers AI (respaldo)',
      providerLabel: 'Cloudflare',
      role,
      model: resolveCloudflareVisionModel(),
      configured: isVisionAgentConfigured('cloudflare'),
    };
  });
}

/**
 * Runs a single explicitly chosen vision agent directly for admin diagnostics.
 * Intentionally performs NO fallback to other agents and NO moderation rejection.
 */
export async function runSingleVisionAgentTest(input: {
  agentId: VisionAgentId;
  dataBase64: string;
  mimeType: string;
}): Promise<AdminVisionTestResult> {
  const startedAt = Date.now();
  const role = getAdminAgentRole(input.agentId);
  const configuredModel = getAdminAgentModel(input.agentId);

  if (isOpenRouterAgentId(input.agentId)) {
    try {
      const result = await callOpenRouterVisionMapper({
        agentId: input.agentId,
        imageBase64: input.dataBase64,
        mimeType: input.mimeType,
        systemInstruction: MAPPER_SYSTEM_INSTRUCTION,
        promptText: MAPPER_PROMPT_TEXT,
      });
      return {
        ok: true,
        agentId: input.agentId,
        role,
        model: result.model,
        provider: result.provider,
        durationMs: Date.now() - startedAt,
        usage: result.usage,
        rawJson: result.payload,
        rawText: result.rawText,
      };
    } catch (err) {
      const durationMs = Date.now() - startedAt;
      if (err instanceof OpenRouterVisionCallError) {
        return {
          ok: false,
          agentId: input.agentId,
          role,
          model: configuredModel,
          durationMs,
          status: err.status,
          rawText: err.rawError,
          error: err.message,
        };
      }
      return {
        ok: false,
        agentId: input.agentId,
        role,
        model: configuredModel,
        durationMs,
        status: 500,
        error: err instanceof Error ? err.message : 'Error al probar OpenRouter.',
      };
    }
  }

  if (input.agentId === 'cloudflare') {
    try {
      const result = await callCloudflareVisionMapper({
        imageBase64: input.dataBase64,
        mimeType: input.mimeType,
        systemInstruction: MAPPER_SYSTEM_INSTRUCTION,
        promptText: MAPPER_PROMPT_TEXT,
      });
      return {
        ok: true,
        agentId: 'cloudflare',
        role,
        model: result.model,
        provider: 'Cloudflare',
        durationMs: Date.now() - startedAt,
        rawJson: result.payload,
        rawText: JSON.stringify(result.payload, null, 2),
      };
    } catch (err) {
      const durationMs = Date.now() - startedAt;
      if (err instanceof CloudflareVisionCallError) {
        return {
          ok: false,
          agentId: 'cloudflare',
          role,
          model: configuredModel,
          provider: 'Cloudflare',
          durationMs,
          status: err.status,
          error: err.message,
        };
      }
      return {
        ok: false,
        agentId: 'cloudflare',
        role,
        model: configuredModel,
        provider: 'Cloudflare',
        durationMs,
        status: 500,
        error:
          err instanceof Error
            ? err.message
            : 'Error al probar Cloudflare Workers AI.',
      };
    }
  }

  // Gemini standby direct test (no moderation throw)
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      ok: false,
      agentId: 'gemini',
      role,
      model: configuredModel,
      provider: 'Google',
      durationMs: Date.now() - startedAt,
      status: 401,
      error: 'Falta GEMINI_API_KEY en el servidor.',
    };
  }

  try {
    const ai = getGeminiClient(apiKey);
    const thinkingConfig = getThinkingConfigForModel(configuredModel);
    const response = await withTimeout(
      ai.models.generateContent({
        model: configuredModel,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.dataBase64,
              },
            },
            { text: MAPPER_PROMPT_TEXT },
          ],
        },
        config: {
          systemInstruction: MAPPER_SYSTEM_INSTRUCTION,
          ...(thinkingConfig ? { thinkingConfig } : {}),
          responseMimeType: 'application/json',
          responseSchema: MAPPER_RESPONSE_SCHEMA,
        },
      }),
      GEMINI_REQUEST_TIMEOUT_MS,
      configuredModel,
    );

    const candidate = response.candidates?.[0];
    const finishReason = String(candidate?.finishReason || '').toUpperCase();
    const blockReason = String(
      response.promptFeedback?.blockReason || '',
    ).toUpperCase();
    const usageMeta = response.usageMetadata;
    const usage: OpenRouterUsageMeta | undefined = usageMeta
      ? {
          promptTokens:
            typeof usageMeta.promptTokenCount === 'number'
              ? usageMeta.promptTokenCount
              : undefined,
          completionTokens:
            typeof usageMeta.candidatesTokenCount === 'number'
              ? usageMeta.candidatesTokenCount
              : undefined,
          totalTokens:
            typeof usageMeta.totalTokenCount === 'number'
              ? usageMeta.totalTokenCount
              : undefined,
        }
      : undefined;

    if (
      SAFETY_BLOCK_REASONS.has(finishReason) ||
      SAFETY_BLOCK_REASONS.has(blockReason)
    ) {
      const blockedPayload = {
        blocked_by_provider_safety: true,
        finishReason: finishReason || null,
        blockReason: blockReason || null,
      };
      return {
        ok: true,
        agentId: 'gemini',
        role,
        model: configuredModel,
        provider: 'Google',
        durationMs: Date.now() - startedAt,
        usage,
        rawJson: blockedPayload,
        rawText: JSON.stringify(blockedPayload, null, 2),
      };
    }

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        ok: false,
        agentId: 'gemini',
        role,
        model: configuredModel,
        provider: 'Google',
        durationMs: Date.now() - startedAt,
        status: 502,
        error: 'Gemini devolvió una respuesta vacía.',
      };
    }

    let parsed: unknown = null;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        agentId: 'gemini',
        role,
        model: configuredModel,
        provider: 'Google',
        durationMs: Date.now() - startedAt,
        status: 502,
        rawText,
        error: 'Gemini no devolvió un JSON válido.',
      };
    }

    return {
      ok: true,
      agentId: 'gemini',
      role,
      model: configuredModel,
      provider: 'Google',
      durationMs: Date.now() - startedAt,
      usage,
      rawJson: parsed,
      rawText,
    };
  } catch (err) {
    return {
      ok: false,
      agentId: 'gemini',
      role,
      model: configuredModel,
      provider: 'Google',
      durationMs: Date.now() - startedAt,
      status: 502,
      error: err instanceof Error ? err.message : 'Error al probar Gemini.',
    };
  }
}
