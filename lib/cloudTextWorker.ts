export const OPENROUTER_CHAT_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
export const GROQ_CHAT_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

export const TEXT_MODEL_PRIMARY_OPENROUTER = 'google/gemini-2.5-flash-lite';
export const TEXT_MODEL_BACKUP_GROQ = 'meta-llama/llama-4-scout-17b-16e-instruct';
export const TEXT_MODEL_BACKUP_OPENROUTER_NANO = 'openai/gpt-5-nano';
export const TEXT_MODEL_BACKUP_OPENROUTER_MISTRAL = 'mistralai/mistral-small-2603';

export const DEFAULT_MAX_TEXT_OUTPUT_TOKENS = 1000;
export const MAX_ALLOWED_TEXT_OUTPUT_TOKENS = 1500;
export const MAX_TEXT_MESSAGES = 32;
export const MAX_TEXT_MESSAGE_CHARS = 24_000;
export const MAX_TOTAL_INPUT_CHARS = 60_000;
export const TEXT_REQUEST_TIMEOUT_MS = 22_000;
export const MAX_BOT_INSTRUCTIONS_CHARS = 1_000;

export function sanitizeBotInstructions(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim()
    .slice(0, MAX_BOT_INSTRUCTIONS_CHARS);
}

export function mergeBotInstructionsIntoMessages(
  messages: TextChatMessage[],
  rawSavedInstructions: string,
): TextChatMessage[] {
  const saved = sanitizeBotInstructions(rawSavedInstructions);
  if (!saved) return messages;

  const cloned = messages.map((m) => ({ ...m }));
  const firstSystemIndex = cloned.findIndex((m) => m.role === 'system');
  if (firstSystemIndex >= 0) {
    const existing = cloned[firstSystemIndex].content.trim();
    if (!existing) {
      cloned[firstSystemIndex].content = saved;
    } else if (!existing.includes(saved)) {
      cloned[firstSystemIndex].content = `${saved}\n\n${existing}`;
    }
    return cloned;
  }

  return [{ role: 'system', content: saved }, ...cloned];
}

export type TextProviderName = 'openrouter' | 'groq';
export type TextChatRole = 'system' | 'user' | 'assistant';

export interface TextChatMessage {
  role: TextChatRole;
  content: string;
}

export interface TextProviderTarget {
  provider: TextProviderName;
  endpoint: string;
  apiKey: string;
  model: string;
  minimalReasoning?: boolean;
}

export interface NormalizedCloudTextRequest {
  messages: TextChatMessage[];
  maxTokens: number;
  temperature: number;
  jsonMode: boolean;
  estimatedInputTokens: number;
}

