import { getApiBaseUrl } from './apiConfig';
import type { SupportedLocale } from './i18n';
import { createZipBlob } from './schemaExport';

export type CloudApiSchemaScope =
  | 'all'
  | 'compress'
  | 'cloud'
  | 'audio'
  | 'text'
  | 'vision';

export interface CloudApiSchemaOptions {
  serverOrigin?: string;
  locale?: SupportedLocale;
  includeAudio?: boolean;
  includeText?: boolean;
  includeVision?: boolean;
  scope?: CloudApiSchemaScope;
}

function collectSchemaRefs(node: unknown, refs: Set<string>): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectSchemaRefs(item, refs);
    return;
  }
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (key === '$ref' && typeof value === 'string') {
      const prefix = '#/components/schemas/';
      if (value.startsWith(prefix)) {
        refs.add(value.slice(prefix.length));
      }
    } else {
      collectSchemaRefs(value, refs);
    }
  }
}

function pruneComponentSchemas(
  paths: Record<string, unknown>,
  allSchemas: Record<string, unknown>,
): Record<string, unknown> {
  const needed = new Set<string>();
  collectSchemaRefs(paths, needed);
  const queue = Array.from(needed);
  while (queue.length > 0) {
    const schemaName = queue.pop()!;
    const schemaDef = allSchemas[schemaName];
    if (!schemaDef) continue;
    const nested = new Set<string>();
    collectSchemaRefs(schemaDef, nested);
    for (const refName of nested) {
      if (!needed.has(refName)) {
        needed.add(refName);
        queue.push(refName);
      }
    }
  }
  const result: Record<string, unknown> = {};
  for (const [name, def] of Object.entries(allSchemas)) {
    if (needed.has(name)) {
      result[name] = def;
    }
  }
  return result;
}

function getScopeMeta(scope: CloudApiSchemaScope): {
  titleSuffix: string;
  description: string;
  zipSuffix: string;
  openApiFilename: string;
} {
  if (scope === 'compress') {
    return {
      titleSuffix: ' · Compresión',
      description:
        'Mini esquema de Cloud API solo para compresión de imágenes a WebP (modo binary) y carga temporal de archivos > 4 MB.',
      zipSuffix: 'compresion',
      openApiFilename: 'openapi-botvex-cloud-compresion.json',
    };
  }
  if (scope === 'cloud') {
    return {
      titleSuffix: ' · Subida a la nube',
      description:
        'Mini esquema de Cloud API solo para guardar, reemplazar y eliminar imágenes en la nube (R2) con URL pública.',
      zipSuffix: 'nube',
      openApiFilename: 'openapi-botvex-cloud-nube.json',
    };
  }
  if (scope === 'audio') {
    return {
      titleSuffix: ' · Análisis de voz',
      description:
        'Mini esquema de Cloud API solo para transcripción de notas de voz y audios (incluyendo archivos > 4 MB).',
      zipSuffix: 'voz',
      openApiFilename: 'openapi-botvex-cloud-voz.json',
    };
  }
  if (scope === 'text') {
    return {
      titleSuffix: ' · Análisis de texto',
      description:
        'Mini esquema de Cloud API solo para respuestas de texto ultrarrápidas con IA y estado del motor.',
      zipSuffix: 'texto',
      openApiFilename: 'openapi-botvex-cloud-texto.json',
    };
  }
  if (scope === 'vision') {
    return {
      titleSuffix: ' · Análisis de visión',
      description:
        'Mini esquema de Cloud API solo para análisis de imágenes con IA (binario, multipart, base64, URL pública o ticket temporal R2 > 4 MB).',
      zipSuffix: 'vision',
      openApiFilename: 'openapi-botvex-cloud-vision.json',
    };
  }
  return {
    titleSuffix: '',
    description: '',
    zipSuffix: 'no-code',
    openApiFilename: 'openapi-botvex-cloud-api.json',
  };
}

