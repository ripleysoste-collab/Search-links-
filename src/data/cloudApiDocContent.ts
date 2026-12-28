import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const CLOUD_API_DOC_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Documentación Cloud API',
    documentCategory: 'Guía funcional, límites y conexión técnica',
    effectiveLabel: 'Última actualización',
    effectiveDate: '27 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo: 'BotVex Cloud API (Compresión, Nube R2, Voz, Texto y Visión)',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Cloud API concentra en una sola llave de acceso cinco herramientas listas para bots y automatizaciones: compresión de imágenes a WebP, almacenamiento en la nube con URL pública, transcripción de notas de voz, respuestas de texto con IA y comprensión visual de imágenes. Aquí explicamos cómo se ve por fuera, qué necesitas para conectarte, qué ofrece cada plan y cómo integrarla en minutos.',
    sections: [
      {
        id: 'que-es-y-como-funciona-por-fuera',
        number: '01',
        title: 'Qué es Cloud API y cómo funciona por fuera',
        paragraphs: [
          'A diferencia del extractor de catálogos de tiendas, Cloud API funciona bajo demanda en tiempo real: tu bot, servidor o flujo en n8n/Make envía un archivo, un enlace o un mensaje por HTTP y recibe el resultado limpio en la misma llamada, sin configurar tiendas previas ni esperar colas largas.',
          'Desde el punto de vista de quien opera la integración o del usuario final que chatea por WhatsApp, Telegram o Instagram, la experiencia es directa y predecible:',
        ],
        bullets: [
          'Cuando envías una imagen pesada para comprimir, recibes en milisegundos un archivo WebP liviano listo para reenviar sin gastar espacio en la nube, o bien una URL pública estable alojada en Cloudflare R2.',
          'Cuando un usuario manda una nota de voz de WhatsApp o Telegram, la envías al endpoint de audio y recibes el texto transcrito exacto para que tu bot lo lea y responda como si hubiera sido escrito.',
          'Cuando un usuario manda una foto (un comprobante, una captura de pantalla, un producto o una etiqueta), la envías al endpoint de visión y recibes una explicación equilibrada de lo que aparece junto con los datos clave visibles, aplicando las reglas que hayas guardado en tu panel.',
          'Cuando necesitas generar una respuesta rápida o mantener una conversación guiada con reglas fijas de marca, llamas al endpoint de texto y obtienes la respuesta lista en texto natural o en JSON estructurado.',
        ],
      },
      {
        id: 'que-necesitas-para-conectarte',
        number: '02',
        title: 'Qué necesitas para conectarte y seguridad de tu llave',
        paragraphs: [
          'Para empezar a hacer peticiones reales solo necesitas una cuenta activa en BotVex API (todas las funciones de Cloud API están habilitadas desde el Plan Gratuito con cuotas iniciales para probar) y generar tu clave única en Cuenta → Cloud API.',
          'Cada cuenta dispone de una sola llave maestra con el prefijo sl_cloud_. Por seguridad criptográfica, la clave completa se muestra una única vez al crearla o rotarla; en nuestros servidores solo se guarda su huella SHA-256.',
        ],
        bullets: [
          'Autenticación por encabezado HTTP: envía tu llave en el header x-cloud-api-key: sl_cloud_... o como Authorization: Bearer sl_cloud_....',
          'Rotación instantánea: si expones tu clave por error o quieres renovar credenciales, puedes rotarla con un clic desde el panel; la llave anterior deja de funcionar en el acto sin borrar tus archivos ni tus instrucciones guardadas.',
          'Instrucciones persistentes del bot (opcional): desde Cloud API → Instrucciones puedes guardar por separado tus Instrucciones de texto (hasta 1,000 caracteres) y tus Instrucciones de visión (hasta 1,000 caracteres). El servidor las inyecta automáticamente en cada llamada para que no tengas que repetir prompts largos en n8n o Make.',
        ],
      },
      {
        id: 'que-trae-cada-funcion',
        number: '03',
        title: 'Qué incluye cada función y qué devuelve',
        paragraphs: [
          'Las cinco capacidades de Cloud API comparten la misma clave sl_cloud_ y cuentan además con endpoints livianos de estado (/status) para consultar consumo, cuotas disponibles y salud del servicio antes o después de operar.',
        ],
        table: {
          headers: ['Función y endpoints', 'Qué recibe', 'Qué devuelve', 'Comportamiento clave'],
          rows: [
            {
              category: 'Compresión WebP · POST /api/v1/media/process (mode: "binary") · GET /api/v1/media/status',
              collectedData: 'Archivo JPG, PNG, WebP, GIF, AVIF, TIFF o SVG (binario, multipart, base64 o sourceKey > 4 MB).',
              processor: 'Archivo image/webp listo para descargar o JSON con base64, dimensiones y porcentaje de ahorro.',
              retention: 'No consume almacenamiento en la nube; pensado para optimizar imágenes al vuelo antes de enviarlas por WhatsApp.',
            },
            {
              category: 'Nube R2 · POST /api/v1/media/process (mode: "r2") · DELETE /api/v1/media/image',
              collectedData: 'Imagen original + opcionales replaceImageId (reemplazo sin basura) o folder.',
              processor: 'JSON con imageId (UUID), publicUrl en CDN global, peso antes/después y cuota usada en MB.',
              retention: 'La URL pública queda activa de forma permanente hasta que la elimines o la reemplaces; borrar libera los MB al instante.',
            },
            {
              category: 'Análisis de voz · POST /api/v1/audio/transcribe · GET /api/v1/audio/status',
              collectedData: 'Nota de voz o audio OGG/Opus, MP3, WAV, M4A, WebM, FLAC o MP4 (directo o sourceKey > 4 MB).',
              processor: 'JSON con text (transcripción limpia), duración facturada en segundos y saldo mensual restante.',
              retention: 'Ideal para audios de WhatsApp y Telegram; si usaste ticket > 4 MB, el archivo temporal se elimina apenas termina.',
            },
            {
              category: 'Análisis de texto · POST /api/v1/text/chat (/generate) · GET /api/v1/text/status',
              collectedData: 'Campo simple message, o historial messages/history, temperature, maxTokens y jsonMode opcional.',
              processor: 'JSON con reply (respuesta lista para el usuario), uso exacto de tokens y saldo restante.',
              retention: 'Aplica tus Instrucciones de texto guardadas y opera con respaldo automático entre proveedores para evitar caídas.',
            },
            {
              category: 'Análisis de visión · POST /api/v1/vision/analyze · GET /api/v1/vision/status',
              collectedData: 'Imagen binaria, multipart, imageBase64, imageUrl (enlace público) o sourceKey > 4 MB + prompt opcional y jsonMode.',
              processor: 'JSON con analysis (resumen claro + datos concretos visibles), ancho/alto y tokens consumidos.',
              retention: 'Salida optimizada por defecto a 400 tokens (~50 % comprensión, ~50 % hechos clave visibles) ampliable según plan y guiada por tus Instrucciones de visión.',
            },
          ],
        },
      },
      {
        id: 'como-se-conecta-paso-a-paso',
        number: '04',
        title: 'Cómo se conecta: envío directo, por URL y archivos > 4 MB',
        paragraphs: [
          'Pensamos la conexión para que no choques con límites de cuerpo HTTP ni tengas que reescribir tu bot según el peso del archivo. Según la función que uses, existen tres formas limpias de enviar archivos o datos:',
        ],
        bullets: [
          '1. Envío directo en una sola llamada (archivos de hasta 4 MB): manda el archivo directamente como binario puro (Content-Type: image/* o audio/*), como formulario multipart/form-data (campo file) o en JSON (imageBase64 / audioBase64). Es la vía más rápida para notas de voz de chat, fotos comprimidas o llamadas desde n8n y Make.',
          '2. Envío por enlace público en Visión (imageUrl): si la imagen ya vive en WhatsApp Cloud, Shopify o tu propio servidor HTTPS público, pasa el campo imageUrl en JSON. Nuestro servidor valida el enlace contra redes privadas (protección SSRF), descarga la imagen, la normaliza si hace falta y devuelve el análisis sin que tengas que descargar y subir bytes desde tu flujo.',
          '3. Carga en dos pasos para archivos grandes (> 4 MB hasta 15 o 20 MB según plan): cuando el archivo supera 4 MB, pide primero un ticket temporal (POST /api/v1/media/upload-ticket, /api/v1/audio/upload-ticket o /api/v1/vision/upload-ticket), sube el archivo con PUT a la uploadUrl devuelta y luego llama a procesar, transcribir o analizar enviando el sourceKey recibido. En Audio y Visión ese objeto temporal en R2 se borra automáticamente al completar la operación para no ocupar tu espacio.',
        ],
      },
      {
        id: 'limites-y-capacidades-por-plan',
        number: '05',
        title: 'Detalle exacto de cada plan y sus límites',
        paragraphs: [
          'Todos los planes tienen acceso a las cinco funciones de Cloud API. La diferencia entre niveles está en el almacenamiento en MB/GB, el volumen mensual de compresiones, segundos de voz, tokens de texto, análisis de visión, el peso máximo permitido por archivo y la velocidad por minuto.',
          'Si en algún momento alcanzas el tope mensual o de velocidad de tu plan, Cloud API responde con código HTTP 429 claro sin generar cobros sorpresa ni cargos automáticos por exceso:',
        ],
        table: {
          headers: ['Plan y Nube R2', 'Compresión WebP', 'Análisis de voz (Audio)', 'Texto y Visión con IA'],
          rows: [
            {
              category: 'Gratuito ($0/mes) · 5 MB en R2',
              collectedData: '20 compresiones/mes · máx. 4 MB/archivo · 5 peticiones/min.',
              processor: '300 s (5 min)/mes · máx. 4 MB y 60 s/archivo · 5 peticiones/min.',
              retention: 'Texto: 100,000 tokens/mes (máx. 600 salida, 5/min) · Visión: 20 imágenes/mes (4 MB, 400 def. / 500 máx. salida, 5/min).',
            },
            {
              category: 'Plus ($9/mes) · 50 MB en R2',
              collectedData: '400 compresiones/mes · máx. 8 MB/archivo · 15 peticiones/min.',
              processor: '10,800 s (3 h)/mes · máx. 5 MB y 120 s/archivo · 15 peticiones/min.',
              retention: 'Texto: 5,000,000 tokens/mes (máx. 1,000 salida, 20/min) · Visión: 300 imágenes/mes (5 MB, 400 def. / 800 máx. salida, 15/min).',
            },
            {
              category: 'Plus+ ($15/mes) · 150 MB en R2',
              collectedData: '1,200 compresiones/mes · máx. 12 MB/archivo · 30 peticiones/min.',
              processor: '28,800 s (8 h)/mes · máx. 8 MB y 180 s/archivo · 30 peticiones/min.',
              retention: 'Texto: 12,000,000 tokens/mes (máx. 1,000 salida, 40/min) · Visión: 900 imágenes/mes (8 MB, 400 def. / 1,000 máx. salida, 30/min).',
            },
            {
              category: 'Pro ($29/mes) · 500 MB en R2',
              collectedData: '4,000 compresiones/mes · máx. 20 MB/archivo · 60 peticiones/min.',
              processor: '72,000 s (20 h)/mes · máx. 15 MB y 300 s/archivo · 60 peticiones/min.',
              retention: 'Texto: 25,000,000 tokens/mes (máx. 1,200 salida, 80/min) · Visión: 3,000 imágenes/mes (10 MB, 400 def. / 1,200 máx. salida, 60/min).',
            },
            {
              category: 'Pro+ ($49/mes) · 1 GB en R2',
              collectedData: '10,000 compresiones/mes · máx. 20 MB/archivo · 120 peticiones/min.',
              processor: '180,000 s (50 h)/mes · máx. 15 MB y 300 s/archivo · 120 peticiones/min.',
              retention: 'Texto: 50,000,000 tokens/mes (máx. 1,500 salida, 150/min) · Visión: 7,500 imágenes/mes (10 MB, 400 def. / 1,500 máx. salida, 120/min).',
            },
          ],
        },
      },
      {
        id: 'como-acelerar-tu-implementacion',
        number: '06',
        title: 'Cómo acelerar la implementación e integración',
        paragraphs: [
          'No hace falta escribir clientes HTTP ni definiciones JSON desde cero. Dentro de tu cuenta, en Cloud API → No-code, diseñamos herramientas concretas para pasar de pruebas a producción en cuestión de minutos:',
        ],
        bullets: [
          'Mini-esquemas por función única: en lugar de cargar un OpenAPI gigante si tu agente solo necesita una cosa, puedes elegir el mini-esquema exacto de Compresión, Subida a la nube, Análisis de voz, Análisis de texto, Análisis de visión o Todos los servicios. Esto ahorra tokens de contexto en ChatGPT Actions, Dify o agentes LangChain y evita que el modelo se confunda entre endpoints.',
          'Paquete ZIP listo para importar: cada alcance te permite descargar un archivo ZIP con el esquema OpenAPI 3.1.0 limpio (openapi-botvex-cloud-*.json), un archivo de configuración con ejemplos cURL y payloads reales (cloud-api-nocode-config.json) y un README.txt con las cabeceras exactas.',
          'Separa la lógica del bot de tus flujos visuales: guarda el tono de marca y las reglas de lectura en Cloud API → Instrucciones (Texto y Visión) en lugar de incrustar textos enormes en cada nodo de n8n, Make o ManyChat. Así puedes afinar cómo responde o qué prioriza en una imagen desde el panel y el cambio aplica al instante sin redesplegar tu flujo.',
          'Comprueba el estado antes de escalar: combina tus automatizaciones con la lectura de cuotas en el panel de Cloud API o los endpoints /status, y revisa el Manual de implementación (No-Code y API) junto con la Documentación de suscripciones para planificar picos de tráfico.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Documentación Cloud API. Consulta también nuestro Manual de implementación (No-Code y API), Documentación de suscripciones, Políticas de contenido, Políticas de privacidad y uso y Términos y condiciones.',
  },

  en: {
    documentTitle: 'Cloud API Documentation',
    documentCategory: 'Functional Guide, Plan Limits & Integration Manual',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 27, 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Scope',
    appliesTo: 'BotVex Cloud API (Compression, R2 Cloud, Voice, Text & Vision)',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'Cloud API packs five production-ready tools behind a single API key: real-time WebP image compression, permanent cloud hosting with public URLs, voice note transcription, conversational text generation, and visual image understanding. This guide explains how it works from the outside, what you need to connect, exact per-plan quotas, and how to ship your integration faster.',
    sections: [
      {
        id: 'what-it-is-and-how-it-looks-outside',
        number: '01',
        title: 'What Cloud API is and how it works from the outside',
        paragraphs: [
          'Unlike store catalog extraction, Cloud API runs on demand in real time: your bot, backend, or n8n/Make workflow sends an image, audio clip, URL, or prompt over HTTP and gets a clean result in the very same request—no prior store setup or queue polling required.',
          'From an integrator or end user’s perspective across WhatsApp, Telegram, Instagram, or web apps, every capability stays simple and predictable:',
        ],
        bullets: [
          'Image compression: send a heavy JPG or PNG and immediately receive a lightweight WebP file ready to forward without using cloud storage—or choose cloud mode to store it and receive a fast public CDN URL.',
          'Voice note handling: forward WhatsApp or Telegram voice messages and receive accurate transcribed text so your text bot can understand and reply normally.',
          'Visual understanding: pass a receipt, screenshot, product photo, or label and receive a concise summary of what is happening along with concrete visible details, shaped automatically by your saved vision rules.',
          'Fast text replies: send a message or chat history and get back clean conversational text or structured JSON guided by your saved brand rules.',
        ],
      },
      {
        id: 'what-you-need-to-connect',
        number: '02',
        title: 'Connection prerequisites and credential security',
        paragraphs: [
          'All you need to start making live requests is an active BotVex API account (every Cloud API capability is open starting on the Free plan so you can test end-to-end) and your master key generated under Account → Cloud API.',
          'Each account holds one master key prefixed with sl_cloud_. For cryptographic safety, the full key is shown once upon generation or rotation, while our servers store only its one-way SHA-256 hash.',
        ],
        bullets: [
          'HTTP header authentication: pass your key using x-cloud-api-key: sl_cloud_... or Authorization: Bearer sl_cloud_....',
          'Zero-downtime key rotation: if a key is ever exposed, rotate it in one click; the previous secret stops working immediately while keeping your R2 files and saved bot instructions intact.',
          'Persistent Bot Instructions (optional): under Cloud API → Instructions, save dedicated Text Instructions (up to 1,000 characters) and Vision Instructions (up to 1,000 characters). Our backend merges them automatically into every matching request so you do not have to repeat huge prompts inside your HTTP nodes.',
        ],
      },
      {
        id: 'what-each-function-includes',
        number: '03',
        title: 'What every Cloud API function includes and returns',
        paragraphs: [
          'All five Cloud API capabilities use the exact same sl_cloud_ key and expose lightweight /status endpoints so integrations can inspect remaining monthly capacity and service health anytime.',
        ],
        table: {
          headers: ['Capability & endpoints', 'What it accepts', 'What it returns', 'Practical behavior'],
          rows: [
            {
              category: 'WebP Compression · POST /api/v1/media/process (mode: "binary") · GET /api/v1/media/status',
              collectedData: 'JPG, PNG, WebP, GIF, AVIF, TIFF, or SVG (raw binary, multipart, base64, or >4 MB sourceKey).',
              processor: 'Ready-to-send image/webp binary stream or JSON containing base64 data, dimensions, and savings percentage.',
              retention: 'Uses zero cloud storage; ideal for optimizing images on the fly before delivering them to messaging channels.',
            },
            {
              category: 'Cloud Storage (R2) · POST /api/v1/media/process (mode: "r2") · DELETE /api/v1/media/image',
              collectedData: 'Image file + optional replaceImageId (clean swap without stale files) or folder.',
              processor: 'JSON with imageId (UUID), permanent publicUrl on global CDN, size savings, and used MB.',
              retention: 'Public URLs remain live until deleted or replaced; deleting an asset frees storage MB immediately.',
            },
            {
              category: 'Voice & Audio · POST /api/v1/audio/transcribe · GET /api/v1/audio/status',
              collectedData: 'Voice note or audio in OGG/Opus, MP3, WAV, M4A, WebM, FLAC, or MP4 (direct or >4 MB sourceKey).',
              processor: 'JSON with clean transcribed text, billed seconds, and remaining monthly audio allowance.',
              retention: 'Tuned for WhatsApp and Telegram voice notes; temporary >4 MB ticket uploads are deleted right after transcription.',
            },
            {
              category: 'Text Generation · POST /api/v1/text/chat (/generate) · GET /api/v1/text/status',
              collectedData: 'Simple message string or messages/history array, optional temperature, maxTokens, and jsonMode.',
              processor: 'JSON with reply text, exact token breakdown, and remaining monthly tokens.',
              retention: 'Injects your saved Text Instructions automatically and runs with multi-provider failover so bots stay responsive.',
            },
            {
              category: 'Vision Analysis · POST /api/v1/vision/analyze · GET /api/v1/vision/status',
              collectedData: 'Raw binary image, multipart file, imageBase64, public imageUrl, or >4 MB sourceKey + optional prompt and jsonMode.',
              processor: 'JSON with analysis text, image dimensions, and token counts.',
              retention: 'Defaults to a crisp 400-token cap (~50% comprehension + ~50% key concrete facts), expandable up to plan ceiling and guided by your Vision Instructions.',
            },
          ],
        },
      },
      {
        id: 'how-to-connect-step-by-step',
        number: '04',
        title: 'How to connect: direct upload, public URLs, and > 4 MB tickets',
        paragraphs: [
          'Cloud API gives you three practical ways to deliver media depending on where your file lives and how big it is:',
        ],
        bullets: [
          '1. Direct single-call upload (files up to 4 MB): send raw binary bytes (Content-Type: image/* or audio/*), standard multipart/form-data (file field), or JSON (imageBase64 / audioBase64). One request in, immediate result out.',
          '2. Public URL input in Vision (imageUrl): when an image is already hosted on a public HTTPS URL, send imageUrl in JSON. The server verifies the host against private/internal network ranges (SSRF defense), fetches the asset securely, and analyzes it without making your workflow download and re-upload files.',
          '3. Two-step upload tickets for large files (> 4 MB up to 15 or 20 MB by plan): request a temporary upload ticket (POST /api/v1/media/upload-ticket, /api/v1/audio/upload-ticket, or /api/v1/vision/upload-ticket), PUT the binary file directly to the signed uploadUrl, and call process/transcribe/analyze with sourceKey. Temporary Audio and Vision tickets are purged right after processing.',
        ],
      },
      {
        id: 'plan-limits-and-quotas',
        number: '05',
        title: 'Detailed per-plan limits and quotas',
        paragraphs: [
          'Every tier unlocks all five Cloud API functions. Scaling plans raises your R2 storage capacity, monthly operations, max file sizes, output token ceilings, and per-minute burst throughput.',
          'When a monthly or per-minute ceiling is reached, Cloud API returns a clean HTTP 429 response with zero surprise overage charges:',
        ],
        table: {
          headers: ['Plan & R2 Storage', 'WebP Compression', 'Voice Analysis (Audio)', 'AI Text & Vision'],
          rows: [
            {
              category: 'Free ($0/mo) · 5 MB R2',
              collectedData: '20 compressions/mo · max 4 MB/file · 5 req/min.',
              processor: '300s (5 min)/mo · max 4 MB & 60s/file · 5 req/min.',
              retention: 'Text: 100,000 tokens/mo (max 600 out, 5/min) · Vision: 20 images/mo (4 MB, 400 def. / 500 max out, 5/min).',
            },
            {
              category: 'Plus ($9/mo) · 50 MB R2',
              collectedData: '400 compressions/mo · max 8 MB/file · 15 req/min.',
              processor: '10,800s (3h)/mo · max 5 MB & 120s/file · 15 req/min.',
              retention: 'Text: 5,000,000 tokens/mo (max 1,000 out, 20/min) · Vision: 300 images/mo (5 MB, 400 def. / 800 max out, 15/min).',
            },
            {
              category: 'Plus+ ($15/mo) · 150 MB R2',
              collectedData: '1,200 compressions/mo · max 12 MB/file · 30 req/min.',
              processor: '28,800s (8h)/mo · max 8 MB & 180s/file · 30 req/min.',
              retention: 'Text: 12,000,000 tokens/mo (max 1,000 out, 40/min) · Vision: 900 images/mo (8 MB, 400 def. / 1,000 max out, 30/min).',
            },
            {
              category: 'Pro ($29/mo) · 500 MB R2',
              collectedData: '4,000 compressions/mo · max 20 MB/file · 60 req/min.',
              processor: '72,000s (20h)/mo · max 15 MB & 300s/file · 60 req/min.',
              retention: 'Text: 25,000,000 tokens/mo (max 1,200 out, 80/min) · Vision: 3,000 images/mo (10 MB, 400 def. / 1,200 max out, 60/min).',
            },
            {
              category: 'Pro+ ($49/mo) · 1 GB R2',
              collectedData: '10,000 compressions/mo · max 20 MB/file · 120 req/min.',
              processor: '180,000s (50h)/mo · max 15 MB & 300s/file · 120 req/min.',
              retention: 'Text: 50,000,000 tokens/mo (max 1,500 out, 150/min) · Vision: 7,500 images/mo (10 MB, 400 def. / 1,500 max out, 120/min).',
            },
          ],
        },
      },
      {
        id: 'how-to-accelerate-integration',
        number: '06',
        title: 'How to accelerate implementation and rollout',
        paragraphs: [
          'Instead of hand-writing boilerplate payloads, open Cloud API → No-code inside your dashboard to ship your integration much faster:',
        ],
        bullets: [
          'Single-service mini-schemas: pick the exact OpenAPI 3.1.0 scope your workflow needs—Compression, Cloud Upload, Voice Analysis, Text Analysis, Vision Analysis, or All Services. Smaller schemas keep AI agent context lean in ChatGPT Actions, Dify, and LangChain while preventing wrong-tool calls.',
          'One-click ZIP bundle: download a ready-to-import archive containing the pruned OpenAPI JSON (openapi-botvex-cloud-*.json), practical cURL/HTTP examples (cloud-api-nocode-config.json), and a quick-start README.txt.',
          'Keep behavior outside your workflow graph: manage bot tone and visual inspection priorities inside Cloud API → Instructions rather than hardcoding long prompts across n8n, Make, or ManyChat nodes. Updates apply immediately to live traffic.',
          'Monitor and scale smoothly: inspect live consumption cards in the dashboard or call /status endpoints, and check our Implementation Manual (No-Code & API) and Subscriptions documentation as traffic grows.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Cloud API Documentation. Also review our Implementation Manual (No-Code & API), Subscriptions documentation, Content Policies, Privacy and Usage Policies, and Terms and Conditions.',
  },

  pt: {
    documentTitle: 'Documentação Cloud API',
    documentCategory: 'Guia funcional, limites por plano e conexão técnica',
    effectiveLabel: 'Última atualização',
    effectiveDate: '27 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Escopo',
    appliesTo: 'BotVex Cloud API (Compressão, Nuvem R2, Voz, Texto e Visão)',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'A Cloud API reúne em uma única chave de acesso cinco recursos prontos para bots e automações: compressão de imagens para WebP, armazenamento em nuvem com URL pública, transcrição de áudios, geração de texto com IA e compreensão visual de imagens. Veja aqui como funciona por fora, o que é preciso para conectar, os limites de cada plano e como acelerar sua integração.',
    sections: [
      {
        id: 'o-que-e-e-como-funciona-por-fora',
        number: '01',
        title: 'O que é a Cloud API e como funciona por fora',
        paragraphs: [
          'Ao contrário da extração completa de catálogos de loja, a Cloud API trabalha sob demanda em tempo real: seu bot, servidor ou fluxo no n8n/Make envia uma imagem, áudio, URL ou mensagem via HTTP e recebe o resultado na mesma requisição, sem precisar criar catálogo antes.',
          'Para quem desenvolve a integração ou para o usuário final no WhatsApp, Telegram ou Instagram, tudo acontece de forma simples e direta:',
        ],
        bullets: [
          'Ao enviar uma foto pesada para comprimir, você recebe em milissegundos um arquivo WebP leve pronto para encaminhar sem ocupar espaço em nuvem, ou uma URL pública estável hospedada no Cloudflare R2.',
          'Ao receber uma nota de voz no WhatsApp ou Telegram, você envia o áudio e recebe a transcrição limpa em texto para o bot interpretar e responder normalmente.',
          'Ao receber uma imagem (comprovante, print de tela, foto de produto ou etiqueta), você envia ao endpoint de visão e recebe uma explicação equilibrada do conteúdo junto com os dados visuais principais, seguindo as regras salvas no seu painel.',
          'Ao precisar responder perguntas ou manter um atendimento automatizado, você chama o endpoint de texto e recebe a resposta natural ou em JSON estruturado.',
        ],
      },
      {
        id: 'o-que-voce-precisa-para-conectar',
        number: '02',
        title: 'O que você precisa para conectar e segurança da chave',
        paragraphs: [
          'Para começar a enviar requisições reais basta ter uma conta ativa na BotVex API (todas as cinco funções já vêm liberadas desde o Plano Gratuito para testes reais) e gerar sua chave em Conta → Cloud API.',
          'Cada conta possui uma chave mestre exclusiva com prefixo sl_cloud_. Por segurança criptográfica, o valor completo aparece uma única vez na criação ou rotação; nossos servidores guardam apenas o hash SHA-256.',
        ],
        bullets: [
          'Autenticação por cabeçalho HTTP: envie sua chave em x-cloud-api-key: sl_cloud_... ou Authorization: Bearer sl_cloud_....',
          'Rotação imediata: se a chave vazar ou precisar ser trocada, gere uma nova com um clique; a anterior é invalidada na hora sem afetar seus arquivos na nuvem nem suas instruções salvas.',
          'Instruções persistentes do bot (opcional): em Cloud API → Instruções, você pode salvar separadamente suas Instruções de texto (até 1.000 caracteres) e Instruções de visão (até 1.000 caracteres). O servidor aplica essas regras automaticamente em cada chamada sem precisar repeti-las em todo nó do n8n ou Make.',
        ],
      },
      {
        id: 'o-que-cada-funcao-oferece',
        number: '03',
        title: 'O que cada função inclui e devolve na prática',
        paragraphs: [
          'As cinco funções usam a mesma chave sl_cloud_ e contam ainda com rotas /status para acompanhar saldo, consumo mensal e saúde de cada motor.',
        ],
        table: {
          headers: ['Função e endpoints', 'O que recebe', 'O que devolve', 'Funcionamento prático'],
          rows: [
            {
              category: 'Compressão WebP · POST /api/v1/media/process (mode: "binary") · GET /api/v1/media/status',
              collectedData: 'JPG, PNG, WebP, GIF, AVIF, TIFF ou SVG (binário, multipart, base64 ou sourceKey > 4 MB).',
              processor: 'Arquivo image/webp pronto para envio ou JSON com base64, dimensões e percentual de economia.',
              retention: 'Não consome espaço na nuvem; ideal para otimizar fotos na hora antes de enviar pelo WhatsApp.',
            },
            {
              category: 'Nuvem R2 · POST /api/v1/media/process (mode: "r2") · DELETE /api/v1/media/image',
              collectedData: 'Imagem original + opcionais replaceImageId (troca limpa sem acúmulo) ou folder.',
              processor: 'JSON com imageId (UUID), publicUrl em CDN global, peso antes/depois e MB utilizados.',
              retention: 'A URL pública permanece ativa até você excluir ou substituir o arquivo; apagar libera MB na hora.',
            },
            {
              category: 'Análise de voz · POST /api/v1/audio/transcribe · GET /api/v1/audio/status',
              collectedData: 'Nota de voz ou áudio OGG/Opus, MP3, WAV, M4A, WebM, FLAC ou MP4 (direto ou sourceKey > 4 MB).',
              processor: 'JSON com text transcrito, duração em segundos e saldo mensal restante.',
              retention: 'Ajustado para áudios de WhatsApp e Telegram; envios temporários > 4 MB são apagados logo após transcrever.',
            },
            {
              category: 'Análise de texto · POST /api/v1/text/chat (/generate) · GET /api/v1/text/status',
              collectedData: 'Campo simples message ou histórico messages/history, temperature, maxTokens e jsonMode opcional.',
              processor: 'JSON com reply pronto, contagem de tokens e saldo mensal restante.',
              retention: 'Injeta suas Instruções de texto salvas e opera com failover automático entre provedores.',
            },
            {
              category: 'Análise de visão · POST /api/v1/vision/analyze · GET /api/v1/vision/status',
              collectedData: 'Imagem binária, multipart, imageBase64, imageUrl pública ou sourceKey > 4 MB + prompt opcional e jsonMode.',
              processor: 'JSON com analysis, dimensões da imagem e tokens consumidos.',
              retention: 'Saída padrão enxuta de 400 tokens (~50% compreensão + ~50% fatos visuais essenciais), ampliável até o limite do plano com suas Instruções de visão.',
            },
          ],
        },
      },
      {
        id: 'como-se-conecta-passo-a-passo',
        number: '04',
        title: 'Como se conecta: envio direto, por URL e arquivos > 4 MB',
        paragraphs: [
          'Você escolhe a forma mais prática conforme a origem e o tamanho do arquivo:',
        ],
        bullets: [
          '1. Envio direto em uma chamada (arquivos até 4 MB): envie bytes brutos (Content-Type: image/* ou audio/*), multipart/form-data (campo file) ou JSON (imageBase64 / audioBase64). Tudo resolvido em uma única requisição.',
          '2. Envio por URL pública na Visão (imageUrl): se a foto já estiver acessível via HTTPS público, informe imageUrl no JSON. O servidor valida contra redes privadas (proteção SSRF), baixa com segurança e analisa sem exigir etapas extras no seu fluxo.',
          '3. Ticket em duas etapas para arquivos grandes (> 4 MB até 15 ou 20 MB conforme o plano): solicite um ticket temporário (POST /api/v1/media/upload-ticket, /api/v1/audio/upload-ticket ou /api/v1/vision/upload-ticket), envie o arquivo via PUT para a uploadUrl e chame processar/transcrever/analisar informando o sourceKey. Em Áudio e Visão, o objeto temporário é apagado imediatamente após o uso.',
        ],
      },
      {
        id: 'limites-e-planos-detalhados',
        number: '05',
        title: 'Detalhe exato de cada plano e limites',
        paragraphs: [
          'Todos os planos dão acesso às cinco capacidades da Cloud API. O que muda entre eles é o espaço em nuvem, as cotas mensais, o tamanho máximo por arquivo, o teto de tokens de saída e as requisições por minuto.',
          'Ao atingir qualquer teto mensal ou por minuto, a API devolve HTTP 429 limpo sem nunca gerar cobranças surpresa por excedente:',
        ],
        table: {
          headers: ['Plano e Nuvem R2', 'Compressão WebP', 'Análise de voz (Áudio)', 'Texto e Visão com IA'],
          rows: [
            {
              category: 'Gratuito ($0/mês) · 5 MB em R2',
              collectedData: '20 compressões/mês · máx. 4 MB/arquivo · 5 req/min.',
              processor: '300 s (5 min)/mês · máx. 4 MB e 60 s/arquivo · 5 req/min.',
              retention: 'Texto: 100.000 tokens/mês (máx. 600 saída, 5/min) · Visão: 20 imagens/mês (4 MB, 400 pad. / 500 máx. saída, 5/min).',
            },
            {
              category: 'Plus ($9/mês) · 50 MB em R2',
              collectedData: '400 compressões/mês · máx. 8 MB/arquivo · 15 req/min.',
              processor: '10.800 s (3 h)/mês · máx. 5 MB e 120 s/arquivo · 15 req/min.',
              retention: 'Texto: 5.000.000 tokens/mês (máx. 1.000 saída, 20/min) · Visão: 300 imagens/mês (5 MB, 400 pad. / 800 máx. saída, 15/min).',
            },
            {
              category: 'Plus+ ($15/mês) · 150 MB em R2',
              collectedData: '1.200 compressões/mês · máx. 12 MB/arquivo · 30 req/min.',
              processor: '28.800 s (8 h)/mês · máx. 8 MB e 180 s/arquivo · 30 req/min.',
              retention: 'Texto: 12.000.000 tokens/mês (máx. 1.000 saída, 40/min) · Visão: 900 imagens/mês (8 MB, 400 pad. / 1.000 máx. saída, 30/min).',
            },
            {
              category: 'Pro ($29/mês) · 500 MB em R2',
              collectedData: '4.000 compressões/mês · máx. 20 MB/arquivo · 60 req/min.',
              processor: '72.000 s (20 h)/mês · máx. 15 MB e 300 s/arquivo · 60 req/min.',
              retention: 'Texto: 25.000.000 tokens/mês (máx. 1.200 saída, 80/min) · Visão: 3.000 imagens/mês (10 MB, 400 pad. / 1.200 máx. saída, 60/min).',
            },
            {
              category: 'Pro+ ($49/mês) · 1 GB em R2',
              collectedData: '10.000 compressões/mês · máx. 20 MB/arquivo · 120 req/min.',
              processor: '180.000 s (50 h)/mês · máx. 15 MB e 300 s/arquivo · 120 req/min.',
              retention: 'Texto: 50.000.000 tokens/mês (máx. 1.500 saída, 150/min) · Visão: 7.500 imagens/mês (10 MB, 400 pad. / 1.500 máx. saída, 120/min).',
            },
          ],
        },
      },
      {
        id: 'como-acelerar-a-implementacao',
        number: '06',
        title: 'Como acelerar a implementação e integração',
        paragraphs: [
          'Dentro da área autenticada, em Cloud API → No-code, disponibilizamos atalhos práticos para colocar tudo no ar rapidamente:',
        ],
        bullets: [
          'Mini-esquemas por função única: selecione apenas o escopo desejado — Compressão, Upload na nuvem, Análise de voz, Análise de texto, Análise de visão ou Todos os serviços. Esquemas enxutos economizam contexto em ChatGPT Actions, Dify ou LangChain e evitam chamadas erradas.',
          'Pacote ZIP completo em um clique: baixe o OpenAPI 3.1.0 enxuto (openapi-botvex-cloud-*.json), o arquivo de configuração com exemplos cURL e payloads reais (cloud-api-nocode-config.json) e o README.txt pronto para n8n, Make ou ManyChat.',
          'Separe o comportamento do fluxo: mantenha suas regras de atendimento em Cloud API → Instruções em vez de duplicar prompts gigantes dentro dos nós do n8n ou Make; qualquer ajuste no painel vale na hora.',
          'Acompanhe o consumo em tempo real: consulte os medidores do painel ou os endpoints /status e confira nosso Manual de implementação (No-Code e API) e a Documentação de assinaturas para planejar upgrades.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Documentação Cloud API. Consulte também nosso Manual de implementação (No-Code e API), Documentação de assinaturas, Políticas de conteúdo, Políticas de privacidade e uso e Termos e condições.',
  },
};