export interface CloudTextSuccessResult {
  ok: true;
  text: string;
  provider: TextProviderName;
  model: string;
  latencyMs: number;
  attempts: number;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface CloudTextErrorResult {
  ok: false;
  status: number;
  code?: string;
  error: string;
}

export type CloudTextResult = CloudTextSuccessResult | CloudTextErrorResult;

export interface CloudTextStatusResult {
  ok: true;
  configured: {
    openRouter: boolean;
    groq: boolean;
    providersCount: number;
  };
  models: Array<{ provider: TextProviderName; model: string }>;
}

function cleanEnvValue(raw: string | undefined): string {
  return String(raw || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function buildTextProviderChain(
  env: Record<string, string | undefined> = process.env,
): TextProviderTarget[] {
  const openRouterKey = cleanEnvValue(env.OPENROUTER_API_KEY);
  const groqKey = cleanEnvValue(env.GROQ_API_KEY);
  const targets: TextProviderTarget[] = [];

  // 1. Primary: google/gemini-2.5-flash-lite (OpenRouter)
  if (openRouterKey) {
    targets.push({
      provider: 'openrouter',
      endpoint: OPENROUTER_CHAT_ENDPOINT,
      apiKey: openRouterKey,
      model: TEXT_MODEL_PRIMARY_OPENROUTER,
    });
  }

  // 2. Backup 1: meta-llama/llama-4-scout-17b-16e-instruct (Groq direct — distinct provider)
  if (groqKey) {
    targets.push({
      provider: 'groq',
      endpoint: GROQ_CHAT_ENDPOINT,
      apiKey: groqKey,
      model: TEXT_MODEL_BACKUP_GROQ,
    });
  }

  // 3. Backup 2: openai/gpt-5-nano (OpenRouter — minimal reasoning for instant reply & low cost)
  if (openRouterKey) {
    targets.push({
      provider: 'openrouter',
      endpoint: OPENROUTER_CHAT_ENDPOINT,
      apiKey: openRouterKey,
      model: TEXT_MODEL_BACKUP_OPENROUTER_NANO,
      minimalReasoning: true,
    });
  }

  // 4. Backup 3: mistralai/mistral-small-2603 (OpenRouter)
  if (openRouterKey) {
    targets.push({
      provider: 'openrouter',
      endpoint: OPENROUTER_CHAT_ENDPOINT,
      apiKey: openRouterKey,
      model: TEXT_MODEL_BACKUP_OPENROUTER_MISTRAL,
    });
  }

  return targets;
}

export function getCloudTextStatus(
  env: Record<string, string | undefined> = process.env,
): CloudTextStatusResult {
  const targets = buildTextProviderChain(env);
  return {
    ok: true,
    configured: {
      openRouter: Boolean(cleanEnvValue(env.OPENROUTER_API_KEY)),
      groq: Boolean(cleanEnvValue(env.GROQ_API_KEY)),
      providersCount: targets.length,
    },
    models: targets.map((t) => ({ provider: t.provider, model: t.model })),
  };
}

export function estimateTextTokens(text: string): number {
  const len = text.length;
  if (len === 0) return 0;
  return Math.max(1, Math.ceil(len / 3.6));
}

function sanitizeMessageText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, MAX_TEXT_MESSAGE_CHARS);
}

function normalizeRole(raw: unknown): TextChatRole | null {
  if (typeof raw !== 'string') return null;
  const role = raw.trim().toLowerCase();
  if (role === 'system' || role === 'user' || role === 'assistant') {
    return role;
  }
  return null;
}

function clampTemperature(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 0.4;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 0.4;
  return Math.min(1.5, Math.max(0, Number(parsed.toFixed(2))));
}

function clampMaxTokens(raw: unknown, planMaxOutputTokens: number): number {
  const ceiling = Math.min(
    MAX_ALLOWED_TEXT_OUTPUT_TOKENS,
    Math.max(64, Math.trunc(planMaxOutputTokens || DEFAULT_MAX_TEXT_OUTPUT_TOKENS)),
  );
  if (raw === undefined || raw === null || raw === '') {
    return ceiling;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return ceiling;
  }
  return Math.min(ceiling, Math.max(32, Math.trunc(parsed)));
}

export function normalizeCloudTextRequest(
  body: Record<string, unknown>,
  options?: { planMaxOutputTokens?: number },
): { ok: true; value: NormalizedCloudTextRequest } | CloudTextErrorResult {
  const messages: TextChatMessage[] = [];
  const rawSystemPrompt = sanitizeMessageText(body.systemPrompt ?? body.system_prompt ?? body.instructions);

  if (Array.isArray(body.messages) && body.messages.length > 0) {
    if (body.messages.length > MAX_TEXT_MESSAGES) {
      return {
        ok: false,
        status: 400,
        error: `Demasiados mensajes en la conversación (máx. ${MAX_TEXT_MESSAGES}).`,
      };
    }

    let hasSystem = false;
    for (const entry of body.messages) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const item = entry as Record<string, unknown>;
      const role = normalizeRole(item.role);
      const content = sanitizeMessageText(item.content);
      if (!role || !content) continue;
      if (role === 'system') hasSystem = true;
      messages.push({ role, content });
    }

    if (rawSystemPrompt && !hasSystem) {
      messages.unshift({ role: 'system', content: rawSystemPrompt });
    }
  } else {
    if (rawSystemPrompt) {
      messages.push({ role: 'system', content: rawSystemPrompt });
    }

    if (Array.isArray(body.history)) {
      for (const entry of body.history.slice(-16)) {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
        const item = entry as Record<string, unknown>;
        const role = normalizeRole(item.role);
        const content = sanitizeMessageText(item.content);
        if (!role || role === 'system' || !content) continue;
        messages.push({ role, content });
      }
    }

    const rawUserMessage = sanitizeMessageText(body.message ?? body.prompt);
    if (rawUserMessage) {
      messages.push({ role: 'user', content: rawUserMessage });
    }
  }

  const hasUserTurn = messages.some((m) => m.role === 'user');
  if (!hasUserTurn) {
    return {
      ok: false,
      status: 400,
      error: 'Envía "message" (texto del usuario) o un arreglo "messages" con al menos un mensaje de usuario.',
    };
  }

  let totalChars = 0;
  for (const m of messages) {
    totalChars += m.content.length;
  }
  if (totalChars > MAX_TOTAL_INPUT_CHARS) {
    return {
      ok: false,
      status: 413,
      code: 'TEXT_INPUT_TOO_LARGE',
      error: `El texto de entrada supera el máximo permitido (${MAX_TOTAL_INPUT_CHARS.toLocaleString()} caracteres).`,
    };
  }

  const maxTokens = clampMaxTokens(
    body.maxTokens ?? body.max_tokens,
    options?.planMaxOutputTokens ?? DEFAULT_MAX_TEXT_OUTPUT_TOKENS,
  );
  const temperature = clampTemperature(body.temperature);
  const responseFormat = body.response_format as Record<string, unknown> | undefined;
  const jsonMode =
    body.jsonMode === true ||
    body.json_mode === true ||
    (responseFormat && typeof responseFormat === 'object' && responseFormat.type === 'json_object') ||
    false;

  const estimatedInputTokens = messages.reduce(
    (acc, msg) => acc + estimateTextTokens(msg.content) + 4,
    0,
  );

  return {
    ok: true,
    value: {
      messages,
      maxTokens,
      temperature,
      jsonMode,
      estimatedInputTokens,
    },
  };
}

