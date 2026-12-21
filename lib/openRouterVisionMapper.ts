export type OpenRouterAgentId =
  | 'openrouter_1'
  | 'openrouter_2'
  | 'openrouter_3';

export type OpenRouterCommercialClassification =
  | 'producto_vendible'
  | 'superficie_o_material'
  | 'vacio_o_solido'
  | 'numeros_o_datos'
  | 'entorno_sin_producto'
  | 'peligroso_o_prohibido';

export interface OpenRouterVisionModerationResult {
  aprobada?: boolean;
  severidad?: 'none' | 'moderate' | 'extreme';
  clasificacion_comercial?: OpenRouterCommercialClassification;
  categoria?: string;
  motivo_usuario?: string;
}

export interface OpenRouterVisionRawPayload {
  moderacion?: OpenRouterVisionModerationResult;
  analisis_visual?: {
    cantidad_productos_visibles?: number;
    conteo_detallado?: string;
    colores?: string[];
    forma_y_estructura?: string;
    materiales_y_texturas?: string[];
    tamano_minimo_estimado?: string;
    micro_detalles?: string;
  };
  nombre?: string;
  categoria?: string;
  subcategoria?: string;
  descripcion?: string;
}

export interface OpenRouterUsageMeta {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number;
}

export const OPENROUTER_CHAT_COMPLETIONS_URL =
  'https://openrouter.ai/api/v1/chat/completions';

export const DEFAULT_OPENROUTER_MODELS: Record<OpenRouterAgentId, string> = {
  openrouter_1: 'qwen/qwen4-35b-a3b',
  openrouter_2: 'google/gemma-4-26b-a4b-it',
  openrouter_3: 'mistralai/mistral-small-3.2-24b-instruct',
};

export const OPENROUTER_AGENT_LABELS: Record<OpenRouterAgentId, string> = {
  openrouter_1: 'OpenRouter 1 · Qwen 4 35B',
  openrouter_2: 'OpenRouter 2 · Gemma 4 26B',
  openrouter_3: 'OpenRouter 3 · Mistral Small 3.2',
};

const OPENROUTER_VISION_TIMEOUT_MS = 45_000;
const OPENROUTER_MAX_TOKENS = 1_500;

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim();
}

export function isUsableOpenRouterSecret(value: string): boolean {
  return Boolean(
    value && !/^(TU_|YOUR_|CHANGE_ME|REPLACE_|EXAMPLE_)/i.test(value),
  );
}

export function getOpenRouterApiKey(): string {
  const key = cleanEnv(process.env.OPENROUTER_API_KEY);
  return isUsableOpenRouterSecret(key) ? key : '';
}

export function isOpenRouterAgentId(value: string): value is OpenRouterAgentId {
  return (
    value === 'openrouter_1' ||
    value === 'openrouter_2' ||
    value === 'openrouter_3'
  );
}

export function resolveOpenRouterVisionModel(
  agentId: OpenRouterAgentId,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const envKey =
    agentId === 'openrouter_1'
      ? 'OPENROUTER_MODEL_1'
      : agentId === 'openrouter_2'
        ? 'OPENROUTER_MODEL_2'
        : 'OPENROUTER_MODEL_3';
  const custom = cleanEnv(env[envKey]);
  return custom || DEFAULT_OPENROUTER_MODELS[agentId];
}

export class OpenRouterVisionCallError extends Error {
  readonly status: number;
  readonly kind: 'transient' | 'auth' | 'fatal';
  readonly retryAfterMs?: number;
  readonly rawError?: string;

  constructor(
    message: string,
    kind: 'transient' | 'auth' | 'fatal',
    status = 500,
    retryAfterMs?: number,
    rawError?: string,
  ) {
    super(message);
    this.name = 'OpenRouterVisionCallError';
    this.kind = kind;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
    this.rawError = rawError;
  }
}

