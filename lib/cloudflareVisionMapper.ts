export type CloudflareCommercialClassification =
  | 'producto_vendible'
  | 'superficie_o_material'
  | 'vacio_o_solido'
  | 'numeros_o_datos'
  | 'entorno_sin_producto'
  | 'peligroso_o_prohibido';

export interface CloudflareVisionModerationResult {
  aprobada?: boolean;
  severidad?: 'none' | 'moderate' | 'extreme';
  clasificacion_comercial?: CloudflareCommercialClassification;
  categoria?: string;
  motivo_usuario?: string;
}

export interface CloudflareVisionRawPayload {
  moderacion?: CloudflareVisionModerationResult;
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

export const DEFAULT_CLOUDFLARE_VISION_MODEL =
  '@cf/mistralai/mistral-small-3.1-24b-instruct';

const CLOUDFLARE_VISION_TIMEOUT_MS = 45_000;

function cleanEnv(value: string | undefined): string {
  return (value || '').trim().replace(/^["']|["']$/g, '').trim();
}

function isUsableSecret(value: string): boolean {
  return Boolean(
    value &&
      !/^(TU_|YOUR_|CHANGE_ME|REPLACE_|EXAMPLE_)/i.test(value),
  );
}

export function getCloudflareVisionCredentials(): {
  accountId: string;
  apiToken: string;
} | null {
  const accountId =
    cleanEnv(process.env.CLOUDFLARE_ACCOUNT_ID) ||
    cleanEnv(process.env.R2_ACCOUNT_ID);
  const apiToken = cleanEnv(process.env.CLOUDFLARE_WORKERS_AI_API_TOKEN);
  if (!isUsableSecret(accountId) || !isUsableSecret(apiToken)) {
    return null;
  }
  return { accountId, apiToken };
}

export function isCloudflareVisionConfigured(): boolean {
  return getCloudflareVisionCredentials() !== null;
}

export function resolveCloudflareVisionModel(): string {
  const custom = cleanEnv(process.env.CLOUDFLARE_VISION_MODEL);
  return custom || DEFAULT_CLOUDFLARE_VISION_MODEL;
}

export class CloudflareVisionCallError extends Error {
  readonly status: number;
  readonly kind: 'transient' | 'auth' | 'fatal';
  readonly retryAfterMs?: number;

  constructor(
    message: string,
    kind: 'transient' | 'auth' | 'fatal',
    status = 500,
    retryAfterMs?: number,
  ) {
    super(message);
    this.name = 'CloudflareVisionCallError';
    this.kind = kind;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

const CLOUDFLARE_MAPPER_JSON_SCHEMA = {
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
    return Math.min(60_000, Math.max(1_000, Math.ceil(numeric * 1000)));
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diff = dateMs - Date.now();
    if (diff > 0) {
      return Math.min(60_000, Math.max(1_000, diff));
    }
  }
  return undefined;
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export async function callCloudflareVisionMapper(options: {
  imageBase64: string;
  mimeType: string;
  systemInstruction: string;
  promptText: string;
}): Promise<{ payload: CloudflareVisionRawPayload; model: string }> {
  const creds = getCloudflareVisionCredentials();
  if (!creds) {
    throw new CloudflareVisionCallError(
      'Falta CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_WORKERS_AI_API_TOKEN en el servidor.',
      'auth',
      401,
    );
  }

  const model = resolveCloudflareVisionModel();
  const dataUri = `data:${options.mimeType || 'image/webp'};base64,${options.imageBase64}`;
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    creds.accountId,
  )}/ai/v1/chat/completions`;

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    CLOUDFLARE_VISION_TIMEOUT_MS,
  );

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${creds.apiToken}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 900,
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
                  url: dataUri,
                },
              },
            ],
          },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: {
            name: 'search_link_image_catalog_map',
            strict: true,
            schema: CLOUDFLARE_MAPPER_JSON_SCHEMA,
          },
        },
      }),
    });
  } catch (err) {
    const isAbort =
      err instanceof Error &&
      (err.name === 'AbortError' || err.message.toLowerCase().includes('abort'));
    const msg = isAbort
      ? `DEADLINE_EXCEEDED: Cloudflare (${model}) superó ${Math.round(
          CLOUDFLARE_VISION_TIMEOUT_MS / 1000,
        )}s`
      : err instanceof Error
        ? `FETCH FAILED en Cloudflare (${model}): ${err.message}`
        : `Error de red al consultar Cloudflare (${model})`;
    throw new CloudflareVisionCallError(msg, 'transient', 504);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const retryAfterMs = parseRetryAfterMs(response.headers.get('retry-after'));
    const errBody = await response.text().catch(() => '');
    const lowerErr = errBody.toLowerCase();

    if (response.status === 401 || response.status === 403) {
      throw new CloudflareVisionCallError(
        'El token CLOUDFLARE_WORKERS_AI_API_TOKEN fue rechazado o no tiene permisos de Workers AI.',
        'auth',
        response.status,
      );
    }

    const isDailyNeuronQuota =
      lowerErr.includes('neuron') ||
      lowerErr.includes('daily free allocation') ||
      lowerErr.includes('quota');

    if (
      response.status === 402 ||
      response.status === 429 ||
      response.status === 500 ||
      response.status === 502 ||
      response.status === 503 ||
      response.status === 504 ||
      isDailyNeuronQuota ||
      lowerErr.includes('rate_limit') ||
      lowerErr.includes('capacity') ||
      lowerErr.includes('overloaded') ||
      lowerErr.includes('json')
    ) {
      // Back off longer when Cloudflare daily free Neurons run out so Gemini + Groq carry the load cleanly
      const cooldownMs = isDailyNeuronQuota || response.status === 402
        ? 120_000
        : retryAfterMs;
      throw new CloudflareVisionCallError(
        `Cloudflare (${model}) devolvió ${response.status}: ${errBody.slice(0, 140)}`,
        'transient',
        response.status,
        cooldownMs,
      );
    }

    throw new CloudflareVisionCallError(
      `Cloudflare (${model}) devolvió error ${response.status}: ${errBody.slice(0, 140)}`,
      'fatal',
      response.status,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
    result?: { response?: string | null };
  };

  const rawText =
    typeof data.choices?.[0]?.message?.content === 'string'
      ? data.choices[0].message.content
      : typeof data.result?.response === 'string'
        ? data.result.response
        : '';

  const rawContent = stripJsonFence(rawText);

  if (!rawContent) {
    throw new CloudflareVisionCallError(
      `Cloudflare (${model}) devolvió una respuesta vacía.`,
      'transient',
      502,
    );
  }

  try {
    const parsed = JSON.parse(rawContent) as CloudflareVisionRawPayload;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('JSON inválido');
    }
    return { payload: parsed, model };
  } catch {
    throw new CloudflareVisionCallError(
      `Cloudflare (${model}) no devolvió un JSON válido.`,
      'transient',
      502,
    );
  }
}
