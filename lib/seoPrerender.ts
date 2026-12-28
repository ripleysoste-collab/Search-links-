export const CANONICAL_SITE_ORIGIN = 'https://www.botvexapi.com';

export interface PrerenderLink {
  path: string;
  label: string;
}

export interface PrerenderSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface RoutePrerenderContent {
  canonicalPath: string;
  eyebrow: string;
  h1: string;
  lead: string;
  sections: PrerenderSection[];
  relatedPaths: string[];
}

export const ALL_CANONICAL_NAV_LINKS: PrerenderLink[] = [
  { path: '/', label: 'Inicio · BotVex API' },
  { path: '/manual-de-implementacion', label: 'Manual de implementación (No-Code & API)' },
  { path: '/documentacion-cloud-api', label: 'Documentación Cloud API (WebP, Voz, Texto y Visión)' },
  { path: '/documentacion-extraccion-de-catalogo', label: 'Extracción de catálogo y URLs' },
  { path: '/documentacion-edicion-de-imagenes', label: 'Estudio IA de edición de imágenes' },
  { path: '/documentacion-trafico', label: 'Control de tráfico y seguridad' },
  { path: '/modo-agencia', label: 'Modo Agencia y webhooks' },
  { path: '/cosas-a-tener-en-cuenta-modo-agencia', label: 'Guía práctica Modo Agencia' },
  { path: '/responsabilidad-modo-agencia', label: 'Responsabilidad Modo Agencia' },
  { path: '/planes', label: 'Planes y precios ($0–$49/mes)' },
  { path: '/documentacion-plan-gratuito', label: 'Plan Gratuito ($0/mes)' },
  { path: '/documentacion-plan-plus', label: 'Plan Plus ($9/mes)' },
  { path: '/documentacion-plan-plus-max', label: 'Plan Plus+ ($15/mes)' },
  { path: '/documentacion-plan-pro', label: 'Plan Pro ($29/mes)' },
  { path: '/documentacion-plan-pro-max', label: 'Plan Pro+ ($49/mes)' },
  { path: '/documentacion-suscripciones', label: 'Documentación de suscripciones' },
  { path: '/documentacion-pagos-y-clientes', label: 'Pagos y clientes (Creem)' },
  { path: '/banco-publico', label: 'Banco público de imágenes' },
  { path: '/search-link-core', label: 'Search Link Core (Empresa)' },
  { path: '/contactanos', label: 'Contáctanos y soporte' },
  { path: '/terminos-y-condiciones', label: 'Términos y condiciones' },
  { path: '/politicas-de-privacidad', label: 'Políticas de privacidad' },
  { path: '/politicas-de-reembolso', label: 'Políticas de reembolso' },
  { path: '/politicas-de-contenido', label: 'Políticas de contenido' },
  { path: '/politicas-de-cookies', label: 'Políticas de cookies' },
  { path: '/propiedad-intelectual-y-responsabilidad', label: 'Propiedad intelectual y responsabilidad' },
];

const NAV_LABEL_BY_PATH = new Map<string, string>(
  ALL_CANONICAL_NAV_LINKS.map((item) => [item.path, item.label]),
);

const PLANS_COMPARISON_TABLE = {
  headers: ['Plan', 'Precio', 'Imágenes WebP', 'Servicios', 'Solicitudes API/mes', 'Cloud API (R2 · WebP · Voz · Texto · Visión)', 'BotVex AI/día'],
  rows: [
    ['Gratuito (Free)', '$0 / mes', '20', '3', '1,000', '5 MB · 20 comp. · 5 min voz · 100K txt · 20 vis/mes', '5'],
    ['Plus', '$9 / mes', '80', '5', '8,000', '50 MB · 400 comp. · 3 h voz · 5M txt · 300 vis/mes', '20'],
    ['Plus+', '$15 / mes', '160', '10', '25,000', '150 MB · 1,200 comp. · 8 h voz · 12M txt · 900 vis/mes', '50'],
    ['Pro', '$29 / mes', '350', '20', '75,000', '500 MB · 4,000 comp. · 20 h voz · 25M txt · 3,000 vis/mes', '120'],
    ['Pro+', '$49 / mes', '600', '50', '150,000', '1 GB · 10,000 comp. · 50 h voz · 50M txt · 7,500 vis/mes', '250'],
  ],
};