export const CATALOG_MAPPER_JSON_SCHEMA = {
  type: 'object',
  properties: {
    moderacion: {
      type: 'object',
      properties: {
        aprobada: { type: 'boolean' },
        severidad: {
          type: 'string',
          enum: ['none', 'moderate', 'extreme'],
        },
        clasificacion_comercial: {
          type: 'string',
          enum: [
            'producto_vendible',
            'superficie_o_material',
            'vacio_o_solido',
            'numeros_o_datos',
            'entorno_sin_producto',
            'peligroso_o_prohibido',
          ],
        },
        categoria: { type: 'string' },
        motivo_usuario: { type: 'string' },
      },
      required: [
        'aprobada',
        'severidad',
        'clasificacion_comercial',
        'categoria',
        'motivo_usuario',
      ],
      additionalProperties: false,
    },
    analisis_visual: {
      type: 'object',
      properties: {
        cantidad_productos_visibles: { type: 'integer' },
        conteo_detallado: { type: 'string' },
        colores: {
          type: 'array',
          items: { type: 'string' },
        },
        forma_y_estructura: { type: 'string' },
        materiales_y_texturas: {
          type: 'array',
          items: { type: 'string' },
        },
        tamano_minimo_estimado: { type: 'string' },
        micro_detalles: { type: 'string' },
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
      additionalProperties: false,
    },
    nombre: { type: 'string' },
    categoria: { type: 'string' },
    subcategoria: { type: 'string' },
    descripcion: { type: 'string' },
  },
  required: [
    'moderacion',
    'analisis_visual',
    'nombre',
    'categoria',
    'subcategoria',
    'descripcion',
  ],
  additionalProperties: false,
};

function parseRetryAfterMs(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const trimmed = headerValue.trim();
  if (!trimmed) return undefined;
  const numeric = Number(trimmed);
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.min(30_000, Math.max(1_000, Math.ceil(numeric * 1000)));
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diff = dateMs - Date.now();
    if (diff > 0) {
      return Math.min(30_000, Math.max(1_000, diff));
    }
  }
  return undefined;
}

export function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function buildOpenRouterHeaders(apiKey: string): Record<string, string> {
  const appUrl = cleanEnv(process.env.APP_URL) || cleanEnv(process.env.RENDER_EXTERNAL_URL);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'X-Title': 'BotVex API',
  };
  if (appUrl && /^https?:\/\//i.test(appUrl)) {
    headers['HTTP-Referer'] = appUrl;
  }
  return headers;
}

export function extractOpenRouterUsage(raw: unknown): OpenRouterUsageMeta | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const u = raw as Record<string, unknown>;
  const promptTokens =
    typeof u.prompt_tokens === 'number' && Number.isFinite(u.prompt_tokens)
      ? u.prompt_tokens
      : undefined;
  const completionTokens =
    typeof u.completion_tokens === 'number' && Number.isFinite(u.completion_tokens)
      ? u.completion_tokens
      : undefined;
  const totalTokens =
    typeof u.total_tokens === 'number' && Number.isFinite(u.total_tokens)
      ? u.total_tokens
      : undefined;
  const costUsd =
    typeof u.cost === 'number' && Number.isFinite(u.cost)
      ? u.cost
      : undefined;
  if (
    promptTokens === undefined &&
    completionTokens === undefined &&
    totalTokens === undefined &&
    costUsd === undefined
  ) {
    return undefined;
  }
  return { promptTokens, completionTokens, totalTokens, costUsd };
}

function classifyOpenRouterHttpError(
  status: number,
  bodyText: string,
  model: string,
  retryAfterHeader: string | null,
): OpenRouterVisionCallError {
  const retryAfterMs = parseRetryAfterMs(retryAfterHeader);
  let detail = bodyText.slice(0, 320);
  try {
    const parsed = JSON.parse(bodyText) as {
      error?: { message?: unknown; code?: unknown };
    };
    if (typeof parsed?.error?.message === 'string' && parsed.error.message.trim()) {
      detail = parsed.error.message.trim().slice(0, 260);
    }
  } catch {
    // keep raw snippet
  }

  if (status === 401 || status === 402 || status === 403) {
    const reason =
      status === 402
        ? `Créditos insuficientes en OpenRouter (${model}): ${detail}`
        : `La clave OPENROUTER_API_KEY fue rechazada o sin permisos (${status}): ${detail}`;
    return new OpenRouterVisionCallError(reason, 'auth', status, retryAfterMs, detail);
  }

  if (
    status === 429 ||
    status === 408 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return new OpenRouterVisionCallError(
      `OpenRouter (${model}) devolvió HTTP ${status}: ${detail}`,
      'transient',
      status,
      retryAfterMs,
      detail,
    );
  }

  return new OpenRouterVisionCallError(
    `Error en OpenRouter (${model}, HTTP ${status}): ${detail}`,
    'fatal',
    status,
    retryAfterMs,
    detail,
  );
}