export function resolveCloudApiServerOrigin(explicitOrigin?: string): string {
  const manual = String(explicitOrigin || '').trim().replace(/\/+$/, '');
  if (manual && /^https?:\/\//i.test(manual)) {
    return manual;
  }

  const configured = getApiBaseUrl();
  if (configured) {
    return configured;
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  return 'https://botvexapi.com';
}

export function buildCloudApiOpenApiSchemaObject(
  options: CloudApiSchemaOptions = {},
): Record<string, unknown> {
  const serverOrigin = resolveCloudApiServerOrigin(options.serverOrigin);
  const scope: CloudApiSchemaScope = options.scope ?? 'all';
  const includeAudio =
    scope === 'audio' ? true : scope === 'all' ? options.includeAudio !== false : false;
  const includeText =
    scope === 'text' ? true : scope === 'all' ? options.includeText !== false : false;
  const includeVision =
    scope === 'vision' ? true : scope === 'all' ? options.includeVision !== false : false;

  const visionPaths: Record<string, unknown> = includeVision
    ? {
        '/api/v1/vision/analyze': {
          post: {
            operationId: 'analyzeCloudVision',
            summary: 'Analizar imagen con IA (Visión)',
            description:
              'Analiza imágenes JPG, PNG, WebP o GIF (productos, comprobantes, capturas o fotos de clientes) con respaldo automático entre proveedores. Acepta multipart/form-data, binario directo (image/*), JSON con imageBase64, imageUrl o sourceKey (> 4 MB desde /api/v1/vision/upload-ticket). Inyecta automáticamente las instrucciones de visión guardadas en tu cuenta.',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudVisionAnalyzeRequest' },
                },
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      image: { type: 'string', format: 'binary' },
                      prompt: { type: 'string' },
                      systemPrompt: { type: 'string' },
                      maxTokens: { type: 'integer' },
                      temperature: { type: 'number' },
                      jsonMode: { type: 'boolean' },
                    },
                    required: ['image'],
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'Análisis completado',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudVisionAnalyzeResponse' },
                  },
                },
              },
              '400': {
                description: 'Solicitud inválida',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '401': {
                description: 'Clave inválida o faltante',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '413': {
                description: 'Imagen supera el límite de tamaño de tu plan',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '415': {
                description: 'Formato de imagen no soportado',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '429': {
                description: 'Cuota mensual o límite por minuto alcanzado',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
        '/api/v1/vision/upload-ticket': {
          post: {
            operationId: 'createCloudVisionUploadTicket',
            summary: 'Solicitar ticket temporal R2 para imagen > 4 MB',
            description:
              'Genera una URL prefirmada PUT para subir imágenes grandes a almacenamiento temporal en R2 antes de llamar a POST /api/v1/vision/analyze con sourceKey. El archivo temporal se elimina automáticamente al terminar.',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudVisionUploadTicketRequest' },
                },
              },
            },
            responses: {
              '200': {
                description: 'Ticket generado',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudVisionUploadTicketResponse' },
                  },
                },
              },
              '401': {
                description: 'Clave inválida o faltante',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
        '/api/v1/vision/status': {
          get: {
            operationId: 'getCloudVisionStatus',
            summary: 'Estado del motor de visión',
            description:
              'Consulta si los proveedores de visión y el almacenamiento temporal R2 están configurados.',
            responses: {
              '200': {
                description: 'Estado actual',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudVisionStatusResponse' },
                  },
                },
              },
            },
          },
        },
      }
    : {};

  const visionSchemas: Record<string, unknown> = includeVision
    ? {
        CloudVisionAnalyzeRequest: {
          type: 'object',
          properties: {
            imageUrl: {
              type: 'string',
              format: 'uri',
              description: 'URL pública http/https de una imagen JPG, PNG, WebP o GIF.',
            },
            imageBase64: {
              type: 'string',
              description: 'Imagen codificada en base64 (<= 4 MB).',
            },
            sourceKey: {
              type: 'string',
              description: 'Clave temporal devuelta por /api/v1/vision/upload-ticket.',
            },
            prompt: {
              type: 'string',
              description: 'Pregunta o instrucción específica sobre la imagen.',
            },
            systemPrompt: {
              type: 'string',
              description: 'Instrucción adicional de sistema para esta solicitud.',
            },
            maxTokens: {
              type: 'integer',
              minimum: 32,
              maximum: 1500,
              default: 400,
              description:
                'Tope de tokens de salida por defecto en 400 (respuestas equilibradas 50% comprensión / 50% datos clave); puedes aumentarlo explícitamente hasta el máximo de tu plan.',
            },
            temperature: {
              type: 'number',
              minimum: 0,
              maximum: 1.5,
            },
            jsonMode: {
              type: 'boolean',
              description: 'Si es true, solicita respuesta en JSON.',
            },
          },
        },
        CloudVisionAnalyzeResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean', example: true },
            text: { type: 'string' },
            provider: { type: 'string', enum: ['openrouter', 'groq'] },
            model: { type: 'string', readOnly: true },
            latencyMs: { type: 'integer' },
            attempts: { type: 'integer' },
            image: {
              type: 'object',
              properties: {
                mimeType: { type: 'string' },
                bytes: { type: 'integer' },
                source: {
                  type: 'string',
                  enum: ['binary', 'multipart', 'base64', 'url', 'r2_temp'],
                },
              },
            },
            quota: {
              type: 'object',
              properties: {
                visionImagesMonth: { type: 'integer' },
                visionImagesLimit: { type: 'integer' },
                visionImagesRemaining: { type: 'integer' },
              },
            },
          },
          required: ['ok', 'text'],
        },
        CloudVisionUploadTicketRequest: {
          type: 'object',
          properties: {
            contentType: {
              type: 'string',
              enum: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
            },
            sizeBytes: { type: 'integer', minimum: 1 },
          },
          required: ['contentType', 'sizeBytes'],
        },
        CloudVisionUploadTicketResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean', example: true },
            sourceKey: { type: 'string' },
            putUrl: { type: 'string', format: 'uri' },
            contentType: { type: 'string' },
            expiresAt: { type: 'string', format: 'date-time' },
            maxBytes: { type: 'integer' },
          },
          required: ['ok', 'sourceKey', 'putUrl'],
        },
        CloudVisionStatusResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean', example: true },
            configured: {
              type: 'object',
              properties: {
                openRouter: { type: 'boolean' },
                groq: { type: 'boolean' },
                providersCount: { type: 'integer' },
                r2TempConfigured: { type: 'boolean' },
              },
            },
          },
          required: ['ok', 'configured'],
        },
      }
    : {};

  const audioPaths: Record<string, unknown> = includeAudio
    ? {
        '/api/v1/audio/transcribe': {
          post: {
            operationId: 'transcribeCloudAudio',
            summary: 'Transcribir nota de voz o audio a texto',
            description:
              'Transcribe audios de WhatsApp, Telegram o cualquier app (OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR) en segundos con cadena de respaldo automática. Acepta multipart/form-data (campo file o audio), binario directo (audio/*) o JSON con audioBase64 (<= 4 MB) o sourceKey (> 4 MB desde /api/v1/audio/upload-ticket).',
            parameters: [
              {
                name: 'language',
                in: 'query',
                required: false,
                description: 'Código ISO-639-1 opcional (ej. "es", "en", "pt").',
                schema: { type: 'string', example: 'es' },
              },
              {
                name: 'prompt',
                in: 'query',
                required: false,
                description: 'Contexto opcional para mejorar nombres propios o términos (máx. 400 caracteres).',
                schema: { type: 'string', maxLength: 400 },
              },
            ],
            requestBody: {
              required: true,
              description:
                'Envía multipart/form-data (campo file), binario directo audio/* (<= 4 MB) o application/json con audioBase64 (<= 4 MB) o sourceKey (> 4 MB).',
              content: {
                'multipart/form-data': {
                  schema: {
                    type: 'object',
                    properties: {
                      file: { type: 'string', format: 'binary' },
                      language: { type: 'string', example: 'es' },
                      prompt: { type: 'string', maxLength: 400 },
                    },
                    required: ['file'],
                  },
                },
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudAudioTranscribeRequest',
                  },
                  examples: {
                    directBase64: {
                      summary: 'Transcribir audio en Base64 (<= 4 MB)',
                      value: {
                        language: 'es',
                        audioBase64: 'data:audio/ogg;base64,T2dnUwACAAAAAAAAAAA...',
                      },
                    },
                    fromTempAudioTicket: {
                      summary: 'Transcribir audio > 4 MB subido a temp-audio/',
                      value: {
                        language: 'es',
                        sourceKey: 'temp-audio/ownerhash/abc123.ogg',
                      },
                    },
                  },
                },
                'audio/*': {
                  schema: { type: 'string', format: 'binary' },
                },
              },
            },
            responses: {
              '200': {
                description: 'Audio transcrito correctamente con consumo mensual actualizado.',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/CloudAudioTranscribeResponse',
                    },
                  },
                },
              },
              '400': {
                description: 'Falta el audio o los parámetros son inválidos.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '401': {
                description: 'Clave de Cloud API faltante o inválida.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '403': {
                description:
                  'Acceso denegado o función restringida para el plan actual.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '404': {
                description: 'sourceKey temporal no encontrado en temp-audio/.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '413': {
                description:
                  'El audio supera 4 MB directo (code USE_R2_TEMP_UPLOAD) o excede el máximo de tu plan.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '415': {
                description:
                  'Formato de audio no compatible (solo OGG/Opus, MP3, M4A, WAV, WebM, FLAC, AAC o AMR).',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '429': {
                description:
                  'Cuota mensual de segundos de audio o límite por minuto alcanzado.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '502': {
                description: 'No se pudo conectar con el motor de audio.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '503': {
                description: 'Worker de audio o R2 no configurado.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '504': {
                description: 'Tiempo de espera agotado al transcribir el audio.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
        '/api/v1/audio/upload-ticket': {
          post: {
            operationId: 'createCloudAudioUploadTicket',
            summary: 'Solicitar enlace temporal para audios grandes (> 4 MB)',
            description:
              'Genera una URL prefirmada (PUT) hacia temp-audio/ en R2 para audios mayores a 4 MB y hasta 15 MB. Luego envía el sourceKey a POST /api/v1/audio/transcribe; el archivo temporal se elimina al instante al procesarse.',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudAudioUploadTicketRequest',
                  },
                  example: {
                    contentType: 'audio/ogg',
                    sizeBytes: 6291456,
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'Ticket temporal de audio creado correctamente.',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/CloudUploadTicketResponse',
                    },
                  },
                },
              },
              '400': {
                description: 'sizeBytes inválido.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '401': {
                description: 'Clave de Cloud API faltante o inválida.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '413': {
                description: 'El archivo supera el máximo de 15 MB.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '415': {
                description: 'Tipo MIME de audio no compatible.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
        '/api/v1/audio/status': {
          get: {
            operationId: 'getCloudAudioStatus',
            summary: 'Consultar estado operativo del motor de audio',
            description:
              'Verifica si el worker de transcripción de audio (vercel-audio) y R2 temporal están activos y respondiendo.',
            responses: {
              '200': {
                description: 'Estado del servicio de audio devuelto correctamente.',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/CloudAudioStatusResponse',
                    },
                  },
                },
              },
              '401': {
                description: 'Clave de Cloud API faltante o inválida.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
      }
    : {};

  const audioSchemas: Record<string, unknown> = includeAudio
    ? {
        CloudAudioTranscribeRequest: {
          type: 'object',
          properties: {
            audioBase64: {
              type: 'string',
              description:
                'Audio codificado en Base64 o Data URI (máx. 4 MB). Requerido si no envías sourceKey.',
            },
            sourceKey: {
              type: 'string',
              description:
                'Clave temporal devuelta por /api/v1/audio/upload-ticket para audios mayores a 4 MB.',
            },
            language: {
              type: 'string',
              description: 'Código ISO-639-1 opcional (ej. "es", "en", "pt").',
            },
            prompt: {
              type: 'string',
              maxLength: 400,
              description: 'Contexto opcional para mejorar precisión de nombres o marcas.',
            },
          },
        },
        CloudAudioTranscribeResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            text: { type: 'string' },
            seconds: { type: 'number' },
            language: { type: ['string', 'null'] },
            format: { type: 'string', example: 'ogg' },
            mimeType: { type: 'string', example: 'audio/ogg' },
            bytes: { type: 'integer' },
            provider: { type: 'string', example: 'openrouter' },
            model: { type: 'string' },
            latencyMs: { type: 'integer' },
            attempts: { type: 'integer' },
            tempDeleted: { type: 'boolean' },
            usage: {
              type: 'object',
              properties: {
                audioSecondsMonth: { type: 'number' },
                audioSecondsLimit: { type: 'number' },
                audioSecondsRemaining: { type: 'number' },
              },
              required: ['audioSecondsMonth', 'audioSecondsLimit', 'audioSecondsRemaining'],
            },
          },
          required: [
            'ok',
            'text',
            'seconds',
            'format',
            'mimeType',
            'bytes',
            'provider',
            'model',
            'latencyMs',
            'attempts',
            'tempDeleted',
          ],
        },
        CloudAudioUploadTicketRequest: {
          type: 'object',
          properties: {
            contentType: {
              type: 'string',
              enum: [
                'audio/ogg',
                'audio/opus',
                'audio/mpeg',
                'audio/mp4',
                'audio/x-m4a',
                'audio/wav',
                'audio/webm',
                'audio/flac',
                'audio/aac',
                'audio/amr',
              ],
            },
            sizeBytes: {
              type: 'integer',
              minimum: 1,
              maximum: 15728640,
            },
          },
          required: ['contentType', 'sizeBytes'],
        },
        CloudAudioStatusResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            workerConfigured: { type: 'boolean' },
            r2Configured: { type: 'boolean' },
            workerReachable: { type: 'boolean' },
            workerStatus: { type: ['integer', 'null'] },
            service: { type: ['string', 'null'] },
            runtime: { type: ['string', 'null'] },
            configured: {
              type: 'object',
              properties: {
                workerSecret: { type: 'boolean' },
                transcriptionProviders: { type: 'integer' },
                openRouter: { type: 'boolean' },
                groq: { type: 'boolean' },
                r2Temp: { type: 'boolean' },
              },
            },
          },
          required: ['ok', 'workerConfigured', 'r2Configured', 'workerReachable'],
        },
      }
    : {};

  const textPaths: Record<string, unknown> = includeText
    ? {
        '/api/v1/text/chat': {
          post: {
            operationId: 'generateCloudTextReply',
            summary: 'Generar respuesta de texto ultrarrápida con IA',
            description:
              'Responde mensajes de texto para bots de WhatsApp, Instagram, Telegram o web con una cadena automática de 4 modelos ultrarrápidos (OpenRouter + Groq). Acepta formato simple ({ message, systemPrompt?, history? }) o formato OpenAI ({ messages: [...] }). Consume tokens mensuales de tu plan sin cargos adicionales.',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudTextChatRequest',
                  },
                  examples: {
                    simpleMessage: {
                      summary: 'Mensaje directo con instrucciones',
                      value: {
                        systemPrompt: 'Eres el asistente comercial amable de una pizzería. Responde breve y claro.',
                        message: 'Hola, ¿qué promociones tienen hoy?',
                        maxTokens: 300,
                        temperature: 0.4,
                      },
                    },
                    conversationMessages: {
                      summary: 'Formato messages compatible con OpenAI',
                      value: {
                        messages: [
                          { role: 'system', content: 'Responde en español y de forma concisa.' },
                          { role: 'user', content: '¿Cuál es el horario de atención?' },
                        ],
                      },
                    },
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'Respuesta generada correctamente con consumo de tokens actualizado.',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/CloudTextChatResponse',
                    },
                  },
                },
              },
              '400': {
                description: 'Falta el texto de entrada o parámetros inválidos.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '401': {
                description: 'Clave de Cloud API faltante o inválida.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '403': {
                description: 'Función restringida durante la vista previa o cuenta sin clave activa.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '413': {
                description: 'El texto de entrada excede el máximo permitido.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '429': {
                description: 'Cuota mensual de tokens de texto o límite por minuto alcanzado.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '502': {
                description: 'No se pudo obtener respuesta de los proveedores de texto.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '503': {
                description: 'Proveedores de texto no configurados.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
              '504': {
                description: 'Tiempo de espera agotado al generar la respuesta.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
        '/api/v1/text/status': {
          get: {
            operationId: 'getCloudTextStatus',
            summary: 'Consultar estado operativo del motor de texto',
            description:
              'Verifica qué proveedores (OpenRouter / Groq) y modelos de respaldo están configurados en el motor de texto.',
            responses: {
              '200': {
                description: 'Estado del motor de texto devuelto correctamente.',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/CloudTextStatusResponse',
                    },
                  },
                },
              },
              '401': {
                description: 'Clave de Cloud API faltante o inválida.',
                content: {
                  'application/json': {
                    schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                  },
                },
              },
            },
          },
        },
      }
    : {};

  const textSchemas: Record<string, unknown> = includeText
    ? {
        CloudTextChatRequest: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Mensaje actual del usuario (alternativa simple a messages).',
            },
            systemPrompt: {
              type: 'string',
              description: 'Instrucciones opcionales de personalidad o negocio para el bot.',
            },
            history: {
              type: 'array',
              description: 'Historial previo opcional (turnos user/assistant).',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant'] },
                  content: { type: 'string' },
                },
                required: ['role', 'content'],
              },
            },
            messages: {
              type: 'array',
              description: 'Arreglo completo de mensajes compatible con OpenAI (system/user/assistant).',
              items: {
                type: 'object',
                properties: {
                  role: { type: 'string', enum: ['system', 'user', 'assistant'] },
                  content: { type: 'string' },
                },
                required: ['role', 'content'],
              },
            },
            maxTokens: {
              type: 'integer',
              minimum: 32,
              maximum: 1500,
              description: 'Máximo de tokens de salida (topado por tu plan).',
            },
            temperature: {
              type: 'number',
              minimum: 0,
              maximum: 1.5,
              default: 0.4,
            },
            jsonMode: {
              type: 'boolean',
              default: false,
              description: 'Si es true, solicita salida JSON estructurada al modelo.',
            },
          },
        },
        CloudTextChatResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            text: { type: 'string' },
            provider: { type: 'string', enum: ['openrouter', 'groq'] },
            model: { type: 'string' },
            latencyMs: { type: 'integer' },
            attempts: { type: 'integer' },
            usage: {
              type: 'object',
              properties: {
                promptTokens: { type: 'integer' },
                completionTokens: { type: 'integer' },
                totalTokens: { type: 'integer' },
              },
              required: ['promptTokens', 'completionTokens', 'totalTokens'],
            },
            quota: {
              type: 'object',
              properties: {
                textTokensMonth: { type: 'integer' },
                textTokensLimit: { type: 'integer' },
                textTokensRemaining: { type: 'integer' },
              },
              required: ['textTokensMonth', 'textTokensLimit', 'textTokensRemaining'],
            },
          },
          required: ['ok', 'text', 'provider', 'model', 'latencyMs', 'attempts', 'usage'],
        },
        CloudTextStatusResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            configured: {
              type: 'object',
              properties: {
                openRouter: { type: 'boolean' },
                groq: { type: 'boolean' },
                providersCount: { type: 'integer' },
              },
              required: ['openRouter', 'groq', 'providersCount'],
            },
            models: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  provider: { type: 'string', enum: ['openrouter', 'groq'] },
                  model: { type: 'string' },
                },
                required: ['provider', 'model'],
              },
            },
          },
          required: ['ok', 'configured', 'models'],
        },
      }
    : {};

  const fullSpec: {
    openapi: string;
    info: { title: string; version: string; description: string };
    servers: Array<{ url: string; description: string }>;
    security: Array<Record<string, unknown[]>>;
    paths: Record<string, unknown>;
    components: {
      securitySchemes: Record<string, unknown>;
      schemas: Record<string, unknown>;
    };
  } = {
    openapi: '3.1.0',
    info: {
      title: 'Cloud API · BotVex API',
      version: includeVision
        ? '1.3.0'
        : includeText
          ? '1.2.0'
          : includeAudio
            ? '1.1.0'
            : '1.0.0',
      description: includeVision
        ? 'No-code oficial de Cloud API en BotVex API (operada por Search Link Core). Una sola API para comprimir imágenes a WebP, guardarlas en la nube (R2) con URL pública, transcribir notas de voz o audio a texto, generar respuestas de texto y analizar imágenes con IA.'
        : includeText
          ? 'No-code oficial de Cloud API en BotVex API (operada por Search Link Core). Una sola API para comprimir imágenes a WebP, guardarlas en la nube (R2) con URL pública, transcribir notas de voz o audio a texto y generar respuestas de texto ultrarrápidas con respaldo automático.'
          : includeAudio
            ? 'No-code oficial de Cloud API en BotVex API (operada por Search Link Core). Una sola API para comprimir imágenes a WebP, guardarlas en la nube (R2) con URL pública, reemplazar archivos existentes, liberar almacenamiento y transcribir notas de voz o audio a texto.'
            : 'No-code oficial de Cloud API en BotVex API (operada por Search Link Core). Una sola API para comprimir imágenes a WebP al instante, guardarlas en la nube (R2) con URL pública, reemplazar archivos existentes y liberar almacenamiento.',
    },
    servers: [
      {
        url: serverOrigin,
        description: 'BotVex API Production Server',
      },
    ],
    security: [{ CloudApiKeyAuth: [] }, { BearerAuth: [] }],
    paths: {
      '/api/v1/media/process': {
        post: {
          operationId: 'processCloudImage',
          summary: 'Comprimir imagen a WebP o subirla a la nube (R2)',
          description:
            'Procesa cualquier imagen (JPEG, PNG, WebP, GIF o AVIF). Con mode="binary" devuelve la imagen WebP comprimida (en JSON base64 o binario directo). Con mode="r2" la guarda en tu espacio en la nube y devuelve su URL pública. Para imágenes mayores a 4 MB usa primero POST /api/v1/media/upload-ticket y envía el sourceKey obtenido.',
          parameters: [
            {
              name: 'mode',
              in: 'query',
              required: false,
              description:
                'Solo necesario si envías el cuerpo binario directo (Content-Type: image/*). Usa "binary" para comprimir o "r2" para guardar y obtener URL.',
              schema: {
                type: 'string',
                enum: ['binary', 'r2'],
                default: 'binary',
              },
            },
            {
              name: 'maxWidth',
              in: 'query',
              required: false,
              description:
                'Ancho máximo en píxeles (64 a 2048). Solo si envías image/* directo.',
              schema: {
                type: 'integer',
                minimum: 64,
                maximum: 2048,
                default: 1024,
              },
            },
            {
              name: 'quality',
              in: 'query',
              required: false,
              description:
                'Calidad WebP (40 a 95). Solo si envías image/* directo.',
              schema: {
                type: 'integer',
                minimum: 40,
                maximum: 95,
                default: 82,
              },
            },
            {
              name: 'responseFormat',
              in: 'query',
              required: false,
              description:
                'Solo aplica con mode="binary": "json" (metadatos + base64) o "binary" (archivo image/webp directo).',
              schema: {
                type: 'string',
                enum: ['json', 'binary'],
                default: 'json',
              },
            },
            {
              name: 'replaceImageId',
              in: 'query',
              required: false,
              description:
                'UUID opcional de una imagen guardada para reemplazarla atómicamente al guardar en mode="r2".',
              schema: { type: 'string', format: 'uuid' },
            },
          ],
          requestBody: {
            required: true,
            description:
              'Envía application/json con imageBase64 (<= 4 MB) o sourceKey (> 4 MB), o envía el binario directo con Content-Type: image/*.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/CloudMediaProcessRequest',
                },
                examples: {
                  uploadToR2: {
                    summary: 'Subir a la nube (R2) y obtener URL pública',
                    value: {
                      mode: 'r2',
                      maxWidth: 1024,
                      quality: 82,
                      imageBase64: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ...',
                    },
                  },
                  compressBinary: {
                    summary: 'Solo comprimir a WebP y devolver resultado',
                    value: {
                      mode: 'binary',
                      responseFormat: 'json',
                      maxWidth: 1024,
                      quality: 80,
                      imageBase64: '/9j/4AAQSkZJRgABAQ...',
                    },
                  },
                  fromTempTicket: {
                    summary: 'Procesar imagen > 4 MB subida con upload-ticket',
                    value: {
                      mode: 'r2',
                      maxWidth: 1280,
                      quality: 82,
                      sourceKey: 'temp/media-api/ownerhash/abc123.png',
                    },
                  },
                  replaceExisting: {
                    summary: 'Reemplazar una imagen existente en R2',
                    value: {
                      mode: 'r2',
                      replaceImageId: '00000000-0000-4000-8000-000000000000',
                      imageBase64: 'data:image/png;base64,iVBORw0KGgo...',
                    },
                  },
                },
              },
              'image/*': {
                schema: {
                  type: 'string',
                  format: 'binary',
                },
              },
            },
          },
          responses: {
            '200': {
              description:
                'Imagen procesada en WebP correctamente (JSON por defecto o binario image/webp si responseFormat="binary").',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudMediaProcessResponse',
                  },
                },
                'image/webp': {
                  schema: {
                    type: 'string',
                    format: 'binary',
                  },
                },
              },
            },
            '400': {
              description: 'Faltan datos o payload inválido.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '401': {
              description: 'Clave de Cloud API faltante o inválida.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '403': {
              description:
                'Acceso denegado o función restringida para el plan actual.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '404': {
              description: 'sourceKey temporal o replaceImageId no encontrado.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '413': {
              description:
                'Imagen mayor a 4 MB directo (code USE_R2_TEMP_UPLOAD), supera el máximo del plan o sin espacio de almacenamiento disponible.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '415': {
              description:
                'Formato de imagen no compatible (solo JPEG, PNG, WebP, GIF o AVIF).',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '429': {
              description:
                'Límite mensual de compresiones o límite por minuto alcanzado.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/api/v1/media/upload-ticket': {
        post: {
          operationId: 'createCloudUploadTicket',
          summary: 'Solicitar enlace temporal para imágenes grandes (> 4 MB)',
          description:
            'Genera una URL prefirmada de subida directa (PUT) a almacenamiento temporal en R2 para archivos mayores a 4 MB y hasta el máximo permitido por tu plan (hasta 20 MB). Luego envía el sourceKey devuelto a POST /api/v1/media/process; el archivo temporal se elimina al instante al procesarse.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/CloudUploadTicketRequest',
                },
                example: {
                  contentType: 'image/png',
                  sizeBytes: 6291456,
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Ticket temporal creado correctamente.',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudUploadTicketResponse',
                  },
                },
              },
            },
            '400': {
              description: 'Tipo MIME o sizeBytes inválido.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '401': {
              description: 'Clave de Cloud API faltante o inválida.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '413': {
              description: 'El archivo excede el máximo de 20 MB o tu cuota.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/api/v1/media/image': {
        delete: {
          operationId: 'deleteCloudImage',
          summary: 'Eliminar una imagen guardada en la nube (R2)',
          description:
            'Elimina permanentemente una imagen guardada con mode="r2" usando su imageId (UUID) o r2Key y libera ese espacio de almacenamiento al instante.',
          parameters: [
            {
              name: 'imageId',
              in: 'query',
              required: false,
              description: 'UUID de la imagen guardada.',
              schema: { type: 'string', format: 'uuid' },
            },
            {
              name: 'r2Key',
              in: 'query',
              required: false,
              description: 'Ruta R2 de la imagen guardada (alternativa a imageId).',
              schema: { type: 'string' },
            },
          ],
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/CloudDeleteImageRequest',
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Imagen eliminada y almacenamiento actualizado.',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudDeleteImageResponse',
                  },
                },
              },
            },
            '401': {
              description: 'Clave de Cloud API faltante o inválida.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
            '404': {
              description: 'Imagen no encontrada en tu cuenta.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
          },
        },
      },
      '/api/v1/media/status': {
        get: {
          operationId: 'getCloudMediaStatus',
          summary: 'Consultar estado operativo de Cloud API',
          description:
            'Verifica si el motor de compresión WebP y el almacenamiento en la nube (R2) están activos y respondiendo.',
          responses: {
            '200': {
              description: 'Estado del servicio devuelto correctamente.',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CloudMediaStatusResponse',
                  },
                },
              },
            },
            '401': {
              description: 'Clave de Cloud API faltante o inválida.',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/CloudApiErrorResponse' },
                },
              },
            },
          },
        },
      },
      ...audioPaths,
      ...textPaths,
      ...visionPaths,
    },
    components: {
      securitySchemes: {
        CloudApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'x-cloud-api-key',
          description: 'Tu API Key de Cloud API (prefijo sl_cloud_...).',
        },
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Alternativa: Authorization: Bearer <TU_CLOUD_API_KEY_SL_CLOUD>.',
        },
      },
      schemas: {
        CloudMediaProcessRequest: {
          type: 'object',
          properties: {
            mode: {
              type: 'string',
              enum: ['binary', 'r2'],
              default: 'binary',
              description:
                '"binary" comprime a WebP y devuelve la imagen; "r2" comprime, guarda en R2 y devuelve URL pública.',
            },
            responseFormat: {
              type: 'string',
              enum: ['json', 'binary'],
              default: 'json',
              description:
                'Solo aplica con mode="binary": "json" o "binary" (image/webp directo).',
            },
            maxWidth: {
              type: 'integer',
              minimum: 64,
              maximum: 2048,
              default: 1024,
            },
            quality: {
              type: 'integer',
              minimum: 40,
              maximum: 95,
              default: 82,
            },
            imageBase64: {
              type: 'string',
              description:
                'Imagen codificada en Base64 o Data URI (máx. 4 MB). Requerido si no envías sourceKey.',
            },
            sourceKey: {
              type: 'string',
              description:
                'Clave temporal devuelta por /api/v1/media/upload-ticket para imágenes mayores a 4 MB.',
            },
            replaceImageId: {
              type: 'string',
              format: 'uuid',
              description:
                'UUID opcional de una imagen guardada para reemplazarla sin ocupar espacio doble.',
            },
            replaceR2Key: {
              type: 'string',
              description:
                'Clave R2 opcional de una imagen guardada para reemplazarla.',
            },
          },
        },
        CloudMediaProcessResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            mode: { type: 'string', enum: ['binary', 'r2'] },
            mimeType: { type: 'string', example: 'image/webp' },
            width: { type: 'integer' },
            height: { type: 'integer' },
            bytesBefore: { type: 'integer' },
            bytesAfter: { type: 'integer' },
            savingsPercent: { type: 'number' },
            tempDeleted: { type: 'boolean' },
            imageId: {
              type: 'string',
              format: 'uuid',
              description: 'Presente cuando mode="r2".',
            },
            key: {
              type: 'string',
              description: 'Ruta en R2 (presente cuando mode="r2").',
            },
            url: {
              type: 'string',
              format: 'uri',
              description: 'URL pública en CDN (presente cuando mode="r2").',
            },
            replacedR2Key: {
              type: 'string',
              description: 'Clave R2 anterior eliminada si se usó reemplazo.',
            },
            dataBase64: {
              type: 'string',
              description:
                'WebP comprimido en Base64 (presente cuando mode="binary" y responseFormat="json").',
            },
            storageUsedBytes: { type: 'integer' },
            storageLimitBytes: { type: 'integer' },
            compressionsMonth: { type: 'integer' },
            monthlyCompressionsLimit: { type: 'integer' },
          },
          required: [
            'ok',
            'mode',
            'mimeType',
            'width',
            'height',
            'bytesBefore',
            'bytesAfter',
            'savingsPercent',
            'tempDeleted',
          ],
        },
        CloudUploadTicketRequest: {
          type: 'object',
          properties: {
            contentType: {
              type: 'string',
              enum: [
                'image/jpeg',
                'image/png',
                'image/webp',
                'image/gif',
                'image/avif',
              ],
            },
            sizeBytes: {
              type: 'integer',
              minimum: 1,
              maximum: 20971520,
            },
          },
          required: ['contentType', 'sizeBytes'],
        },
        CloudUploadTicketResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            sourceKey: { type: 'string' },
            putUrl: { type: 'string', format: 'uri' },
            contentType: { type: 'string' },
            expiresAt: { type: 'string', format: 'date-time' },
            maxBytes: { type: 'integer' },
          },
          required: ['ok', 'sourceKey', 'putUrl', 'contentType', 'expiresAt', 'maxBytes'],
        },
        CloudDeleteImageRequest: {
          type: 'object',
          properties: {
            imageId: { type: 'string', format: 'uuid' },
            r2Key: { type: 'string' },
          },
        },
        CloudDeleteImageResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            deletedId: { type: 'string', format: 'uuid' },
            deletedR2Key: { type: 'string' },
            freedBytes: { type: 'integer' },
            storageUsedBytes: { type: 'integer' },
            storageLimitBytes: { type: 'integer' },
          },
          required: ['ok', 'freedBytes', 'storageUsedBytes', 'storageLimitBytes'],
        },
        CloudMediaStatusResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            workerConfigured: { type: 'boolean' },
            r2Configured: { type: 'boolean' },
            workerReachable: { type: 'boolean' },
            workerStatus: { type: ['integer', 'null'] },
            service: { type: ['string', 'null'] },
            runtime: { type: ['string', 'null'] },
          },
          required: ['ok', 'workerConfigured', 'r2Configured', 'workerReachable'],
        },
        CloudApiErrorResponse: {
          type: 'object',
          properties: {
            ok: { type: 'boolean', example: false },
            status: { type: 'integer' },
            code: { type: 'string' },
            retryAfterSeconds: { type: 'integer' },
            error: { type: 'string' },
          },
          required: ['ok', 'error'],
        },
        ...audioSchemas,
        ...textSchemas,
        ...visionSchemas,
      },
    },
  };

  if (scope === 'all') {
    return fullSpec;
  }

  const scopeMeta = getScopeMeta(scope);
  const scopedPaths: Record<string, unknown> = {};

  if (scope === 'compress') {
    const processOp = structuredClone(
      (fullSpec.paths['/api/v1/media/process'] as { post: Record<string, unknown> }).post,
    );
    processOp.summary = 'Comprimir imagen a WebP';
    processOp.description =
      'Comprime cualquier imagen (JPEG, PNG, WebP, GIF o AVIF) a WebP usando mode="binary". Devuelve el archivo en JSON base64 o binario directo image/webp. Para imágenes > 4 MB usa primero POST /api/v1/media/upload-ticket.';
    processOp.parameters = (
      processOp.parameters as Array<{ name: string }>
    ).filter((param) => param.name !== 'replaceImageId');
    const reqContent = (
      processOp.requestBody as {
        content: { 'application/json': { examples: Record<string, unknown> } };
      }
    ).content['application/json'];
    reqContent.examples = {
      compressBinary: reqContent.examples.compressBinary,
      fromTempTicket: {
        summary: 'Comprimir imagen > 4 MB subida con upload-ticket',
        value: {
          mode: 'binary',
          responseFormat: 'json',
          maxWidth: 1024,
          quality: 80,
          sourceKey: 'temp/media-api/ownerhash/abc123.png',
        },
      },
    };
    scopedPaths['/api/v1/media/process'] = { post: processOp };
    scopedPaths['/api/v1/media/upload-ticket'] =
      fullSpec.paths['/api/v1/media/upload-ticket'];
    scopedPaths['/api/v1/media/status'] = fullSpec.paths['/api/v1/media/status'];
  } else if (scope === 'cloud') {
    const processOp = structuredClone(
      (fullSpec.paths['/api/v1/media/process'] as { post: Record<string, unknown> }).post,
    );
    processOp.summary = 'Subir imagen a la nube (R2) y obtener URL pública';
    processOp.description =
      'Comprime cualquier imagen a WebP y la guarda en tu espacio en la nube (R2) usando mode="r2", devolviendo su URL pública. También permite reemplazar una imagen existente con replaceImageId.';
    processOp.parameters = (
      processOp.parameters as Array<{ name: string }>
    ).filter((param) => param.name !== 'responseFormat');
    const reqContent = (
      processOp.requestBody as {
        content: { 'application/json': { examples: Record<string, unknown> } };
      }
    ).content['application/json'];
    reqContent.examples = {
      uploadToR2: reqContent.examples.uploadToR2,
      fromTempTicket: reqContent.examples.fromTempTicket,
      replaceExisting: reqContent.examples.replaceExisting,
    };
    scopedPaths['/api/v1/media/process'] = { post: processOp };
    scopedPaths['/api/v1/media/upload-ticket'] =
      fullSpec.paths['/api/v1/media/upload-ticket'];
    scopedPaths['/api/v1/media/image'] = fullSpec.paths['/api/v1/media/image'];
    scopedPaths['/api/v1/media/status'] = fullSpec.paths['/api/v1/media/status'];
  } else if (scope === 'audio') {
    scopedPaths['/api/v1/audio/transcribe'] = fullSpec.paths['/api/v1/audio/transcribe'];
    scopedPaths['/api/v1/audio/upload-ticket'] =
      fullSpec.paths['/api/v1/audio/upload-ticket'];
    scopedPaths['/api/v1/audio/status'] = fullSpec.paths['/api/v1/audio/status'];
  } else if (scope === 'text') {
    scopedPaths['/api/v1/text/chat'] = fullSpec.paths['/api/v1/text/chat'];
    scopedPaths['/api/v1/text/status'] = fullSpec.paths['/api/v1/text/status'];
  } else if (scope === 'vision') {
    scopedPaths['/api/v1/vision/analyze'] = fullSpec.paths['/api/v1/vision/analyze'];
    scopedPaths['/api/v1/vision/upload-ticket'] =
      fullSpec.paths['/api/v1/vision/upload-ticket'];
    scopedPaths['/api/v1/vision/status'] = fullSpec.paths['/api/v1/vision/status'];
  }

  return {
    openapi: fullSpec.openapi,
    info: {
      title: `Cloud API${scopeMeta.titleSuffix} · BotVex API`,
      version: scope === 'vision' ? '1.3.0' : scope === 'text' ? '1.2.0' : '1.1.0',
      description: scopeMeta.description,
    },
    servers: fullSpec.servers,
    security: fullSpec.security,
    paths: scopedPaths,
    components: {
      securitySchemes: fullSpec.components.securitySchemes,
      schemas: pruneComponentSchemas(scopedPaths, fullSpec.components.schemas),
    },
  };
}