const ROUTE_CONTENT_MAP: Record<string, RoutePrerenderContent> = {
  '/': {
    canonicalPath: '/',
    eyebrow: 'Search Link Core · BotVex API',
    h1: 'BotVex API — Catálogo WebP y Cloud API de Voz, Texto y Visión para bots de WhatsApp e IA',
    lead: 'Convierte cualquier URL de tienda (Shopify, WooCommerce, Tiendanube o sitios propios) en una API de catálogo JSON ultrarrápida y opera la API de imagen de WhatsApp más completa en WebP con Cloud API: compresión al vuelo, nube R2, transcripción de notas de voz, generación de texto y visión artificial para n8n, Make, ManyChat, Telegram y agentes de IA.',
    sections: [
      {
        heading: '¿Para qué sirve BotVex API y Cloud API?',
        paragraphs: [
          'BotVex API automatiza todo el flujo entre una tienda online y un bot conversacional. Pegas un enlace público o subes imágenes desde tu dispositivo, nuestros tres agentes de visión con inteligencia artificial clasifican cada producto, limpian títulos y categorías, comprimen cada foto a WebP ligero (aprox. 30–50 KB en CDN global) y publican endpoints REST JSON listos para usar con esquema OpenAPI 3.1.0.',
          'Además, con BotVex Cloud API (una única llave sl_cloud_ habilitada desde el Plan Gratuito), cualquier desarrollador o flujo No-Code en n8n, Make o WhatsApp puede comprimir imágenes a WebP binario (/api/v1/media/process), alojar en Cloudflare R2 con URL pública, transcribir notas de voz OGG/MP3/WAV (/api/v1/audio/transcribe), generar respuestas de texto con instrucciones guardadas (/api/v1/text/chat) y analizar fotos, capturas o comprobantes por binario, base64, enlace o ticket > 4 MB (/api/v1/vision/analyze).',
        ],
        bullets: [
          'API de catálogo visual: convierte tiendas Shopify, WooCommerce y catálogos personalizados en JSON limpio.',
          'API de imagen de WhatsApp y Cloud API 5-en-1: compresión WebP binaria, nube R2, transcripción de voz, chat de texto y visión IA.',
          'Instrucciones persistentes y mini-esquemas OpenAPI 3.1.0 descargables en ZIP para ChatGPT Actions, Dify, n8n, Make y ManyChat.',
          'Seguridad empresarial: claves x-api-key y sl_cloud_, Quick Security HMAC-SHA256, HTTP 429 sin sobrecargos y Modo Agencia.',
        ],
      },
      {
        heading: 'Comparativa oficial de planes y cuotas',
        paragraphs: [
          'Comienza gratis a $0/mes sin tarjeta de crédito —con acceso tanto al catálogo JSON como a cuotas iniciales de las 5 funciones de Cloud API— y escala de forma predecible con protección automática HTTP 429.',
        ],
        table: PLANS_COMPARISON_TABLE,
      },
      {
        heading: 'What is BotVex API & Cloud API? (English Summary)',
        paragraphs: [
          'BotVex API by Search Link Core combines an AI-indexed visual catalog REST API with a multimodal Cloud API (WebP compression, permanent R2 CDN hosting, WhatsApp/Telegram voice transcription, saved-instruction text chat, and vision analysis) accessible under one sl_cloud_ key starting on the Free $0/mo tier for WhatsApp, Instagram, Telegram, n8n, Make, ManyChat, and Custom GPT Actions.',
        ],
      },
    ],
    relatedPaths: [
      '/documentacion-cloud-api',
      '/manual-de-implementacion',
      '/documentacion-extraccion-de-catalogo',
      '/documentacion-edicion-de-imagenes',
      '/documentacion-trafico',
      '/planes',
      '/modo-agencia',
      '/search-link-core',
    ],
  },
  '/manual-de-implementacion': {
    canonicalPath: '/manual-de-implementacion',
    eyebrow: 'Documentación oficial · Integración No-Code y REST',
    h1: 'Manual de implementación: conecta tu API de catálogo y Cloud API a WhatsApp, n8n y Make',
    lead: 'Guía paso a paso para integrar BotVex API, sus mini-esquemas OpenAPI 3.1.0 y BotVex Cloud API (WebP, R2, voz, texto y visión) con WhatsApp, Instagram, Telegram, n8n, Make, ManyChat, Zapier y agentes de IA.',
    sections: [
      {
        heading: 'Cómo hacer tu primera petición REST de catálogo',
        bullets: [
          'Paso 1: Crea un servicio pegando la URL pública de tu tienda o subiendo fotos JPG, PNG o WebP.',
          'Paso 2: Copia tu endpoint GET /api/v1/services/{slug} y tu cabecera privada x-api-key (o Authorization: Bearer).',
          'Paso 3: Importa el archivo OpenAPI 3.1.0 JSON o el paquete ZIP No-Code en n8n, Make, ManyChat o ChatGPT Actions.',
          'Paso 4: Devuelve tarjetas de producto con título, categoría, descripción y enlace imagen_url en WebP dentro de WhatsApp u otros canales.',
        ],
      },
      {
        heading: 'Cloud API 5-en-1: WebP, R2, Voz, Texto y Visión (API de imagen de WhatsApp)',
        paragraphs: [
          'Con tu clave x-cloud-api-key (prefijo sl_cloud_), habilitada desde el Plan Gratuito ($0/mes) con cuotas iniciales hasta Pro+ ($49/mes), puedes operar cinco endpoints modulares: POST /api/v1/media/process para compresión WebP binaria o publicación permanente en Cloudflare R2, POST /api/v1/audio/transcribe para convertir notas de voz OGG/MP3/WAV en texto, POST /api/v1/text/chat para responder con Instrucciones de texto guardadas y POST /api/v1/vision/analyze para analizar imágenes por binario, base64, imageUrl o upload-ticket (> 4 MB).',
          'Desde Cuenta → Cloud API → No-code puedes descargar mini-esquemas OpenAPI 3.1.0 individuales por función o el paquete completo en ZIP con ejemplos reales para cURL, n8n y Make.',
        ],
      },
      {
        heading: 'OpenAPI 3.1.0 & Cloud API Integration Guide (English)',
        paragraphs: [
          'Connect GET /api/v1/services/{slug} catalog endpoints alongside Cloud API endpoints (/api/v1/media/process, /api/v1/audio/transcribe, /api/v1/text/chat, /api/v1/vision/analyze) into n8n HTTP Request nodes, Make HTTP modules, ManyChat External Requests, and Custom GPT Actions using scoped OpenAPI 3.1.0 mini-schemas.',
        ],
      },
    ],
    relatedPaths: [
      '/documentacion-cloud-api',
      '/documentacion-extraccion-de-catalogo',
      '/documentacion-trafico',
      '/documentacion-edicion-de-imagenes',
      '/modo-agencia',
      '/planes',
    ],
  },
  '/documentacion-cloud-api': {
    canonicalPath: '/documentacion-cloud-api',
    eyebrow: 'Documentación oficial · Cloud API',
    h1: 'Documentación Cloud API: Compresión WebP, Nube R2, Voz, Texto y Visión con IA',
    lead: 'Una sola llave sl_cloud_ habilitada desde el Plan Gratuito ($0/mes) para comprimir imágenes a WebP, alojarlas en Cloudflare R2, transcribir notas de voz de WhatsApp y Telegram, generar texto guiado y analizar imágenes con visión artificial.',
    sections: [
      {
        heading: 'Las cinco funciones de BotVex Cloud API',
        table: {
          headers: ['Función', 'Endpoint principal', 'Entrada admitida', 'Salida optimizada'],
          rows: [
            ['Compresión WebP', 'POST /api/v1/media/process (mode: "binary")', 'JPG, PNG, WebP, GIF, AVIF, TIFF, SVG o sourceKey > 4 MB', 'Archivo image/webp ligero o JSON con base64 y ahorro'],
            ['Nube R2 CDN', 'POST /api/v1/media/process (mode: "r2")', 'Imagen + replaceImageId o folder opcional', 'JSON con imageId UUID, publicUrl CDN y uso en MB'],
            ['Análisis de voz', 'POST /api/v1/audio/transcribe', 'OGG/Opus, MP3, WAV, M4A, WebM, FLAC, MP4 o ticket > 4 MB', 'JSON con transcripción limpia y segundos restantes'],
            ['Análisis de texto', 'POST /api/v1/text/chat', 'message o historial messages + jsonMode opcional', 'JSON con reply aplicando Instrucciones de texto guardadas'],
            ['Análisis de visión', 'POST /api/v1/vision/analyze', 'Binario, multipart, imageBase64, imageUrl o sourceKey > 4 MB', 'JSON compacto (~50 % comprensión, ~50 % hechos visibles)'],
          ],
        },
      },
      {
        heading: 'Cómo conectarte y acelerar la integración No-Code',
        bullets: [
          'Autenticación única: envía tu clave sl_cloud_ mediante header x-cloud-api-key o Authorization: Bearer (con rotación instantánea desde Cuenta → Cloud API).',
          'Instrucciones persistentes separadas: guarda hasta 1,000 caracteres para Texto y hasta 1,000 caracteres para Visión directamente en tu panel para evitar prompts repetidos en n8n o Make.',
          'Archivos > 4 MB sin bloqueo HTTP: solicita un ticket temporal en /upload-ticket, sube con PUT a uploadUrl y procesa por sourceKey con purga automática en Audio y Visión.',
          'Mini-esquemas OpenAPI 3.1.0 en ZIP: descarga esquemas por función única o completos desde Cloud API → No-code para ahorrar tokens en ChatGPT Actions, Dify y agentes IA.',
        ],
      },
      {
        heading: 'BotVex Cloud API Overview (English)',
        paragraphs: [
          'BotVex Cloud API exposes five production endpoints under a single sl_cloud_ credential starting on the Free $0/mo plan (5 MB R2, 20 compressions, 300s audio, 100K text tokens, 20 vision analyses) and scaling up to Pro+ $49/mo (1 GB R2, 10,000 compressions, 50h audio, 50M text tokens, 7,500 vision analyses). Download scoped OpenAPI 3.1.0 mini-schemas and persist brand Text and Vision rules right from your workspace.',
        ],
      },
    ],
    relatedPaths: [
      '/manual-de-implementacion',
      '/planes',
      '/documentacion-plan-gratuito',
      '/documentacion-suscripciones',
      '/politicas-de-privacidad',
      '/politicas-de-contenido',
    ],
  },
  '/documentacion-extraccion-de-catalogo': {
    canonicalPath: '/documentacion-extraccion-de-catalogo',
    eyebrow: 'Documentación oficial · Catálogos y WebP',
    h1: 'Extracción de catálogo y URLs: convierte Shopify, WooCommerce o fotos en API JSON',
    lead: 'Descubre cómo BotVex API rastrea tiendas públicas y procesa lotes de imágenes locales para generar una API de catálogo visual optimizada en WebP y servida desde CDN global.',
    sections: [
      {
        heading: 'Dos formas de crear tu catálogo visual',
        bullets: [
          'Desde URL de tienda: compatible con Shopify, WooCommerce, Tiendanube y sitios web de comercio electrónico públicos.',
          'Desde almacenamiento local: sube lotes de fotos JPG, PNG o WebP directamente desde celular o computadora.',
          'Conversión automática: cada imagen se redimensiona y comprime a WebP (1024 px, aprox. 30–50 KB) para carga instantánea en WhatsApp y móviles.',
        ],
      },
      {
        heading: 'Pipeline multiagente de indexación con IA',
        paragraphs: [
          'Tres agentes especializados de visión artificial inspeccionan cada producto: el primero detecta textura, forma y contexto visual; el segundo normaliza categorías, subcategorías y elimina ruido de la tienda; el tercero fija el esquema JSON estricto y publica los cambios en tu endpoint en vivo sin romper integraciones activas.',
        ],
      },
    ],
    relatedPaths: [
      '/manual-de-implementacion',
      '/documentacion-edicion-de-imagenes',
      '/banco-publico',
      '/planes',
    ],
  },
  '/documentacion-edicion-de-imagenes': {
    canonicalPath: '/documentacion-edicion-de-imagenes',
    eyebrow: 'Documentación oficial · Estudio IA',
    h1: 'Edición de imágenes con IA: mejora fotos de productos para WhatsApp y catálogos WebP',
    lead: 'Transforma fotografías oscuras o desordenadas en imágenes limpias de estudio en un clic, con recompresión WebP automática y reindexación de metadatos sin cambiar la URL de tu API.',
    sections: [
      {
        heading: 'Cómo funciona el Estudio IA exprés',
        bullets: [
          'Mejora iluminación, fondo limpio y nitidez comercial para cada producto individual.',
          'Recomprime automáticamente el resultado en formato WebP ligero alojado en Cloudflare R2.',
          'Mantiene intacta la estructura de tu endpoint REST JSON para que tus bots sigan respondiendo sin interrupciones.',
        ],
      },
      {
        heading: 'Límites y cuotas por plan',
        paragraphs: [
          'Las ediciones mensuales de imágenes con IA están incluidas en los planes Plus, Plus+, Pro y Pro+. Consulta la tabla completa de capacidades en la documentación de planes y suscripciones.',
        ],
      },
    ],
    relatedPaths: [
      '/documentacion-extraccion-de-catalogo',
      '/banco-publico',
      '/documentacion-suscripciones',
      '/planes',
    ],
  },
  '/documentacion-trafico': {
    canonicalPath: '/documentacion-trafico',
    eyebrow: 'Documentación oficial · Seguridad API',
    h1: 'Control de tráfico, límites de tasa y seguridad HMAC-SHA256 para tu API',
    lead: 'Protege tus endpoints de catálogo e imágenes frente a picos de tráfico o bots no autorizados con cuotas por minuto, hora y día, filtrado de IP y Quick Security HMAC-SHA256.',
    sections: [
      {
        heading: 'Capas de protección incluidas',
        bullets: [
          'Límites configurables por minuto, hora, día y volumen total de solicitudes en cada servicio.',
          'Defensa anti-ráfaga (anti-burst) de 3 capas para evitar que un bucle consuma tu cuota mensual.',
          'Suspensión instantánea de servicios y rotación segura de claves privadas x-api-key.',
          'Quick Security HMAC-SHA256 y filtrado por IP o token para tráfico de producción.',
        ],
      },
      {
        heading: 'Protección sin sobrecargos (HTTP 429)',
        paragraphs: [
          'Al alcanzar el techo mensual de tu plan, el endpoint devuelve una respuesta JSON HTTP 429 limpia en lugar de generar cobros inesperados. Tu catálogo y URLs permanecen seguros e intactos hasta el reinicio del ciclo o una mejora de plan.',
        ],
      },
    ],
    relatedPaths: [
      '/manual-de-implementacion',
      '/modo-agencia',
      '/documentacion-suscripciones',
      '/planes',
    ],
  },
  '/modo-agencia': {
    canonicalPath: '/modo-agencia',
    eyebrow: 'Documentación oficial · Agencias y Desarrolladores',
    h1: 'Modo Agencia y sincronización con webhooks firmados para múltiples clientes',
    lead: 'Crea y administra catálogos API aislados para cada cliente desde una sola cuenta de desarrollador, con esquemas JSON personalizados y webhooks firmados con HMAC.',
    sections: [
      {
        heading: 'Pensado para agencias de automatización y bots',
        bullets: [
          'Endpoints REST y claves API independientes por cada tienda o cliente.',
          'Sincronización automática hacia tu servidor externo mediante webhooks firmados (HMAC).',
          'Monitoreo de tráfico y controles de seguridad por servicio.',
          'Documentación pública de buenas prácticas y responsabilidades operativas.',
        ],
      },
    ],
    relatedPaths: [
      '/cosas-a-tener-en-cuenta-modo-agencia',
      '/responsabilidad-modo-agencia',
      '/documentacion-plan-pro-max',
      '/manual-de-implementacion',
    ],
  },
  '/cosas-a-tener-en-cuenta-modo-agencia': {
    canonicalPath: '/cosas-a-tener-en-cuenta-modo-agencia',
    eyebrow: 'Documentación oficial · Operación Agencia',
    h1: 'Cosas a tener en cuenta en el Modo Agencia de BotVex API',
    lead: 'Recomendaciones operativas, verificación de firmas HMAC, gestión de reintentos y diseño de esquemas JSON para operar catálogos de clientes en producción.',
    sections: [
      {
        heading: 'Buenas prácticas de despliegue',
        bullets: [
          'Valida siempre la firma HMAC en tu backend antes de procesar eventos de sincronización.',
          'Mantén aisladas las claves API y reglas de tráfico de cada cliente.',
          'Utiliza respuestas HTTP 2xx rápidas y procesa actualizaciones pesadas de forma asíncrona.',
          'Revisa periodicamente las cuotas de almacenamiento WebP y solicitudes mensuales por cuenta.',
        ],
      },
    ],
    relatedPaths: [
      '/modo-agencia',
      '/responsabilidad-modo-agencia',
      '/documentacion-trafico',
    ],
  },
  '/responsabilidad-modo-agencia': {
    canonicalPath: '/responsabilidad-modo-agencia',
    eyebrow: 'Marco legal · Modo Agencia',
    h1: 'Responsabilidad y propiedad en el Modo Agencia — BotVex API',
    lead: 'Alcance de responsabilidades, propiedad de datos, administración de servidores externos y lineamientos operativos para integraciones de clientes en Modo Agencia.',
    sections: [
      {
        heading: 'Límites de servicio y gobernanza de datos',
        paragraphs: [
          'Las agencias y desarrolladores que conectan servidores externos mediante webhooks conservan la responsabilidad sobre la disponibilidad, seguridad y cumplimiento legal de su infraestructura de destino y de los catálogos que publican en nombre de sus clientes.',
          'Search Link Core provee la infraestructura de extracción, indexación visual, almacenamiento WebP y entrega de endpoints REST JSON conforme a los términos y políticas vigentes.',
        ],
      },
    ],
    relatedPaths: [
      '/modo-agencia',
      '/cosas-a-tener-en-cuenta-modo-agencia',
      '/terminos-y-condiciones',
      '/propiedad-intelectual-y-responsabilidad',
    ],
  },
  '/planes': {
    canonicalPath: '/planes',
    eyebrow: 'Precios transparentes · BotVex API',
    h1: 'Planes y precios de BotVex API ($0–$49/mes) — Catálogo WebP y Cloud API completa',
    lead: 'Empieza gratis sin tarjeta de crédito con el Plan Gratuito ($0/mes) —incluyendo catálogo WebP y cuotas iniciales en las 5 funciones de Cloud API— y escala hasta 150,000 req/mes, 600 imágenes de catálogo, 1 GB en R2, 50 h de voz, 50M tokens de texto y 7,500 análisis visuales en Pro+.',
    sections: [
      {
        heading: 'Comparación detallada de todos los planes',
        table: PLANS_COMPARISON_TABLE,
      },
      {
        heading: 'Preguntas clave sobre facturación y Cloud API',
        bullets: [
          'Facturación mensual segura procesada por Creem como Merchant of Record.',
          'Sin cobros ocultos por exceso: al llegar al límite se responde HTTP 429 hasta reiniciar el mes o cambiar de plan.',
          'Las 5 funciones de Cloud API (WebP, R2, Audio, Texto y Visión) están activas desde el Plan Gratuito ($0/mes) con escalado mensual hasta Pro+.',
        ],
      },
    ],
    relatedPaths: [
      '/documentacion-cloud-api',
      '/documentacion-plan-gratuito',
      '/documentacion-plan-plus',
      '/documentacion-plan-plus-max',
      '/documentacion-plan-pro',
      '/documentacion-plan-pro-max',
      '/documentacion-suscripciones',
      '/documentacion-pagos-y-clientes',
    ],
  },
  '/documentacion-plan-gratuito': {
    canonicalPath: '/documentacion-plan-gratuito',
    eyebrow: 'Especificaciones técnicas · Plan Gratuito',
    h1: 'Plan Gratuito ($0/mes): cuotas de catálogo y Cloud API de prueba en BotVex API',
    lead: 'Ideal para probar tu primera API de catálogo visual y las cinco capacidades de Cloud API (WebP, R2, voz, texto y visión) en WhatsApp, Telegram, n8n o Make sin tarjeta de crédito.',
    sections: [
      {
        heading: 'Cuotas oficiales del Plan Gratuito',
        bullets: [
          'Precio: $0 USD / mes (sin tarjeta requerida).',
          'Catálogo visual: hasta 20 imágenes WebP, 3 servicios API activos, 1,000 solicitudes/mes y 5 consultas diarias en BotVex AI.',
          'Cloud API Nube y Compresión: 5 MB en R2, 20 compresiones WebP/mes (máx. 4 MB/archivo, 5 req/min).',
          'Cloud API Voz: 300 s (5 min)/mes de transcripción de audio (máx. 4 MB y 60 s/archivo, 5 req/min).',
          'Cloud API Texto y Visión: 100,000 tokens de texto/mes (máx. 600 salida) y 20 análisis visuales/mes (máx. 4 MB, 500 tokens salida).',
        ],
      },
    ],
    relatedPaths: ['/documentacion-cloud-api', '/planes', '/documentacion-plan-plus', '/documentacion-suscripciones'],
  },
  '/documentacion-plan-plus': {
    canonicalPath: '/documentacion-plan-plus',
    eyebrow: 'Especificaciones técnicas · Plan Plus',
    h1: 'Plan Plus ($9/mes): API de catálogo, Cloud API 50 MB (3 h voz, 300 visión) y HMAC',
    lead: 'El primer nivel profesional para tiendas activas y bots en WhatsApp que necesitan mayor volumen de catálogo, edición IA de fotos y cuotas amplias en toda la suite de Cloud API.',
    sections: [
      {
        heading: 'Cuotas oficiales del Plan Plus',
        bullets: [
          'Precio: $9 USD / mes.',
          'Catálogo visual: 80 imágenes WebP, 5 servicios activos, 8,000 solicitudes/mes, 12 ediciones IA/mes y 20 BotVex AI/día.',
          'Cloud API Nube y Compresión: 50 MB en R2, 400 compresiones WebP/mes (máx. 8 MB/archivo, 15 req/min).',
          'Cloud API Voz: 10,800 s (3 h)/mes de transcripción (máx. 5 MB y 120 s/archivo, 15 req/min).',
          'Cloud API Texto y Visión: 5,000,000 tokens de texto/mes y 300 análisis de visión/mes (máx. 5 MB/imagen, 800 tokens salida).',
          'Incluye Quick Security HMAC-SHA256 y sincronización de servidor.',
        ],
      },
    ],
    relatedPaths: ['/documentacion-cloud-api', '/planes', '/documentacion-plan-plus-max', '/documentacion-pagos-y-clientes', '/manual-de-implementacion'],
  },
  '/documentacion-plan-plus-max': {
    canonicalPath: '/documentacion-plan-plus-max',
    eyebrow: 'Especificaciones técnicas · Plan Plus+',
    h1: 'Plan Plus+ ($15/mes): 25,000 solicitudes API y Cloud API 150 MB (8 h voz, 900 visión)',
    lead: 'Diseñado para negocios en crecimiento que actualizan catálogos diariamente y procesan audio, texto e imágenes WebP en WhatsApp, Instagram, n8n o Make.',
    sections: [
      {
        heading: 'Cuotas oficiales del Plan Plus+',
        bullets: [
          'Precio: $15 USD / mes.',
          'Catálogo visual: 160 imágenes WebP, 10 servicios activos, 25,000 solicitudes/mes, 30 ediciones IA/mes y 50 BotVex AI/día.',
          'Cloud API Nube y Compresión: 150 MB en R2, 1,200 compresiones WebP/mes (máx. 12 MB/archivo, 30 req/min).',
          'Cloud API Voz: 28,800 s (8 h)/mes de transcripción (máx. 8 MB y 180 s/archivo, 30 req/min).',
          'Cloud API Texto y Visión: 12,000,000 tokens de texto/mes y 900 análisis visuales/mes (máx. 8 MB/imagen, 1,000 tokens salida).',
        ],
      },
    ],
    relatedPaths: ['/documentacion-cloud-api', '/planes', '/documentacion-plan-plus', '/documentacion-plan-pro', '/documentacion-suscripciones'],
  },
  '/documentacion-plan-pro': {
    canonicalPath: '/documentacion-plan-pro',
    eyebrow: 'Especificaciones técnicas · Plan Pro',
    h1: 'Plan Pro ($29/mes): 75,000 solicitudes API y Cloud API 500 MB (20 h voz, 3,000 visión)',
    lead: 'Rendimiento de producción para comercios y flujos automatizados de alto tráfico con protección anti-ráfaga de 40 req/s y medio gigabyte de almacenamiento WebP en Cloud API.',
    sections: [
      {
        heading: 'Cuotas oficiales del Plan Pro',
        bullets: [
          'Precio: $29 USD / mes.',
          'Catálogo visual: 350 imágenes WebP, 20 servicios activos, 75,000 solicitudes/mes, anti-ráfaga 40 req/s y 120 BotVex AI/día.',
          'Cloud API Nube y Compresión: 500 MB en R2, 4,000 compresiones WebP/mes (máx. 20 MB/archivo, 60 req/min).',
          'Cloud API Voz: 72,000 s (20 h)/mes de transcripción (máx. 15 MB y 300 s/archivo, 60 req/min).',
          'Cloud API Texto y Visión: 25,000,000 tokens de texto/mes (máx. 1,200 salida) y 3,000 análisis visuales/mes (máx. 10 MB/imagen).',
        ],
      },
    ],
    relatedPaths: ['/documentacion-cloud-api', '/planes', '/documentacion-plan-pro-max', '/documentacion-trafico', '/modo-agencia'],
  },
  '/documentacion-plan-pro-max': {
    canonicalPath: '/documentacion-plan-pro-max',
    eyebrow: 'Especificaciones técnicas · Plan Pro+',
    h1: 'Plan Pro+ ($49/mes): agencias, 150,000 req/mes y Cloud API 1 GB (50 h voz, 7,500 visión)',
    lead: 'El plan superior de BotVex API para agencias de automatización y tiendas de alto volumen con 50 servicios independientes, 600 imágenes de catálogo, 1 GB en R2, 50 h de audio y 50M tokens de texto.',
    sections: [
      {
        heading: 'Cuotas oficiales del Plan Pro+',
        bullets: [
          'Precio: $49 USD / mes.',
          'Catálogo visual: 600 imágenes WebP, 50 servicios activos, 150,000 solicitudes/mes, anti-ráfaga 60 req/s y 250 BotVex AI/día.',
          'Cloud API Nube y Compresión: 1 GB (1,024 MB) en R2, 10,000 compresiones WebP/mes (máx. 20 MB/archivo, 120 req/min).',
          'Cloud API Voz: 180,000 s (50 h)/mes de transcripción (máx. 15 MB y 300 s/archivo, 120 req/min).',
          'Cloud API Texto y Visión: 50,000,000 tokens de texto/mes (máx. 1,500 salida, 150/min) y 7,500 análisis visuales/mes (máx. 10 MB/imagen).',
          'Modo Agencia completo con webhooks HMAC aislados por cliente.',
        ],
      },
    ],
    relatedPaths: ['/documentacion-cloud-api', '/planes', '/modo-agencia', '/documentacion-plan-pro', '/documentacion-pagos-y-clientes'],
  },
  '/documentacion-suscripciones': {
    canonicalPath: '/documentacion-suscripciones',
    eyebrow: 'Documentación oficial · Suscripciones',
    h1: 'Suscripciones, cuotas mensuales y protección sin sobrecargos — BotVex API',
    lead: 'Conoce cómo funcionan los ciclos mensuales, los reinicios de solicitudes API, las cuotas de almacenamiento WebP y la protección HTTP 429 en BotVex API.',
    sections: [
      {
        heading: 'Reglas de consumo y renovación',
        bullets: [
          'Cada plan establece límites transparentes de solicitudes mensuales, imágenes de catálogo, servicios activos y espacio de Cloud API.',
          'Las cuotas mensuales de solicitudes y compresiones se reinician automáticamente en cada ciclo.',
          'Al superar un límite mensual, las peticiones devuelven HTTP 429 sin generar cobros automáticos adicionales.',
          'Puedes subir de plan en cualquier momento para ampliar tus límites al instante.',
        ],
      },
    ],
    relatedPaths: ['/planes', '/documentacion-pagos-y-clientes', '/politicas-de-reembolso'],
  },
  '/documentacion-pagos-y-clientes': {
    canonicalPath: '/documentacion-pagos-y-clientes',
    eyebrow: 'Documentación oficial · Facturación y Creem',
    h1: 'Pagos y clientes: facturación con Creem, cambios de plan y reembolsos en BotVex API',
    lead: 'Detalles completos sobre el procesamiento de pagos con Creem (Merchant of Record), mejoras inmediatas, cambios de plan programados, continuidad de servicios activos y reembolsos.',
    sections: [
      {
        heading: 'Cómo gestiona BotVex API tus pagos',
        paragraphs: [
          'Todas las suscripciones de pago de BotVex API (Plus, Plus+, Pro y Pro+) son procesadas de forma segura por Creem como Merchant of Record, encargándose del cobro internacional, facturación fiscal y gestión de recibos.',
          'Cuando realizas un cambio de plan a uno superior, los nuevos límites se aplican tras confirmar el pago. Si programas un descenso de plan o una cancelación, conservas tus límites actuales hasta el final del periodo pagado y los servicios ya creados permanecen registrados.',
        ],
        bullets: [
          'Merchant of Record oficial: Creem.',
          'Procesamiento transparente de reembolsos aprobados en 3 a 5 días hábiles según método bancario.',
          'Soporte directo de facturación en support@botvexapi.com.',
        ],
      },
    ],
    relatedPaths: ['/documentacion-suscripciones', '/politicas-de-reembolso', '/planes', '/contactanos'],
  },
  '/banco-publico': {
    canonicalPath: '/banco-publico',
    eyebrow: 'Herramienta gratuita · Recursos visuales',
    h1: 'Banco público de imágenes de productos gratis — BotVex API',
    lead: 'Explora fotografías de stock libres de regalías de Pexels y Pixabay directamente dentro de BotVex API para completar y probar tus catálogos visuales de bots.',
    sections: [
      {
        heading: 'Imágenes listas para tus endpoints',
        paragraphs: [
          'Busca fotos de productos en segundos sin salir del estudio de BotVex API, selecciónalas para tus servicios y optimízalas en formato WebP ligero para enviar en WhatsApp, Instagram, Telegram y otros canales.',
        ],
      },
    ],
    relatedPaths: ['/documentacion-extraccion-de-catalogo', '/documentacion-edicion-de-imagenes', '/planes'],
  },
  '/search-link-core': {
    canonicalPath: '/search-link-core',
    eyebrow: 'Empresa oficial',
    h1: 'Search Link Core — Infraestructura de catálogos visuales e IA detrás de BotVex API',
    lead: 'Conoce a Search Link Core, la compañía tecnológica creadora de BotVex API y BotVex AI, enfocada en APIs de catálogo visual, optimización WebP en el borde y automatización conversacional.',
    sections: [
      {
        heading: 'Nuestra misión tecnológica',
        paragraphs: [
          'Search Link Core desarrolla herramientas accesibles y seguras para que tiendas, desarrolladores y agencias conecten catálogos reales a bots de WhatsApp, Instagram, Telegram, Messenger, Discord, n8n y Make sin infraestructuras complejas.',
          'Toda la plataforma opera bajo estándares estrictos de seguridad, moderación comercial automatizada y transparencia en precios y cuotas.',
        ],
      },
    ],
    relatedPaths: ['/', '/contactanos', '/manual-de-implementacion', '/politicas-de-privacidad'],
  },
  '/contactanos': {
    canonicalPath: '/contactanos',
    eyebrow: 'Soporte técnico y atención al cliente',
    h1: 'Contáctanos y centro de soporte — BotVex API',
    lead: '¿Necesitas ayuda técnica con tu API de catálogo, Cloud API, facturación en Creem o integraciones con n8n, Make y WhatsApp? Escríbenos a support@botvexapi.com.',
    sections: [
      {
        heading: 'Canales oficiales de atención',
        bullets: [
          'Soporte general, técnico y de facturación: support@botvexapi.com',
          'Reportes de abuso, contenido prohibido o derechos de autor (DMCA): report@botvexapi.com',
          'Idiomas de atención: Español, Inglés y Portugués.',
        ],
      },
    ],
    relatedPaths: ['/manual-de-implementacion', '/documentacion-pagos-y-clientes', '/search-link-core', '/politicas-de-contenido'],
  },
  '/terminos-y-condiciones': {
    canonicalPath: '/terminos-y-condiciones',
    eyebrow: 'Documentación legal · Condiciones de servicio',
    h1: 'Términos y condiciones de uso — BotVex API y Search Link Core',
    lead: 'Acuerdo oficial que regula el acceso a la plataforma web, las APIs REST JSON, Cloud API de imágenes WebP, planes de suscripción y límites de uso aceptable.',
    sections: [
      {
        heading: 'Alcance de los términos',
        paragraphs: [
          'Al crear una cuenta o consumir endpoints de BotVex API, aceptas cumplir las cuotas del plan contratado, respetar las políticas de contenido comercial, proteger tus claves privadas x-api-key y sl_cloud_, y hacer un uso lícito de las imágenes y catálogos procesados.',
        ],
      },
    ],
    relatedPaths: ['/politicas-de-privacidad', '/politicas-de-contenido', '/politicas-de-reembolso', '/propiedad-intelectual-y-responsabilidad'],
  },
  '/politicas-de-privacidad': {
    canonicalPath: '/politicas-de-privacidad',
    eyebrow: 'Documentación legal · Protección de datos',
    h1: 'Políticas de privacidad y protección de datos — BotVex API',
    lead: 'Explicación transparente sobre cómo BotVex API y Search Link Core recopilan, protegen y procesan datos de cuenta, claves API, registros de uso e imágenes almacenadas en Cloudflare R2.',
    sections: [
      {
        heading: 'Principios de privacidad y seguridad',
        bullets: [
          'Autenticación gestionada mediante Google y Supabase con aislamiento por usuario.',
          'Almacenamiento cifrado de claves API y control de acceso por políticas de seguridad a nivel de fila (RLS).',
          'Eliminación directa de imágenes y recursos bajo control del titular de la cuenta.',
          'Para consultas sobre derechos de privacidad, escribe a support@botvexapi.com.',
        ],
      },
    ],
    relatedPaths: ['/politicas-de-cookies', '/terminos-y-condiciones', '/contactanos'],
  },
  '/politicas-de-reembolso': {
    canonicalPath: '/politicas-de-reembolso',
    eyebrow: 'Documentación legal · Cancelaciones y reembolsos',
    h1: 'Políticas de reembolso y cancelación — BotVex API',
    lead: 'Condiciones internacionales de desistimiento (14 días cuando aplica), cancelación de suscripciones mensuales y solicitudes de reembolso para planes pagos de BotVex API procesados vía Creem.',
    sections: [
      {
        heading: 'Resumen de cancelaciones y devoluciones',
        bullets: [
          'Puedes cancelar tu renovación mensual antes del siguiente ciclo para evitar futuros cargos.',
          'Se respetan los derechos legales de consumidor de 14 días según la normativa aplicable.',
          'Los reembolsos aprobados a través de Creem se reflejan normalmente en 3 a 5 días hábiles.',
          'Solicita asistencia de facturación escribiendo a support@botvexapi.com con el correo de tu cuenta.',
        ],
      },
    ],
    relatedPaths: ['/documentacion-pagos-y-clientes', '/documentacion-suscripciones', '/terminos-y-condiciones', '/contactanos'],
  },
  '/politicas-de-contenido': {
    canonicalPath: '/politicas-de-contenido',
    eyebrow: 'Documentación legal · Seguridad comercial',
    h1: 'Políticas de contenido y moderación comercial — BotVex API',
    lead: 'Estándares de contenido permitido, categorías estrictamente prohibidas y procesos de verificación automatizada para proteger los catálogos, imágenes y CDN de BotVex API.',
    sections: [
      {
        heading: 'Contenido estrictamente prohibido',
        paragraphs: [
          'No se permite subir, extraer ni comprimir mediante BotVex API o Cloud API material pornográfico, sexualmente explícito, violencia extrema o gore, explotación, fraude, productos ilegales o contenido que infrinja derechos de terceros.',
          'Nuestro equipo recibe reportes de abuso o contenido no permitido en report@botvexapi.com y puede suspender servicios o cuentas que infrinjan estas reglas.',
        ],
      },
    ],
    relatedPaths: ['/terminos-y-condiciones', '/propiedad-intelectual-y-responsabilidad', '/contactanos'],
  },
  '/politicas-de-cookies': {
    canonicalPath: '/politicas-de-cookies',
    eyebrow: 'Documentación legal · Cookies técnicas',
    h1: 'Políticas de cookies y tokens de seguridad — BotVex API',
    lead: 'Información detallada sobre el uso de cookies técnicas esenciales, verificación anti-bot de Cloudflare Turnstile, mantenimiento de sesión y protección de cuotas firmadas.',
    sections: [
      {
        heading: 'Tipos de cookies y tokens utilizados',
        bullets: [
          'Cookies y almacenamiento estrictamente necesarios para iniciar sesión y mantener tu sesión segura.',
          'Tokens de seguridad anti-abuso de Cloudflare Turnstile en formularios y flujos protegidos.',
          'Tokens firmados de verificación de cuotas y preferencias locales de idioma (español, inglés o portugués).',
        ],
      },
    ],
    relatedPaths: ['/politicas-de-privacidad', '/terminos-y-condiciones', '/contactanos'],
  },
  '/propiedad-intelectual-y-responsabilidad': {
    canonicalPath: '/propiedad-intelectual-y-responsabilidad',
    eyebrow: 'Documentación legal · Propiedad intelectual',
    h1: 'Propiedad intelectual, derechos de autor y limitación de responsabilidad — BotVex API',
    lead: 'Normas sobre derechos de uso de catálogos e imágenes, confirmación de autorización del usuario, procedimiento DMCA y límites de responsabilidad de Search Link Core.',
    sections: [
      {
        heading: 'Derechos sobre catálogos y reportes DMCA',
        paragraphs: [
          'Cada usuario confirma contar con autorización o licencia válida sobre las tiendas, URLs e imágenes que procesa en BotVex API o Cloud API. Las marcas, diseños y código de BotVex API pertenecen a Search Link Core.',
          'Si eres titular de derechos y deseas solicitar la retirada de una imagen o catálogo (DMCA), envía la evidencia correspondiente a report@botvexapi.com.',
        ],
      },
    ],
    relatedPaths: ['/politicas-de-contenido', '/terminos-y-condiciones', '/responsabilidad-modo-agencia', '/contactanos'],
  },
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getPrerenderContent(canonicalPath: string): RoutePrerenderContent | null {
  return ROUTE_CONTENT_MAP[canonicalPath] ?? null;
}

export function getAllPrerenderCanonicalPaths(): string[] {
  return Object.keys(ROUTE_CONTENT_MAP);
}

export function buildPrerenderedBodyHtml(
  canonicalPath: string,
  origin: string = CANONICAL_SITE_ORIGIN,
): string {
  const content = ROUTE_CONTENT_MAP[canonicalPath];
  if (!content) {
    return '';
  }

  const cleanOrigin = origin.replace(/\/+$/, '');
  const sectionsHtml = content.sections
    .map((section) => {
      const paragraphsHtml = (section.paragraphs ?? [])
        .map(
          (p) =>
            `<p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:#334155;">${escapeHtml(p)}</p>`,
        )
        .join('');

      const bulletsHtml =
        section.bullets && section.bullets.length > 0
          ? `<ul style="margin:8px 0 14px;padding-left:20px;color:#334155;font-size:14.5px;line-height:1.65;">${section.bullets
              .map((item) => `<li style="margin:0 0 6px;">${escapeHtml(item)}</li>`)
              .join('')}</ul>`
          : '';

      const tableHtml = section.table
        ? `<div style="overflow-x:auto;margin:12px 0 16px;"><table style="width:100%;border-collapse:collapse;font-size:13px;color:#0f172a;text-align:left;"><thead><tr>${section.table.headers
            .map(
              (h) =>
                `<th style="padding:10px 12px;border-bottom:1px solid #cbd5e1;font-weight:600;white-space:nowrap;">${escapeHtml(h)}</th>`,
            )
            .join('')}</tr></thead><tbody>${section.table.rows
            .map(
              (row) =>
                `<tr>${row
                  .map(
                    (cell) =>
                      `<td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;white-space:nowrap;">${escapeHtml(cell)}</td>`,
                  )
                  .join('')}</tr>`,
            )
            .join('')}</tbody></table></div>`
        : '';

      return `<section style="margin:28px 0 0;"><h2 style="margin:0 0 10px;font-size:20px;font-weight:600;letter-spacing:-0.015em;color:#0f172a;">${escapeHtml(section.heading)}</h2>${paragraphsHtml}${bulletsHtml}${tableHtml}</section>`;
    })
    .join('');

  const relatedLinksHtml = content.relatedPaths
    .filter((p) => p !== canonicalPath && NAV_LABEL_BY_PATH.has(p))
    .map(
      (p) =>
        `<li style="margin:0 0 6px;"><a href="${escapeHtml(cleanOrigin + p)}" style="color:#2563eb;text-decoration:none;font-size:14px;">${escapeHtml(NAV_LABEL_BY_PATH.get(p) || p)}</a></li>`,
    )
    .join('');

  const allNavLinksHtml = ALL_CANONICAL_NAV_LINKS.map(
    (link) =>
      `<a href="${escapeHtml(cleanOrigin + link.path)}" style="color:#475569;text-decoration:none;font-size:13px;margin-right:14px;display:inline-block;padding:3px 0;">${escapeHtml(link.label)}</a>`,
  ).join('');

  return `<main data-seo-prerender="true" style="max-width:860px;margin:0 auto;padding:44px 24px 64px;background:#ffffff;color:#0f172a;font-family:'Plus Jakarta Sans',ui-sans-serif,system-ui,-apple-system,sans-serif;">
  <header style="margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid #e2e8f0;">
    <a href="${escapeHtml(cleanOrigin)}/" style="display:inline-flex;align-items:center;gap:8px;color:#0f172a;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:14px;">BotVex API</a>
    <p style="margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#2563eb;">${escapeHtml(content.eyebrow)}</p>
    <h1 style="margin:0 0 12px;font-size:28px;line-height:1.22;font-weight:600;letter-spacing:-0.025em;color:#0f172a;">${escapeHtml(content.h1)}</h1>
    <p style="margin:0;font-size:16px;line-height:1.6;color:#475569;">${escapeHtml(content.lead)}</p>
  </header>
  ${sectionsHtml}
  ${
    relatedLinksHtml
      ? `<nav aria-label="Documentación relacionada" style="margin-top:32px;padding-top:20px;border-top:1px solid #e2e8f0;"><h2 style="margin:0 0 10px;font-size:16px;font-weight:600;color:#0f172a;">Documentación y páginas relacionadas</h2><ul style="margin:0;padding-left:18px;">${relatedLinksHtml}</ul></nav>`
      : ''
  }
  <footer style="margin-top:32px;padding-top:20px;border-top:1px solid #e2e8f0;">
    <p style="margin:0 0 10px;font-size:12px;font-weight:600;color:#64748b;">Índice completo de BotVex API · Search Link Core</p>
    <nav aria-label="Mapa del sitio">${allNavLinksHtml}</nav>
  </footer>
</main>`;
}