function extractReplyText(payload: Record<string, unknown>): string {
  const choices = payload.choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';
  const first = choices[0];
  if (!first || typeof first !== 'object') return '';
  const message = (first as Record<string, unknown>).message;
  if (!message || typeof message !== 'object') return '';
  const content = (message as Record<string, unknown>).content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && typeof (part as Record<string, unknown>).text === 'string') {
          return String((part as Record<string, unknown>).text);
        }
        return '';
      })
      .join('')
      .trim();
  }
  return '';
}

function extractUsageTokens(
  payload: Record<string, unknown>,
  input: NormalizedCloudTextRequest,
  replyText: string,
): { promptTokens: number; completionTokens: number; totalTokens: number } {
  const usage =
    payload.usage && typeof payload.usage === 'object'
      ? (payload.usage as Record<string, unknown>)
      : null;

  const rawPrompt = usage ? Number(usage.prompt_tokens) : NaN;
  const rawCompletion = usage ? Number(usage.completion_tokens) : NaN;
  const rawTotal = usage ? Number(usage.total_tokens) : NaN;

  const promptTokens =
    Number.isFinite(rawPrompt) && rawPrompt >= 0
      ? Math.round(rawPrompt)
      : input.estimatedInputTokens;
  const completionTokens =
    Number.isFinite(rawCompletion) && rawCompletion >= 0
      ? Math.round(rawCompletion)
      : estimateTextTokens(replyText);
  const totalTokens =
    Number.isFinite(rawTotal) && rawTotal > 0
      ? Math.round(rawTotal)
      : promptTokens + completionTokens;

  return { promptTokens, completionTokens, totalTokens };
}

export async function generateCloudTextWithFailover(options: {
  input: NormalizedCloudTextRequest;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<CloudTextResult> {
  const targets = buildTextProviderChain(options.env);
  if (targets.length === 0) {
    return {
      ok: false,
      status: 503,
      code: 'TEXT_PROVIDERS_NOT_CONFIGURED',
      error: 'Ningún proveedor de texto configurado (OPENROUTER_API_KEY / GROQ_API_KEY).',
    };
  }

  const fetchImpl = options.fetchImpl || fetch;
  const startedAt = Date.now();
  let lastStatus = 502;
  let lastError = 'No se pudo generar respuesta con ningún modelo disponible.';

  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    const requestPayload: Record<string, unknown> = {
      model: target.model,
      messages: options.input.messages,
      max_tokens: options.input.maxTokens,
      temperature: options.input.temperature,
      stream: false,
    };

    if (options.input.jsonMode) {
      requestPayload.response_format = { type: 'json_object' };
    }
    if (target.provider === 'openrouter' && target.minimalReasoning) {
      requestPayload.reasoning = { effort: 'minimal' };
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${target.apiKey}`,
    };
    if (target.provider === 'openrouter') {
      headers['HTTP-Referer'] = 'https://www.botvexapi.com';
      headers['X-Title'] = 'BotVex Cloud API';
    }

    try {
      const response = await fetchImpl(target.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestPayload),
        signal: AbortSignal.timeout(TEXT_REQUEST_TIMEOUT_MS),
      });

      let parsed: Record<string, unknown> | null = null;
      try {
        const data = await response.json();
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          parsed = data as Record<string, unknown>;
        }
      } catch {
        parsed = null;
      }

      if (!response.ok || !parsed) {
        lastStatus = response.status >= 400 && response.status < 600 ? response.status : 502;
        const rawUpstreamErr =
          parsed && parsed.error && typeof parsed.error === 'object'
            ? String((parsed.error as Record<string, unknown>).message || '')
            : '';
        const sanitizedErr = rawUpstreamErr
          .replace(/(?:sk-or-v1-|sk-|gsk_|sl_cloud_)[A-Za-z0-9_-]+/g, '[redacted]')
          .trim()
          .slice(0, 240);
        lastError =
          sanitizedErr ||
          `Proveedor ${target.provider}/${target.model} respondió HTTP ${response.status}.`;
        continue;
      }

      const replyText = extractReplyText(parsed);
      if (!replyText) {
        lastStatus = 502;
        lastError = `Respuesta vacía desde ${target.provider}/${target.model}.`;
        continue;
      }

      const usage = extractUsageTokens(parsed, options.input, replyText);
      return {
        ok: true,
        text: replyText,
        provider: target.provider,
        model: target.model,
        latencyMs: Math.max(1, Date.now() - startedAt),
        attempts: i + 1,
        usage,
      };
    } catch (err) {
      const isTimeout =
        err instanceof Error &&
        (err.name === 'TimeoutError' || err.name === 'AbortError');
      lastStatus = isTimeout ? 504 : 502;
      lastError = isTimeout
        ? `Tiempo de espera agotado en ${target.provider}/${target.model}.`
        : `Error de conexión con ${target.provider}/${target.model}.`;
    }
  }

  return {
    ok: false,
    status: lastStatus,
    code: 'TEXT_FLEET_UNAVAILABLE',
    error: lastError,
  };
}
