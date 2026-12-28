import type { SupportedLocale } from '../lib/i18n';

export interface PrivacyPolicyInventoryRow {
  category: string;
  collectedData: string;
  processor: string;
  retention: string;
}

export interface PrivacyPolicySection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  table?: {
    headers: [string, string, string, string];
    rows: PrivacyPolicyInventoryRow[];
  };
}

export interface PrivacyPolicyDocument {
  documentTitle: string;
  documentCategory: string;
  effectiveLabel: string;
  effectiveDate: string;
  versionLabel: string;
  version: string;
  appliesToLabel: string;
  appliesTo: string;
  backLabel: string;
  tocHeading: string;
  mobileTocToggleLabel: string;
  leadSummary: string;
  sections: PrivacyPolicySection[];
  footerNote: string;
}

export const PRIVACY_POLICY_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Políticas de privacidad y uso',
    documentCategory: 'Documentación legal y de ingeniería de privacidad',
    effectiveLabel: 'Última actualización',
    effectiveDate: '27 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.4',
    appliesToLabel: 'Ámbito',
    appliesTo: 'BotVex API, Documentación Cloud API y BotVex Asistente',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Este documento describe de forma técnica y jurídica cómo BotVex API (plataforma operada por Search Link Core) recopila, procesa, almacena, protege y elimina la información personal, operativa y multimedia de los usuarios que acceden a nuestra aplicación web, a las herramientas de extracción y catalogación, a los endpoints de Cloud API (compresión, nube, voz, texto y visión) y a BotVex Asistente.',
    sections: [
      {
        id: 'identidad-y-alcance',
        number: '01',
        title: 'Identidad del responsable y alcance operativo',
        paragraphs: [
          'Search Link Core opera la plataforma de infraestructura BotVex API para la ingesta, compresión y alojamiento multimedia, clasificación semántica, transcripción de audio, generación de texto, comprensión visual y consulta conversacional. Las presentes Políticas de privacidad y uso rigen el tratamiento de datos personales y activos digitales dentro de la interfaz web pública, los paneles autenticados de Organización, Mi tienda y Cloud API, la cola en segundo plano y todos nuestros endpoints REST.',
          'El uso de la plataforma implica la lectura y aceptación de estas disposiciones. Cuando un usuario actúa en nombre de una empresa, comercio u organización, declara contar con la representación necesaria para incorporar URLs, fotografías, notas de voz, textos e instrucciones dentro de BotVex API y Cloud API.',
        ],
      },
      {
        id: 'datos-que-recopilamos',
        number: '02',
        title: 'Información que solicitamos y datos que recopilamos',
        paragraphs: [
          'BotVex API aplica el principio de minimización de datos: únicamente solicita o deriva la información estrictamente indispensable para autenticar sesiones, aislar entornos por organización, procesar activos visuales, de audio o de texto, emitir credenciales criptográficas y prevenir el abuso automatizado de la infraestructura.',
          'Dependiendo de si interactúas como visitante no autenticado o como titular de una cuenta registrada, recopilamos las siguientes categorías de datos:',
        ],
        bullets: [
          'Datos de identidad, autenticación y facturación (Google OAuth vía Supabase Auth y Creem): identificador único de usuario (UUID), dirección de correo electrónico verificada, nombre completo visible en tu perfil de Google, URL de fotografía de avatar, marcas temporales de sesión y estado de suscripción junto con identificadores técnicos no sensibles de facturación emitidos por Creem (customerId, subscriptionId, transactionId, plan activo y fechas de ciclo). BotVex API nunca solicita ni almacena números completos de tarjeta, CVV, contraseñas bancarias, documentos nacionales de identidad ni contraseñas directas de Google; los métodos de pago son procesados directamente por Creem (nuestro Merchant of Record autorizado).',
          'Datos de Organización y Mi tienda: nombre comercial de la organización, logotipo institucional (almacenado en formato optimizado dentro de nuestro almacenamiento de objetos cuando decides subirlo), nombres asignados a tus servicios o catálogos, identificadores públicos únicos (slugs), estado de activación del servicio y metadatos estructurados del catálogo (nombre de producto, categoría, descripción, atributos detectados y enlaces de referencia).',
          'Credenciales de acceso a BotVex API y Cloud API: al generar o rotar una clave de catálogo (slk_) o tu clave maestra de Cloud API (sl_cloud_), el secreto completo se muestra una única vez al titular en la sesión del navegador. En la base de datos persistimos únicamente un hash criptográfico unidireccional SHA-256 junto con un prefijo abreviado de identificación visual; nunca conservamos claves secretas en texto plano.',
          'Instrucciones guardadas y entradas procesadas por Cloud API: URLs pegadas, imágenes subidas o enviadas para compresión/visión, notas de voz enviadas para transcripción, prompts de chat/texto, contadores mensuales de uso (compresiones, MB en R2, segundos de audio, tokens de texto e imágenes de visión) e Instrucciones persistentes de texto y visión guardadas voluntariamente en Cloud API → Instrucciones (hasta 1,000 caracteres cada una).',
          'Datos técnicos de red, cuota y localización lingüística: dirección IP de origen (tratada de forma transitoria para limitación de frecuencia, prevención de fraude y selección inicial de idioma por país), encabezados técnicos HTTP estándar (User-Agent, idioma del navegador) y cookies firmadas de estado de cuota.',
          'Registros de correos electrónicos transaccionales (Resend): marca temporal de envío único del correo de bienvenida (welcome_email_sent_at en metadatos de Supabase Auth) y uso de la dirección de correo electrónico verificada de tu cuenta exclusivamente para comunicaciones operativas, de seguridad y de moderación (bienvenida, entrada en revisión, reactivación y suspensión o bloqueo definitivo). No enviamos boletines publicitarios ni correo no solicitado.',
        ],
      },
      {
        id: 'inventario-de-datos',
        number: '03',
        title: 'Inventario técnico de almacenamiento y retención',
        paragraphs: [
          'La siguiente tabla resume cada categoría de información tratada por BotVex API, la infraestructura donde reside y los plazos operativos de conservación:',
        ],
        table: {
          headers: ['Categoría de dato', 'Elementos específicos', 'Infraestructura / Encargado', 'Retención operativa'],
          rows: [
            {
              category: 'Cuenta de usuario',
              collectedData: 'UUID, correo electrónico, nombre, avatar OAuth',
              processor: 'Supabase Auth (PostgreSQL)',
              retention: 'Mientras la cuenta permanezca activa o hasta solicitud de baja',
            },
            {
              category: 'Organización y servicios',
              collectedData: 'Nombre, logotipo, slug, hash SHA-256 de API Key y catálogo',
              processor: 'Supabase PostgreSQL y Cloudflare R2 (logotipo)',
              retention: 'Hasta eliminación del servicio o supresión de la cuenta',
            },
            {
              category: 'Imágenes del catálogo',
              collectedData: 'Archivos WebP optimizados y URLs públicas asociadas',
              processor: 'Cloudflare R2',
              retention: 'Mientras el catálogo exista o borrado inmediato en reversión / cancelación',
            },
            {
              category: 'Trabajos en segundo plano',
              collectedData: 'Estado de cola, contadores de progreso e incidencias de moderación',
              processor: 'Base de datos PostgreSQL (Supabase) y RAM efímera en Render',
              retention: 'Purga automática de registros finalizados tras 12 horas',
            },
            {
              category: 'Control antiabuso y chat',
              collectedData: 'Cookie firmada sl_guest_ext y cuota diaria de consultas',
              processor: 'Servidor Node.js (Render) vía cookie HTTP-only HMAC',
              retention: 'Ventanas cortas (24 horas para chat; estado de cuota invitado)',
            },
            {
              category: 'Facturación y suscripciones',
              collectedData: 'Identificadores de facturación (customerId, subscriptionId, transactionId), plan vigente y fechas de ciclo',
              processor: 'Creem (Merchant of Record autorizado) y Supabase Auth (metadatos)',
              retention: 'Mientras exista la cuenta; las suscripciones activas se cancelan de inmediato al eliminar la cuenta',
            },
            {
              category: 'Comunicaciones transaccionales por correo',
              collectedData: 'Correo verificado y registro welcome_email_sent_at (sin cuerpo publicitario)',
              processor: 'Resend Inc. (no-reply@botvexapi.com / appeals@botvexapi.com) y Supabase Auth',
              retention: 'Envío puntual por evento operativo; marca temporal conservada mientras exista la cuenta',
            },
            {
              category: 'Cloud API (clave, instrucciones y archivos)',
              collectedData: 'Hash SHA-256 sl_cloud_, instrucciones de texto/visión, cuotas de uso e imágenes R2 / tickets temporales > 4 MB',
              processor: 'Supabase PostgreSQL y Cloudflare R2',
              retention: 'Clave e instrucciones hasta rotación/borrado; imágenes R2 hasta su eliminación; tickets > 4 MB de audio y visión purgados de inmediato al terminar',
            },
            {
              category: 'Caché de rendimiento',
              collectedData: 'Validación JWT, conteo de cuota y manifest Core',
              processor: 'Memoria RAM volátil en Render',
              retention: 'TTL estricto de 45 a 120 segundos sin escritura en disco',
            },
          ],
        },
      },
      {
        id: 'ciclo-de-procesamiento',
        number: '04',
        title: 'Ciclo de vida del procesamiento, compresión e IA',
        paragraphs: [
          'Cuando un usuario pega una URL externa o pasa una imageUrl en Cloud API Visión, nuestro backend valida primero que el dominio no corresponda a redes internas privadas (prevención de SSRF y resolución DNS restringida) ni a dominios incluidos en nuestras listas de bloqueo por contenido ilícito o pornográfico.',
          'Al confirmar el procesamiento de catálogos o llamar a Cloud API (compresión, nube, voz, texto y visión), las imágenes de catálogo y modo nube R2 se guardan en WebP dentro de Cloudflare R2 hasta que decidas borrarlas. En cambio, las compresiones en modo binary no consumen almacenamiento, los tickets temporales de archivos mayores a 4 MB en Audio y Visión se eliminan de R2 automáticamente apenas concluye la transcripción o análisis, y las conversaciones de Texto no se entrenan como modelos públicos.',
          'La inferencia multimodal, transcripción de audio y generación de texto se ejecutan de forma segura a través de Google Gemini API, Groq y OpenRouter con aislamiento por cuenta y sin compartir datos entre organizaciones ni usarlos para entrenar modelos fundacionales públicos.',
        ],
      },
      {
        id: 'moderacion-y-borrado-automatico',
        number: '05',
        title: 'Moderación automatizada de seguridad y reversión inmediata',
        paragraphs: [
          'BotVex API implementa controles preventivos en tiempo real sobre dominios e imágenes para impedir el alojamiento de pornografía explícita, desnudez sexualizada, actos sexuales, violencia letal, mutilaciones, restos humanos o contenido sangriento. Las imágenes comerciales lícitas (como prendas de lencería o herramientas de cocina exhibidas en contexto comercial no violento ni explícito) son diferenciadas contextualmente por nuestro motor de evaluación.',
          'Si durante un lote en segundo plano nuestro sistema detecta una primera infracción moderada, la imagen infractora es rechazada y eliminada inmediatamente de Cloudflare R2. Si el sistema detecta una segunda infracción dentro del mismo lote o una primera infracción de gravedad extrema, ejecuta un protocolo automático de reversión integral: detiene de inmediato la cola, elimina de R2 la totalidad de las imágenes vinculadas al lote, revierte cualquier registro provisional creado en Supabase y comunica el motivo del bloqueo en el indicador de ciclo de vida.',
          'Asimismo, cualquier intento de introducir en el campo de búsqueda o en las APIs un dominio catalogado como portal pornográfico, de cámaras para adultos o de violencia extrema es bloqueado de manera inmediata antes de ejecutar peticiones de red hacia dicho origen.',
        ],
      },
      {
        id: 'cookies-y-almacenamiento-local',
        number: '06',
        title: 'Cookies, sesiones y almacenamiento local del navegador',
        paragraphs: [
          'BotVex API no utiliza cookies publicitarias de terceros, redes de seguimiento conductual entre sitios ni perfiles de segmentación comercial. Empleamos únicamente mecanismos técnicos esenciales para el funcionamiento y la seguridad del servicio:',
        ],
        bullets: [
          'Sesión de autenticación (Supabase Auth): almacena en el navegador los tokens de sesión necesarios para mantener tu acceso autenticado de forma segura y renovar credenciales OAuth.',
          'Preferencia manual de idioma (localStorage sl_locale): recuerda si seleccionaste explícitamente Español, English o Português para que toda la interfaz conserve tu elección.',
          'Instrucciones personalizadas (localStorage): se almacenan únicamente de forma local en tu navegador (hasta 10 entradas, mínimo 150 caracteres cada una) y se envían temporalmente junto con tus lotes o ediciones de imagen para ayudar a nombrar combinaciones regionales lícitas, sin almacenarse en nuestra base de datos general y siempre subordinadas al 100% a nuestras políticas de contenido.',
          'Continuidad operativa (localStorage): conserva temporalmente el identificador de trabajos en curso y los metadatos locales de Organización para evitar pérdidas visuales ante recargas de página.',
          'Cookies HTTP-only firmadas con HMAC-SHA256: protegen las cuotas gratuitas de extracción para visitantes no autenticados y los límites diarios del simulador conversacional frente a manipulaciones del lado del cliente.',
        ],
      },
      {
        id: 'subencargados-y-transferencias',
        number: '07',
        title: 'Proveedores de infraestructura y transferencias internacionales',
        paragraphs: [
          'Para ofrecer disponibilidad global y baja latencia, BotVex API delega componentes específicos de cómputo, almacenamiento e inferencia en proveedores tecnológicos especializados que operan bajo acuerdos contractuales de protección de datos y estándares de seguridad verificados:',
        ],
        bullets: [
          'Supabase Inc.: autenticación OAuth con Google, base de datos PostgreSQL relacional y políticas de aislamiento por filas (Row-Level Security).',
          'Cloudflare Inc.: alojamiento de la interfaz estática (Cloudflare Pages) y almacenamiento distribuido de objetos multimedia optimizados (Cloudflare R2).',
          'Render Services Inc.: ejecución del servidor API Node.js, trabajador de colas en segundo plano y cachés volátiles en memoria RAM.',
          'Google LLC (Google Gemini API): inspección multimodal de seguridad, extracción semántica, visión y soporte de inferencia en Cloud API.',
          'Groq Inc. y OpenRouter Inc.: inferencia de baja latencia con respaldo automático (failover) para BotVex Asistente y los endpoints de voz, texto y visión de Cloud API.',
          'Creem (Merchant of Record autorizado): encargado del cobro seguro en línea, cálculo de impuestos locales, facturación fiscal, gestión de suscripciones (renovación automática u opción de un solo mes) y procesamiento de reembolsos.',
          'Resend Inc.: infraestructura de envío de correos electrónicos transaccionales esenciales de cuenta, bienvenida, revisión, apelación, reactivación y suspensión o bloqueo definitivo.',
        ],
      },
      {
        id: 'seguridad-de-la-informacion',
        number: '08',
        title: 'Medidas técnicas y organizativas de seguridad',
        paragraphs: [
          'Aplicamos salvaguardas de defensa en profundidad tanto en la capa de transporte como en la lógica de aplicación y persistencia. Todo el tráfico entre navegadores, clientes API y servidores transita exclusivamente bajo cifrado TLS. Las solicitudes autenticadas requieren verificación de firma JWT emitida por Supabase antes de ejecutar operaciones de subida, consulta de cola o modificación de catálogo.',
          'En la base de datos PostgreSQL aplicamos políticas de seguridad a nivel de fila (RLS) que restringen la lectura y escritura de organizaciones y servicios al propietario autenticado correspondiente. Las claves API de BotVex API se derivan con entropía criptográfica y se verifican mediante comparación de hash SHA-256; además, el usuario puede desactivar un servicio o rotar su clave en cualquier instante desde su panel de Organización, invalidando de forma inmediata la credencial anterior.',
          'Para mitigar ataques de falsificación de solicitudes del lado del servidor (SSRF), toda URL externa aportada por un usuario atraviesa validación de protocolo HTTP/HTTPS, verificación previa de direcciones IP privadas, reservadas o de metadatos en la nube y revalidación en cada salto de redirección HTTP.',
        ],
      },
      {
        id: 'uso-aceptable-y-menores',
        number: '09',
        title: 'Condiciones esenciales de uso aceptable y elegibilidad',
        paragraphs: [
          'El acceso y registro en BotVex API están dirigidos exclusivamente a personas mayores de 18 años o con plena capacidad legal para operar servicios digitales y comerciales en su jurisdicción. No recopilamos deliberadamente información personal de menores de edad; si detectamos una cuenta perteneciente a un menor sin autorización legal aplicable, procederemos a su bloqueo y supresión.',
          'Queda estrictamente prohibido utilizar BotVex API para extraer, almacenar, indexar o distribuir material ilícito, contenido sexual explícito, violencia gráfica extrema, software malicioso, material sujeto a derechos de autor sin autorización del titular, suplantación de identidad o falsificación de rostros, ni emplear automatizaciones orientadas a eludir límites de cuota, realizar ingeniería inversa no autorizada o saturar deliberadamente nuestros servidores.',
          'Search Link Core y BotVex API conservan el derecho pleno e irrevocable de colocar bajo revisión, suspender y eliminar definitivamente cualquier cuenta junto con sus servicios y archivos almacenados cuando vulnere nuestras políticas o tras verificarse una denuncia recibida en report@botvexapi.com. Comprobada una falsificación o infracción grave, no procederán apelaciones ni reactivación de la cuenta.',
        ],
      },
      {
        id: 'derechos-del-usuario-y-control',
        number: '10',
        title: 'Derechos de privacidad y control directo en la cuenta',
        paragraphs: [
          'De conformidad con la normativa aplicable en materia de protección de datos —incluyendo el Reglamento General de Protección de Datos (RGPD/GDPR), la Lei Geral de Proteção de Dados (LGPD), la California Consumer Privacy Act (CCPA/CPRA) y las leyes latinoamericanas de hábeas data—, tienes derecho a conocer qué datos conservamos sobre ti, solicitar la rectificación de información inexacta, oponerte a determinados tratamientos, exportar tus catálogos y solicitar la supresión definitiva de tu cuenta y activos almacenados.',
          'Estos controles se ejercen directamente dentro de tu sesión autenticada en BotVex API: desde los paneles de Cuenta, Organización, Mi tienda y Ajustes avanzados puedes editar el nombre y logotipo de tu organización, renombrar, pausar o rotar tus claves API de BotVex API, gestionar tu suscripción o facturación, eliminar tus imágenes de Cloudflare R2 o solicitar el borrado definitivo de tu cuenta. Al borrar definitivamente una cuenta gratuita, eliminamos de inmediato tu perfil, servicios, claves API e imágenes de R2, conservando únicamente un identificador irreversible por hash SHA-256 con el saldo de cuota gratuita ya consumida como medida antifraude; si la cuenta eliminada contaba con una suscripción de pago activa (Plus, Plus+, Pro o Pro+), nuestro servidor cancela de forma inmediata cualquier suscripción activa vinculada para evitar cobros futuros sorpresivos, se pierde el periodo pagado restante, se reinicia el saldo antifraude anterior y un eventual regreso posterior iniciará en el Plan Gratuito.',
          'Al registrarte o mantener una cuenta activa en BotVex API, aceptas recibir correos electrónicos transaccionales esenciales vinculados a la operación, seguridad y moderación de tu cuenta (correo único de bienvenida, avisos de entrada en revisión, notificaciones de reactivación y avisos formales de suspensión o bloqueo definitivo).',
          'Search Link Core y BotVex API podrán actualizar estas Políticas de privacidad y uso cuando incorporemos nuevas funcionalidades técnicas, cambiemos proveedores de infraestructura o se produzcan modificaciones normativas. Toda actualización sustancial se reflejará en la fecha y número de versión publicados al pie de este documento.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Políticas de privacidad y uso. Puedes consultar de forma complementaria nuestros Términos y condiciones, Políticas de contenido, Políticas de cookies, Propiedad intelectual, límites y responsabilidad, Modo Agencia y Responsabilidad y propiedad en Modo Agencia.',
  },

  en: {
    documentTitle: 'Privacy and Usage Policies',
    documentCategory: 'Legal and Privacy Engineering Documentation',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 27, 2026',
    versionLabel: 'Version',
    version: '1.4',
    appliesToLabel: 'Scope',
    appliesTo: 'BotVex API, Cloud API Documentation, and BotVex AI',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This document sets out the legal and engineering framework governing how BotVex API (operated by Search Link Core) collects, processes, stores, secures, and deletes personal, operational, and media data when you use our web application, catalog extraction tools, Cloud API endpoints (compression, R2 hosting, voice, text, and vision), and BotVex AI.',
    sections: [
      {
        id: 'identity-and-scope',
        number: '01',
        title: 'Data controller identity and operational scope',
        paragraphs: [
          'Search Link Core operates the BotVex API technical infrastructure platform for media ingestion, image compression and hosting, semantic catalog indexing, voice transcription, text generation, visual understanding, and conversational search. These Privacy and Usage Policies govern all personal data and digital assets processed through our public web interface, authenticated Organization, My Store, and Cloud API panels, background workers, and REST endpoints.',
          'Accessing or using the platform constitutes acknowledgment of these policies. Where a user operates on behalf of a merchant, company, or organization, that user warrants that they hold the authority to submit website URLs, product images, voice recordings, text prompts, and bot instructions under the workflows described herein.',
        ],
      },
      {
        id: 'data-collected',
        number: '02',
        title: 'Information we request and data we collect',
        paragraphs: [
          'BotVex API adheres to strict data minimization: we collect and derive only the information strictly required to authenticate accounts, isolate tenant workspaces, process visual, audio, or text payloads, issue cryptographic credentials, and protect platform availability against automated abuse.',
          'Depending on whether you browse as an unauthenticated visitor or operate a registered account, we process the following data categories:',
        ],
        bullets: [
          'Identity, authentication, and billing metadata (Google OAuth via Supabase Auth and Creem): unique user identifier (UUID), verified email address, full display name returned by your Google profile, avatar image URL, session timestamps, and non-sensitive subscription status/identifiers issued by Creem (customerId, subscriptionId, transactionId, active plan tier, and billing cycle dates). BotVex API never collects or stores payment card numbers, CVVs, banking passwords, government IDs, or raw Google passwords; payment methods are handled directly by Creem as our authorized Merchant of Record.',
          'Organization and My Store workspace data: organization display name, optional custom logo (stored as an optimized asset in object storage when uploaded), service names, public URL slugs, active/inactive service flags, and structured catalog metadata (product titles, categories, descriptions, extracted attributes, and reference URLs).',
          'BotVex API and Cloud API credentials: when you issue or rotate a catalog API key (slk_) or your master Cloud API key (sl_cloud_), the plaintext secret is displayed once in your browser session. Our database stores only a one-way SHA-256 cryptographic digest together with a short identification prefix; raw secret keys cannot be recovered after issuance.',
          'Cloud API saved instructions and media inputs: pasted webpage URLs, images uploaded for compression or vision inspection, voice notes submitted for transcription, text prompts, monthly quota telemetry (compressions, R2 bytes, audio seconds, text tokens, vision images), and optional Text & Vision Instructions stored in Cloud API → Instructions (up to 1,000 characters each).',
          'Network, quota, and locale telemetry: origin IP address (processed transiently for rate limiting, abuse mitigation, and initial country-level interface language selection), standard HTTP request headers (User-Agent, Accept-Language), and HMAC-signed quota cookies.',
          'Transactional email delivery records (Resend): a one-time welcome email delivery timestamp (welcome_email_sent_at in Supabase Auth metadata) and use of your verified account email solely for essential operational, security, and moderation notices (welcome email, account review, restoration, and permanent suspension/blocking). We do not send promotional newsletters or unsolicited marketing.',
        ],
      },
      {
        id: 'data-inventory',
        number: '03',
        title: 'Technical storage and retention inventory',
        paragraphs: [
          'The table below documents each data category handled by BotVex API, the underlying processor or storage layer, and our operational retention periods:',
        ],
        table: {
          headers: ['Data category', 'Specific fields', 'Infrastructure / Processor', 'Operational retention'],
          rows: [
            {
              category: 'User account',
              collectedData: 'UUID, email address, display name, OAuth avatar',
              processor: 'Supabase Auth (PostgreSQL)',
              retention: 'While account remains active or until deletion request',
            },
            {
              category: 'Organization & services',
              collectedData: 'Org name, logo, slug, SHA-256 API key hash, catalog index',
              processor: 'Supabase PostgreSQL + Cloudflare R2 (logo)',
              retention: 'Until service deletion or account erasure',
            },
            {
              category: 'Catalog media assets',
              collectedData: 'Optimized WebP images and associated public URLs',
              processor: 'Cloudflare R2',
              retention: 'While catalog exists or immediate purge on rollback / cancellation',
            },
            {
              category: 'Background queue jobs',
              collectedData: 'Queue state, progress counters, safety moderation status',
              processor: 'PostgreSQL database (Supabase) and ephemeral Render RAM',
              retention: 'Finished job logs auto-purged after 12 hours',
            },
            {
              category: 'Anti-abuse & chat limits',
              collectedData: 'Signed sl_guest_ext cookie and daily chat counter',
              processor: 'Node.js server (Render) via HMAC HTTP-only cookie',
              retention: 'Short rolling windows (24h chat window; guest quota state)',
            },
            {
              category: 'Billing & subscriptions',
              collectedData: 'Billing IDs (customerId, subscriptionId, transactionId), active plan tier, and cycle dates',
              processor: 'Creem (Authorized Merchant of Record) and Supabase Auth metadata',
              retention: 'While account remains active; active subscriptions are canceled immediately on account deletion',
            },
            {
              category: 'Transactional email notices',
              collectedData: 'Verified email address and welcome_email_sent_at timestamp (no ad copy)',
              processor: 'Resend Inc. (no-reply@botvexapi.com / appeals@botvexapi.com) & Supabase Auth',
              retention: 'Dispatched per operational event; timestamp retained while account exists',
            },
            {
              category: 'Cloud API (keys, instructions & media)',
              collectedData: 'sl_cloud_ SHA-256 hash, Text/Vision instructions, usage counters, R2 files & >4 MB temp tickets',
              processor: 'Supabase PostgreSQL & Cloudflare R2',
              retention: 'Keys & instructions until rotated/cleared; R2 images until deleted; Audio & Vision >4 MB tickets purged immediately upon completion',
            },
            {
              category: 'Performance caches',
              collectedData: 'JWT verification, image quota count, Core manifest',
              processor: 'Volatile RAM cache on Render',
              retention: 'Strict 45s to 120s TTL with zero disk persistence',
            },
          ],
        },
      },
      {
        id: 'processing-lifecycle',
        number: '04',
        title: 'Processing lifecycle, optimization, and AI workflows',
        paragraphs: [
          'When you submit a webpage URL or pass an imageUrl in Cloud API Vision, our server first validates that the target hostname does not resolve to private internal networks (mitigating SSRF and DNS rebinding attacks) and does not appear on our prohibited adult or extreme-shock domain blocklists.',
          'When running catalog mapping or Cloud API requests (compression, R2 cloud hosting, voice transcription, text generation, and vision analysis), catalog and R2 cloud WebP assets persist until you remove or replace them. Conversely, binary-mode compression uses zero storage, temporary >4 MB upload-ticket files for Audio and Vision are automatically purged from Cloudflare R2 immediately after processing finishes, and text chats are never used to train public foundation models.',
          'Multimodal inspection, audio transcription, and conversational inference run across Google Gemini API, Groq, and OpenRouter with strict per-tenant isolation and zero cross-organization data sharing.',
        ],
      },
      {
        id: 'automated-moderation',
        number: '05',
        title: 'Automated safety moderation and immediate rollback',
        paragraphs: [
          'BotVex API enforces automated, real-time safeguards against explicit pornography, sexualized nudity, sexual acts, lethal violence, gore, corpses, and weapon-related bloodshed. Legitimate commercial photography (such as retail lingerie or clean kitchen/utility cutlery displayed in non-explicit, non-violent contexts) is contextually distinguished by our visual screening pipeline.',
          'If a single moderate safety violation is detected during background mapping, that image is immediately rejected and deleted from Cloudflare R2. If a second violation occurs in the same batch—or upon any severe violation—our rollback mechanism halts the entire job immediately, purges every R2 object associated with that batch, removes draft database records from Supabase, and surfaces the policy reason inside the lifecycle indicator.',
          'Additionally, any attempt to paste or submit a URL belonging to a known pornographic, adult webcam, or shock-gore domain is blocked instantaneously prior to initiating outbound network requests.',
        ],
      },
      {
        id: 'cookies-and-local-storage',
        number: '06',
        title: 'Cookies and browser local storage',
        paragraphs: [
          'BotVex API does not deploy third-party advertising cookies, cross-site behavioral trackers, or programmatic ad-tech pixels. We rely solely on strictly necessary technical storage mechanisms:',
        ],
        bullets: [
          'Authentication session tokens (Supabase Auth): maintains your authenticated state and OAuth session refresh.',
          'Manual language preference (localStorage sl_locale): persists your explicit choice between Español, English, and Português.',
          'Custom Instructions (localStorage): stored solely in your browser (up to 10 entries, minimum 150 characters each) and transmitted transiently with your mapping or image-edit requests to assist legitimate regional naming, without being persisted to our central database and strictly subordinate to our Content Policies.',
          'Operational continuity (localStorage): temporarily caches active job identifiers and local Organization state so reloads do not interrupt ongoing status tracking.',
          'HMAC-SHA256 signed HTTP-only cookies: enforce guest extraction quotas and daily AI chat simulator limits against client-side tampering.',
        ],
      },
      {
        id: 'subprocessors-and-transfers',
        number: '07',
        title: 'Infrastructure sub-processors and international transfers',
        paragraphs: [
          'To deliver low-latency processing and reliable storage, BotVex API relies on specialized infrastructure providers bound by enterprise security and data-processing commitments:',
        ],
        bullets: [
          'Supabase Inc.: Google OAuth identity brokerage, managed PostgreSQL storage, and Row-Level Security enforcement.',
          'Cloudflare Inc.: static frontend edge delivery (Cloudflare Pages) and distributed object storage (Cloudflare R2).',
          'Render Services Inc.: Node.js API hosting, background mapping workers, and volatile in-memory caches.',
          'Google LLC (Google Gemini API): multimodal safety screening, semantic catalog structuring, and Cloud API vision/text processing.',
          'Groq Inc. & OpenRouter Inc.: low-latency failover inference powering BotVex AI as well as Cloud API voice transcription, text chat, and vision endpoints.',
          'Creem (Authorized Merchant of Record): processes online checkout payments, local tax/VAT calculation, tax invoices, subscription lifecycle (automatic renewal or single-month opt-out), and refunds.',
          'Resend Inc.: transactional email infrastructure delivering essential account notifications, including welcome emails, account review/appeal notices, restorations, and permanent suspension/blocking notices.',
        ],
      },
      {
        id: 'security-controls',
        number: '08',
        title: 'Technical and organizational security controls',
        paragraphs: [
          'We enforce defense-in-depth protections across transport, application logic, and database boundaries. All browser, API client, and server-to-server traffic runs exclusively over TLS encryption. Authenticated endpoints verify Supabase JWT signatures prior to accepting uploads, job submissions, or catalog mutations.',
          'PostgreSQL Row-Level Security policies isolate organizations and services per authenticated owner. BotVex API keys are generated with cryptographic randomness and validated via one-way SHA-256 hash comparison; owners may deactivate any service or rotate API keys instantly from the Organization panel.',
          'To prevent Server-Side Request Forgery (SSRF), every outbound HTTP extraction request enforces protocol restrictions, blocks loopback/link-local/cloud-metadata/private IPv4 and IPv6 ranges after DNS resolution, and re-validates every HTTP redirect target.',
        ],
      },
      {
        id: 'acceptable-use-and-eligibility',
        number: '09',
        title: 'Acceptable use and age eligibility',
        paragraphs: [
          'BotVex API is intended solely for individuals aged 18 or older, or who possess full legal capacity to operate commercial software services in their jurisdiction. We do not knowingly collect personal information from minors and will promptly terminate and erase accounts identified as belonging to underage individuals.',
          'Users are strictly prohibited from using BotVex API to extract, host, index, or distribute unlawful material, explicit adult content, extreme graphic violence, malware, unauthorized copyrighted media, identity impersonation, or falsified faces, as well as from attempting to bypass quota enforcement or disrupt platform stability.',
          'Search Link Core and BotVex API retain full unilateral authority to place reported accounts under review, suspend access, and permanently delete any account along with its services and stored assets upon policy breach or verified complaints submitted to report@botvexapi.com. Confirmed falsification or severe infringement triggers permanent deletion with zero appeals and no reactivation.',
        ],
      },
      {
        id: 'user-rights-and-controls',
        number: '10',
        title: 'Privacy rights and direct account controls',
        paragraphs: [
          'Depending on your jurisdiction—including under the EU/UK GDPR, Brazil LGPD, California CCPA/CPRA, and Latin American data-protection statutes—you have the right to request access to your personal data, rectify inaccurate details, object to specific processing activities, export structured catalog records, and request permanent erasure of your account and media assets.',
          'These controls are available directly within your authenticated BotVex API session: from your Account, Organization, My Store, and Advanced settings panels you can edit your organization details, pause or rotate BotVex API keys, manage your billing/subscription, purge Cloudflare R2 media, or permanently delete your account. Upon permanent deletion of a free-tier account, your profile, services, API keys, and R2 media are erased immediately, retaining only a one-way SHA-256 email hash with your consumed free-tier usage strictly for anti-abuse enforcement; if the deleted account held an active paid subscription (Plus, Plus+, Pro, or Pro+), our server immediately cancels any active paid subscription to prevent any future surprise charges, any remaining paid time is forfeited, that prior counter resets, and any future sign-in starts on the Free plan.',
          'By registering or maintaining an active BotVex API account, you authorize delivery of essential transactional emails tied to account operation, security, and moderation (one-time welcome email, review notices, restoration notices, and formal suspension or permanent blocking notices).',
          'Search Link Core and BotVex API may revise these Privacy and Usage Policies as our technical architecture, sub-processors, or regulatory obligations evolve. Material updates will be reflected in the effective date and version summary published at the bottom of this document.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Privacy and Usage Policies. You may also review our Terms and Conditions, Content Policies, Cookie Policies, Intellectual Property, Limits, and Liability, Agency Mode, and Agency Mode Liability and Intellectual Property.',
  },

  pt: {
    documentTitle: 'Políticas de privacidade e uso',
    documentCategory: 'Documentação jurídica e de engenharia de privacidade',
    effectiveLabel: 'Última atualização',
    effectiveDate: '27 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.4',
    appliesToLabel: 'Escopo',
    appliesTo: 'BotVex API, Documentação Cloud API e BotVex Asistente',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Este documento estabelece de forma técnica e jurídica como a BotVex API (operada pela Search Link Core) coleta, processa, armazena, protege e exclui dados pessoais, operacionais e arquivos de mídia dos usuários que utilizam nossa aplicação web, ferramentas de extração de catálogos, endpoints da Cloud API (compressão, nuvem R2, voz, texto e visão) e o BotVex Asistente.',
    sections: [
      {
        id: 'identidade-e-escopo',
        number: '01',
        title: 'Identidade do controlador e escopo operacional',
        paragraphs: [
          'A Search Link Core opera a plataforma de infraestrutura BotVex API voltada à ingestão, compressão e hospedagem de imagens, indexação semântica de catálogos, transcrição de voz, geração de texto, análise visual e busca conversacional. Estas Políticas de privacidade e uso regem todo o tratamento de dados pessoais e ativos digitais realizado na interface web pública, nos painéis autenticados de Organização, Minha loja e Cloud API, na fila em segundo plano e nas interfaces REST.',
          'A utilização da plataforma implica ciência e concordância com estas diretrizes. Ao atuar em nome de uma empresa, loja ou organização, o usuário declara possuir poderes para submeter URLs, fotografias, notas de voz, textos e instruções conforme os fluxos aqui descritos.',
        ],
      },
      {
        id: 'dados-coletados',
        number: '02',
        title: 'Informações solicitadas e dados coletados',
        paragraphs: [
          'A BotVex API adota o princípio de minimização de dados: coletamos ou derivamos exclusivamente as informações indispensáveis para autenticar sessões, isolar ambientes por organização, processar imagens, áudios ou textos, emitir credenciais criptográficas e prevenir abuso automatizado.',
          'Conforme sua interação ocorra como visitante não autenticado ou como titular de conta registrada, tratamos as seguintes categorias:',
        ],
        bullets: [
          'Dados de identidade, autenticação e faturamento (Google OAuth via Supabase Auth e Creem): identificador único de usuário (UUID), e-mail verificado, nome completo do perfil Google, URL da foto de avatar, registros de sessão e status de assinatura com identificadores não sensíveis emitidos pela Creem (customerId, subscriptionId, transactionId, plano vigente e datas de ciclo). A BotVex API nunca coleta números completos de cartão, CVV, senhas bancárias, documentos civis ou senhas do Google; os meios de pagamento são processados diretamente pela Creem como nosso Merchant of Record autorizado.',
          'Dados de Organização e Minha loja: nome comercial da organização, logotipo institucional (armazenado de forma otimizada em nosso armazenamento de objetos quando enviado), nomes atribuídos aos serviços, slugs públicos, estado de ativação e metadados estruturados do catálogo (nome do produto, categoria, descrição, atributos detectados e referências).',
          'Credenciais de acesso BotVex API e Cloud API: ao gerar ou rotacionar uma API Key de catálogo (slk_) ou sua chave mestre da Cloud API (sl_cloud_), a chave completa é exibida uma única vez na sessão do navegador. No banco de dados armazenamos exclusivamente um hash criptográfico unidirecional SHA-256 acompanhado de um prefixo curto de identificação; nunca guardamos chaves secretas em texto simples.',
          'Instruções salvas e entradas da Cloud API: URLs submetidas, imagens enviadas para compressão/visão, notas de voz para transcrição, prompts de texto, contadores mensais de cota (compressões, MB no R2, segundos de áudio, tokens de texto e imagens de visão) e Instruções persistentes de texto e visão salvas em Cloud API → Instruções (até 1.000 caracteres cada).',
          'Dados técnicos de rede, cota e idioma: endereço IP de origem (tratado de maneira transitória para limitação de taxa, prevenção a fraudes e detecção inicial de idioma por país), cabeçalhos HTTP padrão e cookies assinados de controle de cota.',
          'Registros de e-mails transacionais (Resend): carimbo de data/hora do envio único do e-mail de boas-vindas (welcome_email_sent_at nos metadados do Supabase Auth) e uso do e-mail verificado exclusivamente para comunicações operacionais, de segurança e de moderação (boas-vindas, entrada em revisão, reativação e suspensão ou bloqueio definitivo). Não enviamos newsletters promocionais nem spam.',
        ],
      },
      {
        id: 'inventario-de-dados',
        number: '03',
        title: 'Inventário técnico de armazenamento e retenção',
        paragraphs: [
          'A tabela abaixo sintetiza cada categoria de dados processada pela BotVex API, a infraestrutura responsável e os prazos operacionais de retenção:',
        ],
        table: {
          headers: ['Categoria de dado', 'Elementos específicos', 'Infraestrutura / Operador', 'Retenção operacional'],
          rows: [
            {
              category: 'Conta de usuário',
              collectedData: 'UUID, e-mail, nome, avatar OAuth',
              processor: 'Supabase Auth (PostgreSQL)',
              retention: 'Enquanto a conta permanecer ativa ou até pedido de exclusão',
            },
            {
              category: 'Organização e serviços',
              collectedData: 'Nome, logotipo, slug, hash SHA-256 da API Key e catálogo',
              processor: 'Supabase PostgreSQL + Cloudflare R2 (logotipo)',
              retention: 'Até exclusão do serviço ou remoção da conta',
            },
            {
              category: 'Imagens do catálogo',
              collectedData: 'Arquivos WebP otimizados e URLs públicas vinculadas',
              processor: 'Cloudflare R2',
              retention: 'Enquanto o catálogo existir ou remoção imediata em reversão / cancelamento',
            },
            {
              category: 'Trabalhos em segundo plano',
              collectedData: 'Estado da fila, progresso e eventos de moderação',
              processor: 'Banco de dados PostgreSQL (Supabase) e RAM efêmera no Render',
              retention: 'Expurgo automático de logs finalizados após 12 horas',
            },
            {
              category: 'Antiabuso e limites de chat',
              collectedData: 'Cookie assinado sl_guest_ext e contador diário de consultas',
              processor: 'Servidor Node.js (Render) via cookie HTTP-only HMAC',
              retention: 'Janelas curtas (24h para chat; estado de cota de visitante)',
            },
            {
              category: 'Faturamento e assinaturas',
              collectedData: 'IDs de faturamento (customerId, subscriptionId, transactionId), plano ativo e datas de ciclo',
              processor: 'Creem (Merchant of Record autorizado) e metadados do Supabase Auth',
              retention: 'Enquanto a conta permanecer ativa; assinaturas ativas são canceladas na hora ao excluir a conta',
            },
            {
              category: 'Comunicações transacionais por e-mail',
              collectedData: 'E-mail verificado e carimbo welcome_email_sent_at (sem conteúdo publicitário)',
              processor: 'Resend Inc. (no-reply@botvexapi.com / appeals@botvexapi.com) e Supabase Auth',
              retention: 'Envio pontual por evento operacional; registro mantido enquanto a conta existir',
            },
            {
              category: 'Cloud API (chaves, instruções e mídias)',
              collectedData: 'Hash SHA-256 sl_cloud_, instruções de texto/visão, cotas de uso, arquivos R2 e tickets temporários > 4 MB',
              processor: 'Supabase PostgreSQL e Cloudflare R2',
              retention: 'Chaves e instruções até rotação/limpeza; imagens R2 até exclusão; tickets > 4 MB de áudio e visão apagados na hora ao finalizar',
            },
            {
              category: 'Caches de desempenho',
              collectedData: 'Validação JWT, contagem de cota e manifest Core',
              processor: 'Memória RAM volátil no Render',
              retention: 'TTL estrito de 45 a 120 segundos sem gravação em disco',
            },
          ],
        },
      },
      {
        id: 'ciclo-de-processamento',
        number: '04',
        title: 'Ciclo de processamento, otimização e processamento automatizado',
        paragraphs: [
          'Ao colar uma URL externa ou enviar imageUrl na Cloud API Visão, nosso servidor valida previamente que o domínio não aponta para redes privadas internas (prevenção contra SSRF e DNS rebinding) nem integra nossas listas de bloqueio por conteúdo pornográfico ou violência extrema.',
          'Nos fluxos de catálogo ou na Cloud API (compressão, nuvem R2, transcrição de voz, geração de texto e análise visual), imagens de catálogo e modo nuvem R2 permanecem em WebP no Cloudflare R2 até serem removidas pelo titular. Já a compressão em modo binary não ocupa armazenamento, tickets temporários > 4 MB de Áudio e Visão são apagados do R2 logo após o processamento e as respostas de texto nunca treinam modelos públicos.',
          'A inspeção multimodal, transcrição de áudio e inferência de texto operam via Google Gemini API, Groq e OpenRouter com isolamento estrito por conta e sem compartilhamento entre organizações.',
        ],
      },
      {
        id: 'moderacao-e-reversao',
        number: '05',
        title: 'Moderação automatizada de segurança e reversão imediata',
        paragraphs: [
          'A BotVex API aplica proteções automatizadas em tempo real contra pornografia explícita, nudez sexualizada, atos sexuais, violência letal, mutilações, cadáveres e armas ensanguentadas. Fotografias comerciais legítimas (como lingerie em vitrine ou facas culinárias limpas em contexto comercial não violento) são diferenciadas contextualmente pelo nosso mecanismo de análise.',
          'Caso uma primeira violação moderada seja identificada durante o lote em segundo plano, a imagem infratora é bloqueada e removida imediatamente do Cloudflare R2. Havendo reincidência no mesmo lote — ou diante de qualquer infração grave — o protocolo de reversão interrompe imediatamente a fila, exclui do R2 todas as imagens do lote, desfaz registros provisórios no Supabase e informa o motivo no indicador de ciclo de vida.',
          'Além disso, qualquer tentativa de inserir ou enviar uma URL pertencente a domínios pornográficos, de webcams adultas ou de violência extrema é bloqueada instantaneamente antes de qualquer requisição de rede.',
        ],
      },
      {
        id: 'cookies-e-armazenamento',
        number: '06',
        title: 'Cookies e armazenamento local do navegador',
        paragraphs: [
          'A BotVex API não utiliza cookies publicitários de terceiros, rastreadores comportamentais entre sites nem perfis de segmentação comercial. Utilizamos apenas recursos técnicos essenciais:',
        ],
        bullets: [
          'Sessão autenticada (Supabase Auth): mantém seu acesso autenticado e a renovação segura dos tokens OAuth.',
          'Preferência manual de idioma (localStorage sl_locale): preserva sua escolha explícita entre Español, English e Português.',
          'Instruções personalizadas (localStorage): ficam armazenadas apenas localmente no seu navegador (até 10 entradas, mínimo de 150 caracteres cada) e são enviadas de forma transitória junto com lotes ou edições de imagem para auxiliar nomes regionais legítimos, sem gravação no banco de dados central e sempre subordinadas às nossas Políticas de conteúdo.',
          'Continuidade operacional (localStorage): guarda temporariamente identificadores de fila ativa e estado local da Organização para evitar perda visual em recarregamentos.',
          'Cookies HTTP-only assinados com HMAC-SHA256: protegem as cotas gratuitas de extração para visitantes e os limites diários do simulador conversacional contra adulteração.',
        ],
      },
      {
        id: 'suboperadores-e-transferencias',
        number: '07',
        title: 'Suboperadores de infraestrutura e transferências internacionais',
        paragraphs: [
          'Para assegurar baixa latência e alta disponibilidade, a BotVex API conta com provedores tecnológicos especializados sob compromissos contratuais de segurança e privacidade:',
        ],
        bullets: [
          'Supabase Inc.: autenticação OAuth com Google, banco de dados PostgreSQL e políticas de segurança em nível de linha (Row-Level Security).',
          'Cloudflare Inc.: distribuição estática de frontend (Cloudflare Pages) e armazenamento distribuído de objetos (Cloudflare R2).',
          'Render Services Inc.: execução do servidor API Node.js, processamento em segundo plano e caches voláteis em RAM.',
          'Google LLC (Google Gemini API): inspeção multimodal de segurança, extração semântica e processamento de visão/texto na Cloud API.',
          'Groq Inc. e OpenRouter Inc.: inferência de baixa latência com failover automático para o BotVex Asistente e endpoints de voz, texto e visão da Cloud API.',
          'Creem (Merchant of Record autorizado): responsável pelos pagamentos online, recolhimento de impostos locais, faturas fiscais, gestão de assinaturas (renovação automática ou contratação por um único mês) e reembolsos.',
          'Resend Inc.: infraestrutura de envio de e-mails transacionais essenciais da conta, incluindo boas-vindas, avisos de revisão/apelação, reativação e suspensão ou bloqueio definitivo.',
        ],
      },
      {
        id: 'seguranca-da-informacao',
        number: '08',
        title: 'Medidas técnicas e organizacionais de segurança',
        paragraphs: [
          'Adotamos controles de defesa em profundidade nas camadas de transporte, aplicação e persistência. Todo o tráfego ocorre exclusivamente sob criptografia TLS. Endpoints autenticados exigem verificação válida de assinatura JWT emitida pelo Supabase antes de qualquer envio, consulta de fila ou alteração de catálogo.',
          'No PostgreSQL aplicamos políticas Row-Level Security (RLS) que isolam organizações e serviços por proprietário autenticado. As chaves API da BotVex API são geradas com entropia criptográfica e verificadas por comparação de hash SHA-256; o titular pode desativar serviços ou rotacionar chaves imediatamente pelo painel de Organização.',
          'Para mitigar ataques SSRF (Server-Side Request Forgery), toda URL externa submetida passa por restrição de protocolo HTTP/HTTPS, bloqueio de IPs privados, locais ou de metadados em nuvem após resolução DNS e revalidação em cada redirecionamento.',
        ],
      },
      {
        id: 'uso-aceitavel-e-elegibilidade',
        number: '09',
        title: 'Uso aceitável e elegibilidade etária',
        paragraphs: [
          'A BotVex API destina-se exclusivamente a pessoas maiores de 18 anos ou com plena capacidade civil para contratar e operar ferramentas comerciais digitais. Não coletamos intencionalmente dados de menores de idade e encerraremos contas identificadas como pertencentes a menores.',
          'É estritamente proibido utilizar a BotVex API para extrair, armazenar, indexar ou distribuir conteúdo ilícito, material sexual explícito, violência gráfica extrema, malware, obras protegidas sem autorização, falsidade ideológica ou rostos falsificados, bem como tentar burlar limites de cota ou comprometer a disponibilidade da plataforma.',
          'A Search Link Core e a BotVex API reservam-se o direito pleno de colocar em revisão, suspender e excluir definitivamente qualquer conta, seus serviços e arquivos armazenados em caso de violação às políticas ou denúncia verificada recebida em report@botvexapi.com, sem direito a apelação ou reativação quando comprovada falsificação ou infração grave.',
        ],
      },
      {
        id: 'direitos-e-controle',
        number: '10',
        title: 'Direitos dos titulares e controle direto na conta',
        paragraphs: [
          'Nos termos da legislação aplicável — incluindo a Lei Geral de Proteção de Dados (LGPD), o Regulamento Geral sobre a Proteção de Dados (GDPR), a CCPA/CPRA e demais normas de proteção de dados — você tem direito à confirmação de tratamento, acesso aos dados, correção de informações inexatas, oposição, portabilidade do catálogo e eliminação definitiva da conta e das mídias armazenadas.',
          'Esses controles são exercidos diretamente dentro da sua sessão autenticada na BotVex API: pelos painéis Conta, Organização, Minha loja e Configurações avançadas você pode editar dados da organização, pausar ou rotacionar API Keys da BotVex API, gerenciar sua assinatura, apagar mídias do Cloudflare R2 ou excluir definitivamente sua conta. Ao excluir definitivamente uma conta gratuita, apagamos imediatamente seu perfil, serviços, chaves API e imagens do R2, mantendo apenas um identificador irreversível em hash SHA-256 com o consumo já utilizado no plano gratuito estritamente para prevenção antifraude; se a conta excluída possuía assinatura paga ativa (Plus, Plus+, Pro ou Pro+), nosso servidor cancela imediatamente qualquer assinatura ativa vinculada para evitar cobranças futuras inesperadas, o tempo restante do plano pago é perdido, esse saldo anterior é zerado e um eventual retorno futuro começará no Plano Gratuito.',
          'Ao criar ou manter uma conta ativa na BotVex API, você concorda em receber e-mails transacionais essenciais ligados à operação, segurança e moderação da conta (e-mail único de boas-vindas, avisos de entrada em revisão, notificações de reativação e avisos formais de suspensão ou bloqueio definitivo).',
          'A Search Link Core e a BotVex API podem atualizar estas Políticas de privacidade e uso periodicamente para refletir evoluções técnicas, novos suboperadores ou exigências legais. Alterações relevantes serão indicadas pela data de atualização e número de versão exibidos ao final deste documento.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Políticas de privacidade e uso. Consulte também nossos Termos e condições, Políticas de conteúdo, Políticas de cookies, Propriedade intelectual, limites e responsabilidade, Modo Agência e Responsabilidade e propriedade no Modo Agência.',
  },
};