export function buildCloudApiOpenApiSchemaJson(
  options: CloudApiSchemaOptions = {},
): string {
  return JSON.stringify(buildCloudApiOpenApiSchemaObject(options), null, 2);
}

function buildCloudApiReadmeText(
  serverOrigin: string,
  locale: SupportedLocale = 'es',
  includeAudio = true,
  includeText = false,
  scope: CloudApiSchemaScope = 'all',
  includeVision = false,
): string {
  const scopeMeta = getScopeMeta(scope);
  const includeMedia = scope === 'all' || scope === 'compress' || scope === 'cloud';
  const includeDelete = scope === 'all' || scope === 'cloud';
  if (locale === 'en') {
    return [
      `BotVex API — Cloud API${scopeMeta.titleSuffix} No-Code Integration Bundle`,
      '====================================================================',
      '',
      'Files included in this ZIP:',
      `- ${scopeMeta.openApiFilename}   OpenAPI 3.1.0 schema (ChatGPT Actions, n8n, Make, LangChain)`,
      '- cloud-api-nocode-config.json    Ready-to-paste HTTP presets & examples',
      '',
      'Connection details:',
      `- Server URL     : ${serverOrigin}`,
      ...(includeMedia
        ? [
            `- Process URL    : ${serverOrigin}/api/v1/media/process`,
            `- Ticket URL     : ${serverOrigin}/api/v1/media/upload-ticket`,
          ]
        : []),
      ...(includeDelete
        ? [`- Delete URL     : ${serverOrigin}/api/v1/media/image`]
        : []),
      ...(includeAudio
        ? [
            `- Transcribe URL : ${serverOrigin}/api/v1/audio/transcribe`,
            `- Audio Ticket   : ${serverOrigin}/api/v1/audio/upload-ticket`,
            `- Audio Status   : ${serverOrigin}/api/v1/audio/status`,
          ]
        : []),
      ...(includeText
        ? [
            `- Text Chat URL  : ${serverOrigin}/api/v1/text/chat`,
            `- Text Status    : ${serverOrigin}/api/v1/text/status`,
          ]
        : []),
      ...(includeVision
        ? [
            `- Vision Analyze : ${serverOrigin}/api/v1/vision/analyze`,
            `- Vision Ticket  : ${serverOrigin}/api/v1/vision/upload-ticket`,
            `- Vision Status  : ${serverOrigin}/api/v1/vision/status`,
          ]
        : []),
      '- Auth header    : x-cloud-api-key: <YOUR_CLOUD_API_KEY>',
      '- Alt header     : Authorization: Bearer <YOUR_CLOUD_API_KEY>',
      '',
      'Security note: For your protection, this export uses a placeholder key.',
      'Copy or rotate your `sl_cloud_...` key inside Cloud API inside your BotVex API menu.',
      '',
    ].join('\n');
  }

  if (locale === 'pt') {
    return [
      `BotVex API — Pacote de Integração No-Code Cloud API${scopeMeta.titleSuffix}`,
      '====================================================================',
      '',
      'Arquivos incluídos neste ZIP:',
      `- ${scopeMeta.openApiFilename}   Esquema OpenAPI 3.1.0 (ChatGPT Actions, n8n, Make, LangChain)`,
      '- cloud-api-nocode-config.json    Configuração HTTP rápida',
      '',
      'Dados de conexão:',
      `- URL do servidor : ${serverOrigin}`,
      ...(includeMedia
        ? [
            `- Processar       : ${serverOrigin}/api/v1/media/process`,
            `- Ticket (> 4 MB) : ${serverOrigin}/api/v1/media/upload-ticket`,
          ]
        : []),
      ...(includeDelete
        ? [`- Excluir imagem  : ${serverOrigin}/api/v1/media/image`]
        : []),
      ...(includeAudio
        ? [
            `- Transcrever     : ${serverOrigin}/api/v1/audio/transcribe`,
            `- Ticket áudio    : ${serverOrigin}/api/v1/audio/upload-ticket`,
            `- Status áudio    : ${serverOrigin}/api/v1/audio/status`,
          ]
        : []),
      ...(includeText
        ? [
            `- Texto / Chat    : ${serverOrigin}/api/v1/text/chat`,
            `- Status texto    : ${serverOrigin}/api/v1/text/status`,
          ]
        : []),
      ...(includeVision
        ? [
            `- Visão / Analisar: ${serverOrigin}/api/v1/vision/analyze`,
            `- Ticket visão    : ${serverOrigin}/api/v1/vision/upload-ticket`,
            `- Status visão    : ${serverOrigin}/api/v1/vision/status`,
          ]
        : []),
      '- Header Auth     : x-cloud-api-key: <SUA_CLOUD_API_KEY>',
      '- Alternativa     : Authorization: Bearer <SUA_CLOUD_API_KEY>',
      '',
      'Nota de segurança: por proteção, este pacote usa um marcador no lugar da chave real.',
      'Copie ou rotacione sua chave `sl_cloud_...` dentro de Cloud API no menu da sua conta.',
      '',
    ].join('\n');
  }

  return [
    `BotVex API — Paquete de Integración No-Code Cloud API${scopeMeta.titleSuffix}`,
    '====================================================================',
    '',
    'Archivos incluidos en este ZIP:',
    `- ${scopeMeta.openApiFilename}   Esquema OpenAPI 3.1.0 (ChatGPT Actions, n8n, Make, LangChain)`,
    '- cloud-api-nocode-config.json    Configuración HTTP rápida',
    '',
    'Datos de conexión:',
    `- URL del servidor : ${serverOrigin}`,
    ...(includeMedia
      ? [
          `- Procesar imagen  : ${serverOrigin}/api/v1/media/process`,
          `- Ticket (> 4 MB)  : ${serverOrigin}/api/v1/media/upload-ticket`,
        ]
      : []),
    ...(includeDelete
      ? [`- Eliminar imagen  : ${serverOrigin}/api/v1/media/image`]
      : []),
    ...(includeAudio
      ? [
          `- Transcribir      : ${serverOrigin}/api/v1/audio/transcribe`,
          `- Ticket audio     : ${serverOrigin}/api/v1/audio/upload-ticket`,
          `- Estado audio     : ${serverOrigin}/api/v1/audio/status`,
        ]
      : []),
    ...(includeText
      ? [
          `- Chat de texto    : ${serverOrigin}/api/v1/text/chat`,
          `- Estado texto     : ${serverOrigin}/api/v1/text/status`,
        ]
      : []),
    ...(includeVision
      ? [
          `- Analizar imagen  : ${serverOrigin}/api/v1/vision/analyze`,
          `- Ticket visión    : ${serverOrigin}/api/v1/vision/upload-ticket`,
          `- Estado visión    : ${serverOrigin}/api/v1/vision/status`,
        ]
      : []),
    '- Cabecera Auth    : x-cloud-api-key: <TU_CLOUD_API_KEY>',
    '- Alternativa      : Authorization: Bearer <TU_CLOUD_API_KEY>',
    '',
    'Nota de seguridad: por protección, este paquete usa un marcador para la API Key.',
    'Copia o rota tu llave `sl_cloud_...` directamente dentro de Cloud API en el menú de tu cuenta.',
    '',
  ].join('\n');
}

