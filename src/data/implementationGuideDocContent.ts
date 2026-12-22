import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const IMPLEMENTATION_GUIDE_DOC_CONTENT: Record<
  SupportedLocale,
  PrivacyPolicyDocument
> = {
  es: {
    documentTitle: 'Manual de implementación (No-Code y API)',
    documentCategory:
      'Guía oficial paso a paso para n8n, Make, ManyChat, Constructores IA y Empresas Tradicionales',
    effectiveLabel: 'Última actualización',
    effectiveDate: '8 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo:
      'No-code (OpenAPI 3.1.0), Paquete ZIP oficial, n8n, Make, ManyChat, Bots IA y Backend Empresarial',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Este manual oficial reúne la guía completa para conectar BotVex API (operado por Search Link Core) con plataformas No-Code como n8n, Make y ManyChat, constructores de agentes con procesamiento automatizado y arquitecturas de ingeniería en empresas tradicionales a partir de un único esquema OpenAPI 3.1.0 y su paquete ZIP descargable.',
    sections: [
      {
        id: 'paquete-oficial-y-esquema',
        number: '01',
        title: 'Qué incluye el No-code oficial y el paquete ZIP de cada servicio',
        paragraphs: [
          'Cada servicio creado en BotVex API genera automáticamente dentro de Organización -> Ver no-code una especificación estándar OpenAPI 3.1.0 y un paquete ZIP descargable listo para usar sin programar desde cero. Antes de abrir tu herramienta No-Code o tu cliente corporativo, conviene conocer los cuatro archivos del paquete y sus parámetros reales.',
          'Todas las consultas de catálogo se realizan mediante peticiones HTTPS GET hacia la ruta /api/v1/services/<slug> autenticadas con tu llave sl_core_... en la cabecera x-api-key (o Authorization: Bearer <API_KEY>). Para proteger tu cuenta, el no-code exportado utiliza un marcador de posición y nunca incrusta tu llave privada en texto plano; debes copiarla desde Organización -> Ver API.',
        ],
        bullets: [
          'openapi-botvex-api.json: especificación OpenAPI 3.1.0 completa con servidores, esquemas de seguridad (ApiKeyAuth y BearerAuth), operación searchCatalogProducts, parámetros de consulta y modelos SearchLinkCoreResponse y SearchLinkCoreProduct.',
          'bot-integration-config.json: ficha rápida en JSON con el método GET, la URL exacta del endpoint, cabeceras sugeridas, parámetros (q, categoria, subcategoria, limit, offset), un ejemplo listo en cURL y el mapa exacto de campos de respuesta.',
          'bot-system-prompt.txt: instrucciones de sistema listas para copiar en agentes de procesamiento automatizado para que siempre consulten searchCatalogProducts y devuelvan enlaces reales de imagen_url sin inventar productos.',
          'README.txt: resumen operativo con el slug del servicio, URL en vivo, formatos de cabecera soportados y recordatorio de seguridad.',
        ],
        table: {
          headers: ['Elemento', 'Tipo / Ubicación', 'Uso recomendado', 'Ejemplo / Valor'],
          rows: [
            {
              category: 'x-api-key o Bearer',
              collectedData: 'Cabecera HTTP obligatoria',
              processor: 'Autenticación del servicio con tu llave generada en Organización -> Ver API',
              retention: 'x-api-key: sl_core_...',
            },
            {
              category: 'q, categoria y subcategoria',
              collectedData: 'Parámetros Query (GET)',
              processor: 'q busca por texto libre del cliente; categoria filtra por categoría general unificada y subcategoria por variante específica',
              retention: '?q=tenis&categoria=Zapatos&subcategoria=Zapatos%20blancos',
            },
            {
              category: 'limit y offset',
              collectedData: 'Paginación Query (GET)',
              processor: 'Controla cuántos productos recibe el bot por turno (1 a 100; recomendado 3 a 5 en chat)',
              retention: '?limit=5&offset=0',
            },
            {
              category: 'productos[].imagen_url',
              collectedData: 'Campo en respuesta JSON',
              processor: 'URL WebP optimizada y lista para enviar como foto en WhatsApp, Instagram o Telegram',
              retention: 'productos[0].imagen_url',
            },
          ],
        },
      },
      {
        id: 'implementacion-n8n',
        number: '02',
        title: 'Implementación paso a paso en n8n (HTTP Request y Agente IA)',
        paragraphs: [
          'n8n admite dos caminos igualmente sencillos según cómo diseñes tu flujo: conectarlo visualmente mediante el nodo clásico HTTP Request o entregarlo como herramienta a un nodo AI Agent de n8n.',
          'Opción A — Flujo visual con nodo HTTP Request (sin programar): es el método más rápido para flujos deterministas conectados a WhatsApp Cloud API, Evolution API, Telegram o webhooks propios.',
        ],
        bullets: [
          'Paso 1 (Importar cURL o crear nodo): Añade un nodo HTTP Request después de tu disparador de mensaje entrante. Puedes pulsar "Import cURL" y pegar el campo curl_example que viene dentro de bot-integration-config.json.',
          'Paso 2 (Configurar URL y método): Verifica que Method sea GET y la URL apunte a https://<tu-servidor>/api/v1/services/<tu-slug>.',
          'Paso 3 (Cabeceras de autenticación): En Send Headers activa la opción y agrega Name: x-api-key con Value: tu llave sl_core_... (o usa Credential -> Header Auth en n8n para reutilizarla en varios flujos).',
          'Paso 4 (Parámetros dinámicos): En Send Query Parameters agrega Name: q con la expresión del mensaje del cliente (por ejemplo {{ $json.message.text }}) y Name: limit con valor 5.',
          'Paso 5 (Probar y mapear tarjetas): Pulsa "Execute step". n8n mostrará el arreglo productos. En tu siguiente nodo de WhatsApp o Telegram, usa {{ $json.productos[0].imagen_url }} como URL de imagen y combina {{ $json.productos[0].nombre }} con {{ $json.productos[0].descripcion }} en el pie de foto (o usa un nodo Split Out sobre productos para enviar varias fotos en secuencia).',
          'Opción B — Conectar como herramienta en n8n AI Agent: añade una herramienta HTTP Request Tool conectada al AI Agent, define q, categoria y subcategoria con valores rellenados por el modelo ("Let the model define this parameter"), y pega el contenido de bot-system-prompt.txt en el System Message del agente.',
        ],
      },
      {
        id: 'implementacion-make',
        number: '03',
        title: 'Implementación paso a paso en Make (escenarios visuales)',
        paragraphs: [
          'En Make (antes Integromat), la integración se construye con módulos visuales de arrastrar y soltar usando el módulo nativo HTTP -> Make a request. No necesitas escribir scripts ni transformar archivos manualmente.',
        ],
        bullets: [
          'Paso 1 (Disparador del canal): Empieza el escenario con tu módulo disparador (WhatsApp Business Cloud, Telegram Bot -> Watch Updates, Instagram, o Custom Webhook).',
          'Paso 2 (Añadir módulo HTTP): Agrega el módulo HTTP y selecciona "Make a request". En URL pega el endpoint exacto de tu servicio BotVex API y selecciona Method: GET.',
          'Paso 3 (Autenticación en Headers): En la sección Headers añade una fila con Name: x-api-key y Value: tu llave sl_core_....',
          'Paso 4 (Parámetros de búsqueda): En Query String agrega Name: q mapeando la burbuja de texto recibida en el paso 1, y otro parámetro Name: limit con valor 5.',
          'Paso 5 (Activar Parse response — paso clave): Marca siempre la casilla "Parse response: Yes". Esto hace que Make convierta automáticamente la respuesta JSON de BotVex API en burbujas visuales arrastrables.',
          'Paso 6 (Probar y enviar al cliente): Haz clic derecho sobre el módulo HTTP -> "Run this module only", escribe una palabra de prueba para q y ejecuta. Luego conecta un módulo Flow Control -> Iterator apuntando a productos[] (o usa directamente productos[1] en Make) y arrastra imagen_url, nombre y descripcion hacia tu módulo de envío de WhatsApp, Instagram o Telegram.',
        ],
      },
      {
        id: 'implementacion-manychat',
        number: '04',
        title: 'Implementación paso a paso en ManyChat (External Request)',
        paragraphs: [
          'ManyChat permite conectar WhatsApp, Instagram DM, Facebook Messenger y Telegram con BotVex API mediante la acción nativa External Request. Todo el flujo se configura visualmente desde el editor de automatizaciones.',
        ],
        bullets: [
          'Paso 1 (Capturar la consulta del cliente): Dentro de tu flujo en ManyChat, crea un bloque "User Input" preguntando qué producto busca el cliente y guarda la respuesta en un Custom User Field (por ejemplo: ultima_busqueda).',
          'Paso 2 (Agregar External Request): Añade un bloque Action -> External Request. Selecciona Request Type: GET y en Request URL pega tu endpoint incluyendo los parámetros: https://<tu-servidor>/api/v1/services/<tu-slug>?q={{ultima_busqueda}}&limit=3.',
          'Paso 3 (Agregar cabecera x-api-key): En la pestaña Headers de External Request agrega Key: x-api-key y Value: tu llave sl_core_.... (Opcionalmente añade Accept: application/json).',
          'Paso 4 (Probar y mapear JSONPath): Haz clic en "Test the Request" (asegúrate de tener un valor de ejemplo en ultima_busqueda). Cuando recibas 200 OK, abre la pestaña Response Mapping y mapea $.productos[0].nombre a un campo producto_1_nombre, $.productos[0].descripcion a producto_1_desc y $.productos[0].imagen_url a producto_1_imagen (puedes repetir con [1] y [2] si mostrarás varias opciones).',
          'Paso 5 (Mostrar la foto al cliente): Agrega un bloque de mensaje (Image o Gallery según el canal), coloca {{producto_1_imagen}} en la URL de la imagen y muestra {{producto_1_nombre}} y {{producto_1_desc}} en el mensaje.',
        ],
      },
      {
        id: 'otras-plataformas-no-code',
        number: '05',
        title: 'Constructores con OpenAPI directo y otras plataformas No-Code',
        paragraphs: [
          'Además de n8n, Make y ManyChat, cualquier plataforma compatible con OpenAPI 3.1.0 o peticiones REST estándar se integra en minutos usando los archivos del paquete ZIP.',
        ],
        table: {
          headers: ['Plataforma', 'Archivo a usar', 'Configuración clave', 'Uso ideal'],
          rows: [
            {
              category: 'ChatGPT Actions / OpenAI / Dify / Flowise',
              collectedData: 'openapi-botvex-api.json + bot-system-prompt.txt',
              processor: 'Importar el JSON completo en Actions/Tools, elegir API Key (Custom Header: x-api-key) y pegar el prompt',
              retention: 'Asistentes IA que buscan solos',
            },
            {
              category: 'Voiceflow y Botpress',
              collectedData: 'bot-integration-config.json / OpenAPI',
              processor: 'Paso API Call (GET) con q variable, guardar productos[] y renderizar tarjetas Carousel con imagen_url',
              retention: 'Chatbots web y omnicanal',
            },
            {
              category: 'Zapier (Webhooks)',
              collectedData: 'bot-integration-config.json',
              processor: 'Acción Webhooks by Zapier -> Custom Request (GET), header x-api-key y mapeo de productos',
              retention: 'Automatizaciones CRM y correo',
            },
            {
              category: 'n8n / Make / ManyChat',
              collectedData: 'bot-integration-config.json',
              processor: 'HTTP Request / Make a request / External Request con q dinámico y URL WebP lista en imagen_url',
              retention: 'WhatsApp, Instagram y Telegram',
            },
          ],
        },
      },
      {
        id: 'empresas-tradicionales',
        number: '06',
        title: 'Cómo se implementa en una empresa tradicional (Arquitectura oficial)',
        paragraphs: [
          'Cuando una empresa mediana o corporativa integra BotVex API con su propio equipo de ingeniería (Node.js, Python, Java, Go, .NET o PHP), el flujo sigue estándares formales de contratos API, seguridad de credenciales, pruebas automatizadas y observabilidad.',
          'La ventaja principal es que el mismo archivo openapi-botvex-api.json que ayuda a un creador No-Code sirve como contrato único entre frontend, backend, QA y ciberseguridad dentro de la empresa.',
        ],
        bullets: [
          '1. Validación en Swagger UI, Postman o Insomnia: el equipo importa openapi-botvex-api.json en su colección corporativa para inspeccionar parámetros, cabeceras y códigos de respuesta (200, 401, 429) antes de escribir una línea de código.',
          '2. Generación automática de clientes tipados: mediante herramientas estándar como openapi-typescript u openapi-generator, generan clientes y tipos oficiales (SearchLinkCoreResponse, SearchLinkCoreProduct) con autocompletado y validación en tiempo de compilación.',
          '3. Patrón Backend-for-Frontend (BFF) y bóveda de secretos: en producción corporativa nunca se expone la llave sl_core_... en aplicaciones web públicas ni apps móviles; la clave vive en variables de entorno o gestores de secretos (AWS Secrets Manager, GCP Secret Manager, Vault) y solo el servidor backend consulta a BotVex API.',
          '4. Seguridad criptográfica adicional: el equipo activa Seguridad rápida desde Tráfico para exigir X-SearchLink-Signature (ya sea secreto fijo en GET o firma HMAC-SHA256 con timestamp en POST según el no-code técnico), y restringe ráfagas con límites por minuto/hora/día.',
          '5. Escalado con Modo Agencia y caché corporativa: si la empresa opera infraestructura propia o catálogos masivos, conecta su servidor mediante Modo Agencia con webhooks firmados y aplica caché corta (por ejemplo 30-120 segundos por consulta q) en su capa intermedia para reducir latencia y consumo de cuota.',
        ],
        table: {
          headers: ['Fase corporativa', 'Herramienta estándar', 'Recurso de BotVex API', 'Control aplicado'],
          rows: [
            {
              category: 'Contrato y QA',
              collectedData: 'Postman / Swagger UI / Insomnia',
              processor: 'openapi-botvex-api.json (OpenAPI 3.1.0)',
              retention: 'Pruebas de contrato y códigos HTTP',
            },
            {
              category: 'Desarrollo SDK',
              collectedData: 'openapi-typescript / openapi-generator',
              processor: 'operationId: searchCatalogProducts',
              retention: 'Tipado estricto en backend',
            },
            {
              category: 'Seguridad en producción',
              collectedData: 'Vault / Secrets Manager / BFF',
              processor: 'x-api-key + X-SearchLink-Signature (HMAC-SHA256)',
              retention: 'Cero exposición en cliente',
            },
            {
              category: 'Operación y gobierno',
              collectedData: 'Telemetría y servidor propio',
              processor: 'Documentación de tráfico + Modo Agencia',
              retention: 'Límites, caché y webhooks firmados',
            },
          ],
        },
      },
      {
        id: 'errores-buenas-practicas-y-referencias',
        number: '07',
        title: 'Manejo de respuestas, buenas prácticas y documentación vinculada',
        paragraphs: [
          'Tanto en flujos No-Code como en servidores empresariales, un bot en producción debe contemplar qué hacer cuando no hay coincidencias exactas o cuando se alcanza un límite temporal de tráfico.',
          'Si tu aplicación recibe 401 Unauthorized, verifica la cabecera x-api-key o si la llave fue rotada. Si recibe 403 Forbidden, revisa en Organización si el servicio fue pausado manualmente o bloqueado por reglas de Seguridad rápida. Si recibe 429 Too Many Requests, aplica una pausa o reintento exponencial y ajusta tus umbrales siguiendo nuestra Documentación de tráfico.',
        ],
        bullets: [
          'Manejo de búsquedas sin resultados: comprueba si total_productos es 0 antes de enviar una imagen en ManyChat, Make o n8n; si es 0, envía un mensaje amable sugiriendo probar con otra palabra o consultar las categorías disponibles.',
          'Usa limit pequeño en mensajería: en WhatsApp, Instagram y Telegram funciona mejor pedir ?limit=3 o ?limit=5 para responder rápido y con tarjetas limpias en lugar de saturar el chat con 50 imágenes.',
          'Prefiere almacenamiento local para máxima precisión: si quieres que tus imágenes WebP respondan con descripciones exactas en cada consulta, revisa nuestra guía de Extracción de catálogo.',
          'Documentos relacionados que complementan este manual: Documentación de tráfico, Modo Agencia, Cosas a tener en cuenta en Modo Agencia, Documentación de suscripciones, Términos y condiciones y Search Link Core — Empresa oficial.',
        ],
      },
    ],
    footerNote:
      'BotVex API · Manual oficial de implementación No-Code (n8n, Make, ManyChat) y Arquitectura Empresarial. Operado oficialmente por Search Link Core.',
  },

  en: {
    documentTitle: 'Implementation Manual (No-Code & API)',
    documentCategory:
      'Official step-by-step guide for n8n, Make, ManyChat, AI Builders, and Enterprise Engineering Teams',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 8, 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Scope',
    appliesTo:
      'No-code (OpenAPI 3.1.0), Official ZIP Bundle, n8n, Make, ManyChat, AI Bots & Enterprise Backends',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This official manual provides the complete implementation guide for connecting BotVex API (operated by Search Link Core) to No-Code platforms such as n8n, Make, and ManyChat, AI agent builders, and traditional enterprise engineering stacks using a single OpenAPI 3.1.0 schema and downloadable ZIP bundle.',
    sections: [
      {
        id: 'official-bundle-and-schema',
        number: '01',
        title: 'What the official No-code bundle and per-service ZIP include',
        paragraphs: [
          'Every service created inside BotVex API automatically generates a standard OpenAPI 3.1.0 specification and a downloadable ZIP bundle under Organization -> View no-code. Before configuring your No-Code workflow or corporate backend, review the four included files and request parameters.',
          'All catalog lookups run as HTTPS GET requests to /api/v1/services/<slug> authenticated with your sl_core_... key in the x-api-key header (or Authorization: Bearer <API_KEY>). For account protection, exported no-code bundles use a key placeholder and never embed your raw secret; copy your live key from Organization -> View API Key.',
        ],
        bullets: [
          'openapi-botvex-api.json: complete OpenAPI 3.1.0 specification containing servers, ApiKeyAuth / BearerAuth security schemes, the searchCatalogProducts operation, query parameters, and SearchLinkCoreResponse / SearchLinkCoreProduct models.',
          'bot-integration-config.json: compact HTTP configuration file containing the GET method, exact endpoint URL, headers, query parameters (q, categoria, subcategoria, limit, offset), a ready-to-import cURL command, and exact JSON response field names.',
          'bot-system-prompt.txt: ready-to-paste system prompt instructing AI agents to call searchCatalogProducts and only return real imagen_url links.',
          'README.txt: quick operational overview with your service slug, live URL, auth headers, and key-handling notes.',
        ],
        table: {
          headers: ['Element', 'Type / Location', 'Recommended Use', 'Example / Value'],
          rows: [
            {
              category: 'x-api-key or Bearer',
              collectedData: 'Required HTTP Header',
              processor: 'Authenticates each request using the key generated under Organization -> View API Key',
              retention: 'x-api-key: sl_core_...',
            },
            {
              category: 'q, categoria, and subcategoria',
              collectedData: 'Query Parameters (GET)',
              processor: 'q searches free-text customer queries; categoria filters by unified parent category and subcategoria by specific variant',
              retention: '?q=sneakers&categoria=Shoes&subcategoria=White%20shoes',
            },
            {
              category: 'limit and offset',
              collectedData: 'Pagination Query (GET)',
              processor: 'Controls items returned per turn (1 to 100; 3 to 5 recommended for messaging bots)',
              retention: '?limit=5&offset=0',
            },
            {
              category: 'productos[].imagen_url',
              collectedData: 'JSON Response Field',
              processor: 'Optimized WebP image URL ready to attach directly in WhatsApp, Instagram, or Telegram',
              retention: 'productos[0].imagen_url',
            },
          ],
        },
      },
      {
        id: 'n8n-implementation',
        number: '02',
        title: 'Step-by-step implementation in n8n (HTTP Request & AI Agent)',
        paragraphs: [
          'n8n supports two streamlined integration patterns depending on how your workflow is designed: a classic visual HTTP Request node or a dynamic tool attached to an n8n AI Agent.',
          'Option A — Visual HTTP Request workflow (zero code): ideal for deterministic messaging flows on WhatsApp Cloud API, Evolution API, Telegram, or custom webhooks.',
        ],
        bullets: [
          'Step 1 (Import cURL or add node): Add an HTTP Request node after your incoming message trigger. Click "Import cURL" and paste the curl_example field from bot-integration-config.json.',
          'Step 2 (Verify Method & URL): Confirm Method is GET and URL points to https://<your-server>/api/v1/services/<your-slug>.',
          'Step 3 (Authentication header): Enable Send Headers and add Name: x-api-key with your sl_core_... key (or store it once as an n8n Header Auth credential).',
          'Step 4 (Dynamic search query): Enable Send Query Parameters, add Name: q mapped to the incoming text expression (e.g. {{ $json.message.text }}), and Name: limit set to 5.',
          'Step 5 (Test & map product cards): Click "Execute step". n8n parses the productos array. In your next WhatsApp or Telegram node, map {{ $json.productos[0].imagen_url }} as the image URL and combine {{ $json.productos[0].nombre }} with {{ $json.productos[0].descripcion }} as the caption (or add a Split Out node on productos to send multiple cards).',
          'Option B — n8n AI Agent Tool: connect an HTTP Request Tool node to your AI Agent, let the model fill q, categoria, and subcategoria dynamically, and paste bot-system-prompt.txt into the Agent System Message.',
        ],
      },
      {
        id: 'make-implementation',
        number: '03',
        title: 'Step-by-step implementation in Make (visual scenarios)',
        paragraphs: [
          'In Make (formerly Integromat), integration takes under three minutes using the native HTTP -> Make a request module—no scripting or manual JSON parsing required.',
        ],
        bullets: [
          'Step 1 (Channel Trigger): Start your scenario with WhatsApp Business Cloud, Telegram Bot -> Watch Updates, Instagram, or a Custom Webhook trigger.',
          'Step 2 (Add HTTP Module): Add the HTTP -> Make a request module, paste your live BotVex API service endpoint in URL, and choose Method: GET.',
          'Step 3 (Header Auth): Under Headers, add Name: x-api-key with Value set to your sl_core_... key.',
          'Step 4 (Query String): Under Query String, add Name: q mapped to the incoming customer message bubble, plus Name: limit set to 5.',
          'Step 5 (Enable Parse response — key step): Always check "Parse response: Yes" so Make automatically maps the JSON response tree into draggable visual pills.',
          'Step 6 (Test & send): Right-click the HTTP module -> "Run this module only" with a sample search term for q. Then attach Flow Control -> Iterator on productos[] (or reference productos[1]) and drag imagen_url, nombre, and descripcion into your WhatsApp, Instagram, or Telegram send module.',
        ],
      },
      {
        id: 'manychat-implementation',
        number: '04',
        title: 'Step-by-step implementation in ManyChat (External Request)',
        paragraphs: [
          'ManyChat connects WhatsApp, Instagram DM, Facebook Messenger, and Telegram to BotVex API natively via Action -> External Request inside the visual flow builder.',
        ],
        bullets: [
          'Step 1 (Capture customer search): Add a User Input block asking what the customer is looking for and save the reply into a Custom User Field (for example: last_search).',
          'Step 2 (Add External Request): Insert an Action -> External Request block, choose Request Type: GET, and enter https://<your-server>/api/v1/services/<your-slug>?q={{last_search}}&limit=3.',
          'Step 3 (Configure x-api-key header): Open the Headers tab and add Key: x-api-key with your sl_core_... key (optionally add Accept: application/json).',
          'Step 4 (Test & Response Mapping): Click "Test the Request" with a sample query stored in last_search. Once you receive 200 OK, use Response Mapping to map $.productos[0].nombre -> product_1_name, $.productos[0].descripcion -> product_1_desc, and $.productos[0].imagen_url -> product_1_image (repeat for [1] and [2] if sending a gallery).',
          'Step 5 (Deliver the image card): Add a message or Gallery/Image block in your channel, bind {{product_1_image}} as the image URL, and display {{product_1_name}} and {{product_1_desc}}.',
        ],
      },
      {
        id: 'other-nocode-and-ai-builders',
        number: '05',
        title: 'Direct OpenAPI AI Builders & additional No-Code platforms',
        paragraphs: [
          'Beyond n8n, Make, and ManyChat, any OpenAPI 3.1.0 tool or REST automation suite connects directly using the files inside your service ZIP bundle.',
        ],
        table: {
          headers: ['Platform', 'Bundle File Used', 'Key Setup', 'Best Use Case'],
          rows: [
            {
              category: 'ChatGPT Actions / OpenAI / Dify / Flowise',
              collectedData: 'openapi-botvex-api.json + bot-system-prompt.txt',
              processor: 'Import full OpenAPI schema, select API Key auth (Custom Header: x-api-key), and paste the system prompt',
              retention: 'Autonomous AI shopping agents',
            },
            {
              category: 'Voiceflow & Botpress',
              collectedData: 'bot-integration-config.json / OpenAPI',
              processor: 'API Call step (GET) with dynamic q, store productos[], and bind imagen_url inside Carousel cards',
              retention: 'Web & omnichannel assistants',
            },
            {
              category: 'Zapier (Webhooks)',
              collectedData: 'bot-integration-config.json',
              processor: 'Webhooks by Zapier -> Custom Request (GET), header x-api-key, and field mapping on productos',
              retention: 'CRM, email & ops workflows',
            },
            {
              category: 'n8n / Make / ManyChat',
              collectedData: 'bot-integration-config.json',
              processor: 'HTTP Request / Make a request / External Request using dynamic q and WebP imagen_url output',
              retention: 'WhatsApp, Instagram & Telegram',
            },
          ],
        },
      },
      {
        id: 'traditional-enterprise-implementation',
        number: '06',
        title: 'How traditional enterprises implement BotVex API (Official Engineering Architecture)',
        paragraphs: [
          'When a mid-sized company or enterprise engineering team integrates BotVex API into Node.js, Python, Java, Go, .NET, or PHP backends, integration follows formal API contract validation, secret management, typed code generation, and production hardening.',
          'The key advantage is that the very same openapi-botvex-api.json file that simplifies No-Code workflows serves as the single source of truth across backend, frontend, QA, and security teams.',
        ],
        bullets: [
          '1. Contract verification in Swagger UI, Postman, or Insomnia: Engineers import openapi-botvex-api.json into their shared workspace to validate query filters, pagination, and HTTP codes (200, 401, 429) immediately.',
          '2. Automated typed SDK generation: Teams run standard generators such as openapi-typescript or openapi-generator to produce strongly typed clients and models (SearchLinkCoreResponse, SearchLinkCoreProduct) with zero manual boilerplate.',
          '3. Backend-for-Frontend (BFF) & Secret Managers: Production deployments never expose sl_core_... keys in browser code or mobile clients; credentials live inside environment variables or secret vaults (AWS Secrets Manager, GCP Secret Manager, Vault) for server-to-server calls.',
          '4. Cryptographic signing & Traffic hardening: Engineering enables Quick Security under Traffic to enforce X-SearchLink-Signature (fixed secret header on GET or timestamped HMAC-SHA256 signature on POST) alongside minute/hour/day rate limits.',
          '5. Scaling with Agency Mode & short TTL caching: Enterprises running their own database infrastructure connect Agency Mode signed webhooks and add short response caching (e.g. 30–120s per query q) to minimize latency and quota usage.',
        ],
        table: {
          headers: ['Enterprise Phase', 'Standard Tooling', 'BotVex API Artifact', 'Control Enforced'],
          rows: [
            {
              category: 'Contract & QA',
              collectedData: 'Postman / Swagger UI / Insomnia',
              processor: 'openapi-botvex-api.json (OpenAPI 3.1.0)',
              retention: 'Schema & status verification',
            },
            {
              category: 'SDK Generation',
              collectedData: 'openapi-typescript / openapi-generator',
              processor: 'operationId: searchCatalogProducts',
              retention: 'Compile-time type safety',
            },
            {
              category: 'Production Security',
              collectedData: 'Vault / Secrets Manager / BFF',
              processor: 'x-api-key + X-SearchLink-Signature (HMAC-SHA256)',
              retention: 'Zero client-side key exposure',
            },
            {
              category: 'Operations & Scale',
              collectedData: 'Observability & custom server',
              processor: 'Traffic documentation + Agency Mode',
              retention: 'Rate limits, caching & webhooks',
            },
          ],
        },
      },
      {
        id: 'error-handling-and-linked-docs',
        number: '07',
        title: 'Error handling, best practices, and linked documentation',
        paragraphs: [
          'Both No-Code automations and enterprise backends should handle empty search matches and traffic thresholds gracefully in production.',
          'If you receive 401 Unauthorized, verify your x-api-key header or check whether the key was rotated. If you receive 403 Forbidden, confirm in Organization that the service is active and passes Quick Security rules. If you receive 429 Too Many Requests, apply exponential backoff retries and adjust your thresholds per our Traffic documentation.',
        ],
        bullets: [
          'Handle zero-result queries cleanly: check whether total_productos equals 0 before sending an image attachment in ManyChat, Make, or n8n, and reply with a helpful prompt suggesting another keyword or category.',
          'Keep limit compact in chat channels: requesting ?limit=3 or ?limit=5 keeps WhatsApp, Instagram, and Telegram replies fast and visually clean.',
          'Prefer local storage upload for highest accuracy: see our Catalog Extraction guide to learn why uploading clean product files yields the most accurate AI descriptions.',
          'Related official documentation: Traffic documentation, Agency Mode, Things to Keep in Mind in Agency Mode, Subscriptions documentation, Terms and Conditions, and Search Link Core — Official Company.',
        ],
      },
    ],
    footerNote:
      'BotVex API · Official Implementation Manual for No-Code (n8n, Make, ManyChat) and Enterprise Engineering. Officially operated by Search Link Core.',
  },

  pt: {
    documentTitle: 'Manual de implementação (No-Code e API)',
    documentCategory:
      'Guia oficial passo a passo para n8n, Make, ManyChat, Construtores de IA e Empresas Tradicionais',
    effectiveLabel: 'Última atualização',
    effectiveDate: '8 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Escopo',
    appliesTo:
      'No-code (OpenAPI 3.1.0), Pacote ZIP oficial, n8n, Make, ManyChat, Bots de IA e Backend Empresarial',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Este manual oficial reúne o guia completo para conectar a BotVex API (operada pela Search Link Core) a plataformas No-Code como n8n, Make e ManyChat, construtores de agentes de IA e arquiteturas tradicionais de engenharia em grandes empresas usando um único esquema OpenAPI 3.1.0 e seu pacote ZIP.',
    sections: [
      {
        id: 'pacote-oficial-e-esquema',
        number: '01',
        title: 'O que inclui o No-code oficial e o pacote ZIP de cada serviço',
        paragraphs: [
          'Cada serviço criado na BotVex API gera automaticamente em Organização -> Ver no-code uma especificação OpenAPI 3.1.0 e um pacote ZIP pronto para uso sem programar do zero. Antes de configurar sua ferramenta No-Code ou seu servidor corporativo, conheça os quatro arquivos incluídos.',
          'Todas as buscas de catálogo são feitas via HTTPS GET em /api/v1/services/<slug> autenticadas com sua chave sl_core_... no cabeçalho x-api-key (ou Authorization: Bearer <API_KEY>). Por segurança, o arquivo exportado traz um marcador de posição e nunca expõe sua chave real; copie sua chave em Organização -> Ver API.',
        ],
        bullets: [
          'openapi-botvex-api.json: especificação OpenAPI 3.1.0 completa com servidores, segurança (ApiKeyAuth e BearerAuth), operação searchCatalogProducts, parâmetros e modelos SearchLinkCoreResponse e SearchLinkCoreProduct.',
          'bot-integration-config.json: configuração HTTP rápida em JSON com método GET, URL exata, cabeçalhos, parâmetros (q, categoria, subcategoria, limit, offset), comando cURL pronto e mapeamento exato dos campos.',
          'bot-system-prompt.txt: instruções de sistema prontas para agentes de IA consultarem searchCatalogProducts e enviarem apenas URLs reais de imagen_url.',
          'README.txt: resumo operacional com o slug do serviço, URL ao vivo, cabeçalhos aceitos e notas de segurança.',
        ],
        table: {
          headers: ['Elemento', 'Tipo / Local', 'Uso recomendado', 'Exemplo / Valor'],
          rows: [
            {
              category: 'x-api-key ou Bearer',
              collectedData: 'Cabeçalho HTTP obrigatório',
              processor: 'Autentica a requisição com a chave gerada em Organização -> Ver API',
              retention: 'x-api-key: sl_core_...',
            },
            {
              category: 'q, categoria e subcategoria',
              collectedData: 'Parâmetros Query (GET)',
              processor: 'q busca pelo texto do cliente; categoria filtra pela categoria geral unificada e subcategoria pela variante específica',
              retention: '?q=tenis&categoria=Sapatos&subcategoria=Sapatos%20brancos',
            },
            {
              category: 'limit e offset',
              collectedData: 'Paginação Query (GET)',
              processor: 'Define quantos itens retornam por turno (1 a 100; 3 a 5 ideal para chat)',
              retention: '?limit=5&offset=0',
            },
            {
              category: 'productos[].imagen_url',
              collectedData: 'Campo na resposta JSON',
              processor: 'URL WebP otimizada pronta para enviar como foto no WhatsApp, Instagram ou Telegram',
              retention: 'productos[0].imagen_url',
            },
          ],
        },
      },
      {
        id: 'implementacao-n8n',
        number: '02',
        title: 'Implementação passo a passo no n8n (HTTP Request e AI Agent)',
        paragraphs: [
          'O n8n oferece duas formas diretas de integração conforme o estilo do seu fluxo: conexão visual clássica pelo nó HTTP Request ou uso como ferramenta dinâmica de um AI Agent do n8n.',
          'Opção A — Fluxo visual com nó HTTP Request (sem código): ideal para fluxos diretos no WhatsApp Cloud API, Evolution API, Telegram ou webhooks próprios.',
        ],
        bullets: [
          'Passo 1 (Importar cURL ou criar nó): Adicione um nó HTTP Request após o gatilho da mensagem. Clique em "Import cURL" e cole o campo curl_example do arquivo bot-integration-config.json.',
          'Passo 2 (Conferir URL e método): Confirme Method: GET e a URL https://<seu-servidor>/api/v1/services/<seu-slug>.',
          'Passo 3 (Cabeçalho de autenticação): Ative Send Headers e adicione Name: x-api-key com sua chave sl_core_... (ou salve em Header Auth Credential no n8n).',
          'Passo 4 (Parâmetros dinâmicos): Ative Send Query Parameters, adicione Name: q com a expressão do texto do cliente (ex.: {{ $json.message.text }}) e Name: limit igual a 5.',
          'Passo 5 (Testar e mapear cartões): Clique em "Execute step". O n8n exibirá o array productos. No nó seguinte de WhatsApp ou Telegram, use {{ $json.productos[0].imagen_url }} como imagem e combine {{ $json.productos[0].nombre }} com {{ $json.productos[0].descripcion }} na legenda (ou use Split Out em productos para enviar vários cartões).',
          'Opção B — Ferramenta no n8n AI Agent: conecte um HTTP Request Tool ao AI Agent permitindo que o modelo preencha q, categoria e subcategoria, e cole bot-system-prompt.txt no System Message.',
        ],
      },
      {
        id: 'implementacao-make',
        number: '03',
        title: 'Implementação passo a passo no Make (cenários visuais)',
        paragraphs: [
          'No Make (antigo Integromat), a conexão leva menos de três minutos com o módulo nativo HTTP -> Make a request, sem código e com detecção automática dos campos.',
        ],
        bullets: [
          'Passo 1 (Gatilho do canal): Inicie o cenário com WhatsApp Business Cloud, Telegram Bot -> Watch Updates, Instagram ou Custom Webhook.',
          'Passo 2 (Módulo HTTP): Adicione HTTP -> Make a request, cole a URL exata do serviço BotVex API e selecione Method: GET.',
          'Passo 3 (Cabeçalho x-api-key): Em Headers, adicione Name: x-api-key com sua chave sl_core_....',
          'Passo 4 (Query String): Em Query String, adicione Name: q mapeando o texto enviado pelo cliente no passo 1 e Name: limit com valor 5.',
          'Passo 5 (Ativar Parse response — passo essencial): Marque "Parse response: Yes" para o Make transformar o JSON da BotVex API em variáveis visuais prontas para arrastar.',
          'Passo 6 (Testar e enviar): Clique com o botão direito no módulo HTTP -> "Run this module only" com um termo de teste em q. Depois conecte Flow Control -> Iterator em productos[] (ou use productos[1]) e arraste imagen_url, nombre e descripcion para o módulo de envio do WhatsApp, Instagram ou Telegram.',
        ],
      },
      {
        id: 'implementacao-manychat',
        number: '04',
        title: 'Implementação passo a passo no ManyChat (External Request)',
        paragraphs: [
          'O ManyChat conecta WhatsApp, Instagram DM, Messenger e Telegram à BotVex API usando a ação nativa External Request dentro do construtor visual de fluxos.',
        ],
        bullets: [
          'Passo 1 (Capturar a busca): No fluxo do ManyChat, use um bloco User Input perguntando o que o cliente procura e salve em um Custom User Field (por exemplo: ultima_busca).',
          'Passo 2 (Adicionar External Request): Adicione Action -> External Request, escolha Request Type: GET e informe a URL https://<seu-servidor>/api/v1/services/<seu-slug>?q={{ultima_busca}}&limit=3.',
          'Passo 3 (Cabeçalho de autenticação): Na aba Headers, adicione Key: x-api-key com sua chave sl_core_... (e opcionalmente Accept: application/json).',
          'Passo 4 (Testar e mapear JSONPath): Clique em "Test the Request" com um termo salvo em ultima_busca. Ao receber 200 OK, abra Response Mapping e mapeie $.productos[0].nombre -> produto_1_nome, $.productos[0].descripcion -> produto_1_desc e $.productos[0].imagen_url -> produto_1_imagen (repita com [1] e [2] para galerias).',
          'Passo 5 (Exibir no chat): Adicione um bloco Image ou Gallery, insira {{produto_1_imagen}} na URL da imagem e exiba {{produto_1_nome}} e {{produto_1_desc}}.',
        ],
      },
      {
        id: 'outras-plataformas-no-code',
        number: '05',
        title: 'Construtores com OpenAPI direto e outras plataformas No-Code',
        paragraphs: [
          'Além de n8n, Make e ManyChat, qualquer ferramenta compatível com OpenAPI 3.1.0 ou chamadas REST padrão integra-se em minutos com os arquivos do pacote ZIP.',
        ],
        table: {
          headers: ['Plataforma', 'Arquivo usado', 'Configuração principal', 'Uso ideal'],
          rows: [
            {
              category: 'ChatGPT Actions / OpenAI / Dify / Flowise',
              collectedData: 'openapi-botvex-api.json + bot-system-prompt.txt',
              processor: 'Importar o JSON completo em Actions/Tools, escolher API Key (Custom Header: x-api-key) e colar o prompt',
              retention: 'Agentes de IA autônomos',
            },
            {
              category: 'Voiceflow e Botpress',
              collectedData: 'bot-integration-config.json / OpenAPI',
              processor: 'Etapa API Call (GET) com q dinâmico, salvar productos[] e montar cartões Carousel com imagen_url',
              retention: 'Chatbots web e omnichannel',
            },
            {
              category: 'Zapier (Webhooks)',
              collectedData: 'bot-integration-config.json',
              processor: 'Webhooks by Zapier -> Custom Request (GET), header x-api-key e mapeamento de productos',
              retention: 'Automações de CRM e vendas',
            },
            {
              category: 'n8n / Make / ManyChat',
              collectedData: 'bot-integration-config.json',
              processor: 'HTTP Request / Make a request / External Request com q dinâmico e link WebP pronto em imagen_url',
              retention: 'WhatsApp, Instagram e Telegram',
            },
          ],
        },
      },
      {
        id: 'empresas-tradicionais',
        number: '06',
        title: 'Como uma empresa tradicional implementa (Arquitetura oficial)',
        paragraphs: [
          'Quando uma empresa média ou grande integra a BotVex API com equipe própria de engenharia (Node.js, Python, Java, Go, .NET ou PHP), a implementação segue padrões formais de contrato de API, gestão segura de segredos, geração de código tipado e governança de tráfego.',
          'O mesmo arquivo openapi-botvex-api.json que acelera fluxos No-Code atua como contrato técnico único entre backend, frontend, QA e segurança corporativa.',
        ],
        bullets: [
          '1. Validação em Swagger UI, Postman ou Insomnia: o time importa openapi-botvex-api.json para testar filtros, paginação e respostas (200, 401, 429) antes de escrever código.',
          '2. Geração automática de SDK tipado: com openapi-typescript ou openapi-generator, geram clientes e interfaces oficiais (SearchLinkCoreResponse, SearchLinkCoreProduct) sem digitar modelos manualmente.',
          '3. Padrão Backend-for-Frontend (BFF) e cofre de segredos: em produção corporativa a chave sl_core_... nunca fica no navegador ou app móvel; fica em variáveis de ambiente ou gestores de segredo (AWS Secrets Manager, GCP Secret Manager, Vault) para chamadas servidor a servidor.',
          '4. Segurança criptográfica e limites de tráfego: a equipe ativa Segurança rápida em Tráfego para exigir X-SearchLink-Signature (segredo fixo em GET ou assinatura HMAC-SHA256 com timestamp em POST) e define limites por minuto/hora/dia.',
          '5. Escala com Modo Agência e cache: empresas com infraestrutura própria integram o Modo Agência com webhooks assinados e cache curto (30–120s por consulta q) para reduzir latência e consumo de cota.',
        ],
        table: {
          headers: ['Fase corporativa', 'Ferramenta padrão', 'Recurso da BotVex API', 'Controle aplicado'],
          rows: [
            {
              category: 'Contrato e QA',
              collectedData: 'Postman / Swagger UI / Insomnia',
              processor: 'openapi-botvex-api.json (OpenAPI 3.1.0)',
              retention: 'Validação de contrato e status',
            },
            {
              category: 'Geração de SDK',
              collectedData: 'openapi-typescript / openapi-generator',
              processor: 'operationId: searchCatalogProducts',
              retention: 'Tipagem estrita no backend',
            },
            {
              category: 'Segurança em produção',
              collectedData: 'Vault / Secrets Manager / BFF',
              processor: 'x-api-key + X-SearchLink-Signature (HMAC-SHA256)',
              retention: 'Zero exposição no cliente',
            },
            {
              category: 'Operação e escala',
              collectedData: 'Telemetria e servidor próprio',
              processor: 'Documentação de tráfego + Modo Agência',
              retention: 'Limites, cache e webhooks',
            },
          ],
        },
      },
      {
        id: 'erros-boas-praticas-e-referencias',
        number: '07',
        title: 'Tratamento de erros, boas práticas e documentação vinculada',
        paragraphs: [
          'Tanto em fluxos No-Code quanto em backends tradicionais, um bot em produção deve tratar buscas vazias e limites temporários com elegância.',
          'Se retornar 401 Unauthorized, confira o cabeçalho x-api-key ou se a chave foi regenerada. Se retornar 403 Forbidden, verifique em Organização se o serviço está ativo e cumpre as regras de Segurança rápida. Se retornar 429 Too Many Requests, aplique espera exponencial e ajuste os limites conforme nossa Documentação de tráfego.',
        ],
        bullets: [
          'Verifique buscas sem retorno: cheque se total_productos é igual a 0 antes de tentar enviar imagem no ManyChat, Make ou n8n, respondendo com uma sugestão amigável ao cliente.',
          'Use limit reduzido em chats: enviar ?limit=3 ou ?limit=5 mantém o WhatsApp, Instagram e Telegram rápidos e organizados.',
          'Prefira envio pelo armazenamento local: consulte Extração de catálogo para garantir a maior precisão visual possível.',
          'Documentações relacionadas: Documentação de tráfego, Modo Agência, O que considerar no Modo Agência, Documentação de assinaturas, Termos e condições e Search Link Core — Empresa oficial.',
        ],
      },
    ],
    footerNote:
      'BotVex API · Manual oficial de implementação No-Code (n8n, Make, ManyChat) e Arquitetura Empresarial. Operado oficialmente pela Search Link Core.',
  },
};