async function performOpenRouterVisionRequest(options: {
  apiKey: string;
  model: string;
  dataUri: string;
  systemInstruction: string;
  promptText: string;
  responseFormatMode: 'json_schema' | 'json_object';
}): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    OPENROUTER_VISION_TIMEOUT_MS,
  );

  const responseFormat =
    options.responseFormatMode === 'json_schema'
      ? {
          type: 'json_schema',
          json_schema: {
            name: 'search_link_image_catalog_map',
            strict: true,
            schema: CATALOG_MAPPER_JSON_SCHEMA,
          },
        }
      : { type: 'json_object' };

  try {
    return await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: buildOpenRouterHeaders(options.apiKey),
      body: JSON.stringify({
        model: options.model,
        temperature: 0.1,
        max_tokens: OPENROUTER_MAX_TOKENS,
        messages: [
          {
            role: 'system',
            content: options.systemInstruction,
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: options.promptText,
              },
              {
                type: 'image_url',
                image_url: {
                  url: options.dataUri,
                },
              },
            ],
          },
        ],
        response_format: responseFormat,
      }),
    });
  } catch (err) {
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));
    const msg = isAbort
      ? `DEADLINE_EXCEEDED: OpenRouter (${options.model}) superó ${Math.round(OPENROUTER_VISION_TIMEOUT_MS / 1000)}s`
      : err instanceof Error
        ? `Error de red al consultar OpenRouter (${options.model}): ${err.message}`
        : `Error de red al consultar OpenRouter (${options.model}).`;
    throw new OpenRouterVisionCallError(msg, 'transient', 504);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function callOpenRouterVisionMapper(options: {
  agentId: OpenRouterAgentId;
  imageBase64: string;
  mimeType: string;
  systemInstruction: string;
  promptText: string;
}): Promise<{
  payload: OpenRouterVisionRawPayload;
  model: string;
  provider?: string;
  usage?: OpenRouterUsageMeta;
  rawText: string;
}> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    throw new OpenRouterVisionCallError(
      'Falta OPENROUTER_API_KEY en el servidor.',
      'auth',
      401,
    );
  }

  const model = resolveOpenRouterVisionModel(options.agentId);
  const dataUri = `data:${options.mimeType || 'image/webp'};base64,${options.imageBase64}`;

  let response = await performOpenRouterVisionRequest({
    apiKey,
    model,
    dataUri,
    systemInstruction: options.systemInstruction,
    promptText: options.promptText,
    responseFormatMode: 'json_schema',
  });

  // Fallback to json_object only if the upstream provider explicitly rejects json_schema (HTTP 400).
  if (response.status === 400) {
    const errPreview = await response.clone().text().catch(() => '');
    if (/json_schema|response_format|schema|structured/i.test(errPreview)) {
      response = await performOpenRouterVisionRequest({
        apiKey,
        model,
        dataUri,
        systemInstruction: options.systemInstruction,
        promptText: options.promptText,
        responseFormatMode: 'json_object',
      });
    }
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw classifyOpenRouterHttpError(
      response.status,
      bodyText,
      model,
      response.headers.get('retry-after'),
    );
  }

  let body: {
    model?: string;
    provider?: string;
    usage?: unknown;
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  try {
    body = (await response.json()) as typeof body;
  } catch {
    throw new OpenRouterVisionCallError(
      `Respuesta inválida (no JSON) desde OpenRouter (${model}).`,
      'transient',
      502,
    );
  }

  const contentRaw = body.choices?.[0]?.message?.content;
  const rawText = typeof contentRaw === 'string' ? stripJsonFence(contentRaw) : '';
  if (!rawText) {
    throw new OpenRouterVisionCallError(
      `OpenRouter (${model}) devolvió una respuesta vacía.`,
      'transient',
      502,
    );
  }

  let payload: OpenRouterVisionRawPayload;
  try {
    payload = JSON.parse(rawText) as OpenRouterVisionRawPayload;
  } catch {
    throw new OpenRouterVisionCallError(
      `OpenRouter (${model}) no devolvió JSON válido: ${rawText.slice(0, 180)}`,
      'transient',
      502,
      undefined,
      rawText.slice(0, 500),
    );
  }

  return {
    payload,
    model: typeof body.model === 'string' && body.model.trim() ? body.model : model,
    provider: typeof body.provider === 'string' && body.provider.trim() ? body.provider : undefined,
    usage: extractOpenRouterUsage(body.usage),
    rawText,
  };
}

export async function callOpenRouterCoherenceJson(options: {
  agentId: OpenRouterAgentId;
  systemInstruction: string;
  promptText: string;
  maxTokens: number;
  timeoutMs: number;
  schema: Record<string, unknown>;
}): Promise<Record<string, unknown> | null> {
  const apiKey = getOpenRouterApiKey();
  if (!apiKey) return null;

  const model = resolveOpenRouterVisionModel(options.agentId);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    const res = await fetch(OPENROUTER_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: buildOpenRouterHeaders(apiKey),
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: options.maxTokens,
        messages: [
          { role: 'system', content: options.systemInstruction },
          { role: 'user', content: options.promptText },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'catalog_coherence_review',
            strict: true,
            schema: options.schema,
          },
        },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = stripJsonFence(data.choices?.[0]?.message?.content || '');
    if (!content) return null;
    return JSON.parse(content) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