export function buildCloudApiSchemaBundleFiles(
  options: CloudApiSchemaOptions = {},
): Array<{ name: string; content: string }> {
  const serverOrigin = resolveCloudApiServerOrigin(options.serverOrigin);
  const scope: CloudApiSchemaScope = options.scope ?? 'all';
  const includeAudio =
    scope === 'audio' ? true : scope === 'all' ? options.includeAudio !== false : false;
  const includeText =
    scope === 'text' ? true : scope === 'all' ? options.includeText !== false : false;
  const includeVision =
    scope === 'vision' ? true : scope === 'all' ? options.includeVision !== false : false;
  const scopeMeta = getScopeMeta(scope);
  const processUrl = `${serverOrigin}/api/v1/media/process`;
  const ticketUrl = `${serverOrigin}/api/v1/media/upload-ticket`;
  const deleteUrl = `${serverOrigin}/api/v1/media/image`;
  const statusUrl = `${serverOrigin}/api/v1/media/status`;
  const audioTranscribeUrl = `${serverOrigin}/api/v1/audio/transcribe`;
  const audioTicketUrl = `${serverOrigin}/api/v1/audio/upload-ticket`;
  const audioStatusUrl = `${serverOrigin}/api/v1/audio/status`;
  const textChatUrl = `${serverOrigin}/api/v1/text/chat`;
  const textStatusUrl = `${serverOrigin}/api/v1/text/status`;
  const visionAnalyzeUrl = `${serverOrigin}/api/v1/vision/analyze`;
  const visionTicketUrl = `${serverOrigin}/api/v1/vision/upload-ticket`;
  const visionStatusUrl = `${serverOrigin}/api/v1/vision/status`;

  const openApiJson = buildCloudApiOpenApiSchemaJson({
    ...options,
    scope,
    includeAudio,
    includeText,
    includeVision,
  });

  const allWorkflows: Record<string, unknown> = {
    '1_compress_and_get_public_url': {
      method: 'POST',
      url: processUrl,
      headers: {
        'Content-Type': 'application/json',
        'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
      },
      body: {
        mode: 'r2',
        maxWidth: 1024,
        quality: 82,
        imageBase64: 'data:image/jpeg;base64,<BASE64_IMAGEN>',
      },
      curl_example: `curl -X POST -H "Content-Type: application/json" -H "x-cloud-api-key: TU_CLOUD_API_KEY_SL_CLOUD" -d '{"mode":"r2","imageBase64":"<BASE64_IMAGEN>"}' "${processUrl}"`,
    },
    '2_compress_only_return_webp_binary': {
      method: 'POST',
      url: `${processUrl}?mode=binary&responseFormat=binary&maxWidth=1024&quality=82`,
      headers: {
        'Content-Type': 'image/jpeg',
        'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
      },
      body_type: 'binary file (<= 4 MB)',
      response_content_type: 'image/webp',
    },
    '3_large_image_over_4mb_two_steps': {
      step_1_request_ticket: {
        method: 'POST',
        url: ticketUrl,
        headers: {
          'Content-Type': 'application/json',
          'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
        },
        body: {
          contentType: 'image/png',
          sizeBytes: 6291456,
        },
      },
      step_2_upload_file_to_putUrl: {
        method: 'PUT',
        url: '<putUrl del paso 1>',
        headers: { 'Content-Type': 'image/png' },
        body_type: 'binary file',
      },
      step_3_process_temp_sourceKey: {
        method: 'POST',
        url: processUrl,
        headers: {
          'Content-Type': 'application/json',
          'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
        },
        body: {
          mode: scope === 'compress' ? 'binary' : 'r2',
          sourceKey: '<sourceKey del paso 1>',
        },
      },
    },
    '4_replace_existing_image': {
      method: 'POST',
      url: processUrl,
      headers: {
        'Content-Type': 'application/json',
        'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
      },
      body: {
        mode: 'r2',
        replaceImageId: '<UUID_IMAGEN_ANTERIOR>',
        imageBase64: '<BASE64_IMAGEN_NUEVA>',
      },
    },
    '5_delete_saved_image': {
      method: 'DELETE',
      url: deleteUrl,
      headers: {
        'Content-Type': 'application/json',
        'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
      },
      body: {
        imageId: '<UUID_IMAGEN>',
      },
    },
    '6_health_status': {
      method: 'GET',
      url: statusUrl,
      headers: {
        'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
      },
    },
    ...(includeAudio
      ? {
          '7_transcribe_audio_multipart': {
            method: 'POST',
            url: audioTranscribeUrl,
            headers: {
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
            form_fields: {
              file: '<archivo .ogg/.mp3/.m4a/.wav <= 4 MB>',
              language: 'es',
            },
            curl_example: `curl -X POST -H "x-cloud-api-key: TU_CLOUD_API_KEY_SL_CLOUD" -F "file=@nota.ogg" -F "language=es" "${audioTranscribeUrl}"`,
          },
          '8_transcribe_audio_base64_json': {
            method: 'POST',
            url: audioTranscribeUrl,
            headers: {
              'Content-Type': 'application/json',
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
            body: {
              language: 'es',
              audioBase64: 'data:audio/ogg;base64,<BASE64_AUDIO>',
            },
          },
          '9_large_audio_over_4mb_two_steps': {
            step_1_request_ticket: {
              method: 'POST',
              url: audioTicketUrl,
              headers: {
                'Content-Type': 'application/json',
                'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
              },
              body: {
                contentType: 'audio/ogg',
                sizeBytes: 6291456,
              },
            },
            step_2_upload_file_to_putUrl: {
              method: 'PUT',
              url: '<putUrl del paso 1>',
              headers: { 'Content-Type': 'audio/ogg' },
              body_type: 'binary file',
            },
            step_3_transcribe_temp_sourceKey: {
              method: 'POST',
              url: audioTranscribeUrl,
              headers: {
                'Content-Type': 'application/json',
                'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
              },
              body: {
                language: 'es',
                sourceKey: '<sourceKey del paso 1>',
              },
            },
          },
          '10_audio_health_status': {
            method: 'GET',
            url: audioStatusUrl,
            headers: {
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
          },
        }
      : {}),
    ...(includeText
      ? {
          '11_text_chat_simple': {
            method: 'POST',
            url: textChatUrl,
            headers: {
              'Content-Type': 'application/json',
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
            body: {
              systemPrompt: 'Eres un asistente comercial amable. Responde breve y claro.',
              message: 'Hola, ¿tienen envíos a domicilio hoy?',
              maxTokens: 300,
            },
            curl_example: `curl -X POST -H "Content-Type: application/json" -H "x-cloud-api-key: TU_CLOUD_API_KEY_SL_CLOUD" -d '{"message":"Hola, ¿qué horario tienen?"}' "${textChatUrl}"`,
          },
          '12_text_chat_messages': {
            method: 'POST',
            url: textChatUrl,
            headers: {
              'Content-Type': 'application/json',
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
            body: {
              messages: [
                { role: 'system', content: 'Responde en español de forma concisa.' },
                { role: 'user', content: 'Quiero ver el menú.' },
              ],
            },
          },
          '13_text_health_status': {
            method: 'GET',
            url: textStatusUrl,
            headers: {
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
          },
        }
      : {}),
    ...(includeVision
      ? {
          '14_vision_analyze_url': {
            method: 'POST',
            url: visionAnalyzeUrl,
            headers: {
              'Content-Type': 'application/json',
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
            body: {
              imageUrl: 'https://tu-dominio.com/producto.webp',
              prompt: '¿Qué producto aparece y cuál es su precio?',
            },
          },
          '15_vision_analyze_base64': {
            method: 'POST',
            url: visionAnalyzeUrl,
            headers: {
              'Content-Type': 'application/json',
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
            body: {
              imageBase64: '<BASE64_DE_LA_IMAGEN>',
              prompt: 'Resume el contenido de este comprobante.',
            },
          },
          '16_vision_large_image_two_steps': {
            step_1_request_ticket: {
              method: 'POST',
              url: visionTicketUrl,
              headers: {
                'Content-Type': 'application/json',
                'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
              },
              body: {
                contentType: 'image/jpeg',
                sizeBytes: 6200000,
              },
            },
            step_2_put_binary_to_putUrl: {
              method: 'PUT',
              url: '<putUrl del paso 1>',
              headers: { 'Content-Type': 'image/jpeg' },
              body_type: 'binary file',
            },
            step_3_analyze_temp_sourceKey: {
              method: 'POST',
              url: visionAnalyzeUrl,
              headers: {
                'Content-Type': 'application/json',
                'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
              },
              body: {
                sourceKey: '<sourceKey del paso 1>',
                prompt: 'Describe esta imagen con claridad.',
              },
            },
          },
          '17_vision_health_status': {
            method: 'GET',
            url: visionStatusUrl,
            headers: {
              'x-cloud-api-key': 'TU_CLOUD_API_KEY_SL_CLOUD',
            },
          },
        }
      : {}),
  };

  let scopedWorkflows: Record<string, unknown> = allWorkflows;
  if (scope === 'compress') {
    scopedWorkflows = {
      '2_compress_only_return_webp_binary':
        allWorkflows['2_compress_only_return_webp_binary'],
      '3_large_image_over_4mb_two_steps':
        allWorkflows['3_large_image_over_4mb_two_steps'],
      '6_health_status': allWorkflows['6_health_status'],
    };
  } else if (scope === 'cloud') {
    scopedWorkflows = {
      '1_compress_and_get_public_url':
        allWorkflows['1_compress_and_get_public_url'],
      '3_large_image_over_4mb_two_steps':
        allWorkflows['3_large_image_over_4mb_two_steps'],
      '4_replace_existing_image': allWorkflows['4_replace_existing_image'],
      '5_delete_saved_image': allWorkflows['5_delete_saved_image'],
      '6_health_status': allWorkflows['6_health_status'],
    };
  } else if (scope === 'audio') {
    scopedWorkflows = {
      '7_transcribe_audio_multipart': allWorkflows['7_transcribe_audio_multipart'],
      '8_transcribe_audio_base64_json':
        allWorkflows['8_transcribe_audio_base64_json'],
      '9_large_audio_over_4mb_two_steps':
        allWorkflows['9_large_audio_over_4mb_two_steps'],
      '10_audio_health_status': allWorkflows['10_audio_health_status'],
    };
  } else if (scope === 'text') {
    scopedWorkflows = {
      '11_text_chat_simple': allWorkflows['11_text_chat_simple'],
      '12_text_chat_messages': allWorkflows['12_text_chat_messages'],
      '13_text_health_status': allWorkflows['13_text_health_status'],
    };
  } else if (scope === 'vision') {
    scopedWorkflows = {
      '14_vision_analyze_url': allWorkflows['14_vision_analyze_url'],
      '15_vision_analyze_base64': allWorkflows['15_vision_analyze_base64'],
      '16_vision_large_image_two_steps':
        allWorkflows['16_vision_large_image_two_steps'],
      '17_vision_health_status': allWorkflows['17_vision_health_status'],
    };
  }

  const nocodeConfig = JSON.stringify(
    {
      platform: 'BotVex API',
      product: 'Cloud API',
      scope,
      version: includeVision
        ? '1.3'
        : includeText
          ? '1.2'
          : includeAudio
            ? '1.1'
            : '1.0',
      server_origin: serverOrigin,
      auth: {
        header: 'x-cloud-api-key',
        value_placeholder: 'TU_CLOUD_API_KEY_SL_CLOUD',
        alternative_header: 'Authorization: Bearer TU_CLOUD_API_KEY_SL_CLOUD',
      },
      workflows: scopedWorkflows,
    },
    null,
    2,
  );

  return [
    { name: scopeMeta.openApiFilename, content: openApiJson },
    { name: 'cloud-api-nocode-config.json', content: nocodeConfig },
    {
      name: 'README.txt',
      content: buildCloudApiReadmeText(
        serverOrigin,
        options.locale,
        includeAudio,
        includeText,
        scope,
        includeVision,
      ),
    },
  ];
}

export function downloadCloudApiSchemaZip(
  options: CloudApiSchemaOptions = {},
): void {
  const scope: CloudApiSchemaScope = options.scope ?? 'all';
  const scopeMeta = getScopeMeta(scope);
  const files = buildCloudApiSchemaBundleFiles(options);
  const blob = createZipBlob(files);

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download =
    scope === 'all'
      ? 'botvex-cloud-api-no-code.zip'
      : `botvex-cloud-api-${scopeMeta.zipSuffix}.zip`;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 4000);
}
