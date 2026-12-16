import type { SupportedLocale } from '../lib/i18n';
import type { LegalDocId } from '../components/LegalDocumentPage';

export const SUPPORT_EMAIL = 'support@botvexapi.com';
export const REPORT_EMAIL = 'report@botvexapi.com';

export type SupportTopicCategory =
  | 'account'
  | 'billing'
  | 'api'
  | 'reports'
  | 'suggestions';

export interface ContactSupportTopic {
  id: string;
  number: string;
  category: SupportTopicCategory;
  title: string;
  summary: string;
  details: string[];
  checklist: string[];
  relatedDocId?: LegalDocId;
  relatedDocLabel?: string;
  emailRecipient?: 'support' | 'report';
  emailSubject: string;
  emailBodyTemplate: string;
}

export interface ContactSupportLocaleCopy {
  documentTitle: string;
  documentSubtitle: string;
  backLabel: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  clearSearchLabel: string;
  emptyStateTitle: string;
  emptyStateDescription: string;
  resetFiltersLabel: string;
  allCategoriesLabel: string;
  categoryLabels: Record<SupportTopicCategory, string>;
  whatToCheckLabel: string;
  emailCtaLabel: string;
  copyEmailLabel: string;
  copiedEmailLabel: string;
  directEmailHeading: string;
  directEmailNote: string;
  generalSubject: string;
  generalBody: string;
  reportGeneralSubject: string;
  reportGeneralBody: string;
  generalButtonLabel: string;
  responseExpectationLabel: string;
  topics: ContactSupportTopic[];
}

export const CONTACT_SUPPORT_CONTENT: Record<
  SupportedLocale,
  ContactSupportLocaleCopy
> = {
  es: {
    documentTitle: 'Contáctanos y centro de ayuda',
    documentSubtitle:
      'Selecciona la situación que mejor describe lo que ocurrió o lo que necesitas consultar. Cada caso incluye qué revisar primero y un enlace directo a support@botvexapi.com o, en casos de denuncias, a report@botvexapi.com.',
    backLabel: 'Cerrar',
    searchPlaceholder: 'Buscar problema, duda o palabra clave...',
    searchAriaLabel: 'Buscar situación o problema',
    clearSearchLabel: 'Limpiar búsqueda',
    emptyStateTitle: 'No encontramos coincidencias para esa búsqueda',
    emptyStateDescription:
      'Prueba con otra palabra o escríbenos directamente a support@botvexapi.com o report@botvexapi.com contando tu caso.',
    resetFiltersLabel: 'Ver los 22 casos',
    allCategoriesLabel: 'Todas (22)',
    categoryLabels: {
      account: 'Cuenta y acceso',
      billing: 'Pagos y planes',
      api: 'API, extracción e IA',
      reports: 'Denuncias',
      suggestions: 'Sugerencias y datos',
    },
    whatToCheckLabel: 'Qué tener en cuenta y qué enviarnos',
    emailCtaLabel: 'Escribir a support@botvexapi.com',
    copyEmailLabel: 'Copiar correo',
    copiedEmailLabel: 'Copiado',
    directEmailHeading: '¿Tu caso es diferente o prefieres escribir directo?',
    directEmailNote:
      'Atendemos soporte técnico, cuentas y facturación en support@botvexapi.com, y denuncias de derechos de autor o identidad en report@botvexapi.com.',
    generalSubject: '[BotVex API] Consulta general de soporte',
    generalBody:
      'Hola equipo de BotVex API,\n\nCorreo de mi cuenta: \nMotivo de mi consulta: \nDetalles adicionales: \n',
    reportGeneralSubject: '[BotVex API · Denuncia] Reporte formal de infracción',
    reportGeneralBody:
      'Hola equipo de Cumplimiento y Denuncias de BotVex API,\n\nMotivo de la denuncia (derechos de autor / suplantación de identidad o rostro): \nURL, slug o imagen afectada: \nPruebas o detalles verificables: \n',
    generalButtonLabel: 'Enviar correo general',
    responseExpectationLabel: 'Canales oficiales: support@botvexapi.com · report@botvexapi.com',
    topics: [
      {
        id: 'acceso-cuenta-google',
        number: '01',
        category: 'account',
        title: 'No pude acceder a mi cuenta con Google',
        summary:
          'El inicio de sesión se queda cargando, abre otra cuenta o bloquea la ventana emergente.',
        details: [
          'Si usas navegador integrado dentro de apps (como WhatsApp o Instagram), abre botvexapi.com directamente en Chrome, Safari o Edge para que Google permita completar la sesión.',
          'Verifica si tienes bloqueadores de ventanas emergentes o cookies de terceros restringidas en modo incógnito, y confirma con qué correo de Google te registraste originalmente.',
        ],
        checklist: [
          'Indícanos el correo de Google con el que intentas entrar.',
          'Cuéntanos si aparece algún mensaje de error o si la ventana vuelve al inicio.',
          'Menciona si ocurre desde computador o teléfono y qué navegador usas.',
        ],
        emailSubject: '[BotVex API] No puedo acceder a mi cuenta',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nTengo problemas para iniciar sesión en mi cuenta.\nCorreo de Google afectado: \nNavegador y dispositivo: \nQué ocurre exactamente al intentar entrar: \n',
      },
      {
        id: 'eliminar-cuenta-plataforma',
        number: '02',
        category: 'account',
        title: 'No pude eliminar mi cuenta de la plataforma',
        summary:
          'Intentaste borrar tu perfil desde Ajustes avanzados pero el proceso falló o no finalizó.',
        details: [
          'Cuando eliminas una cuenta desde Cuenta de Google → Ajustes avanzados, el sistema cancela cualquier suscripción paga activa y borra tus servicios, llaves e imágenes asociadas.',
          'Si el navegador perdió conexión a mitad del proceso o recibiste un error al confirmar, podemos verificar el estado real de tu perfil y completar la eliminación de forma segura.',
        ],
        checklist: [
          'Escribe desde el mismo correo de la cuenta que deseas eliminar.',
          'Adjunta o copia el mensaje de error si apareció alguno en pantalla.',
        ],
        relatedDocId: 'privacy',
        relatedDocLabel: 'Políticas de privacidad y uso',
        emailSubject: '[BotVex API] Ayuda para eliminar mi cuenta',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nIntenté eliminar mi cuenta desde Ajustes avanzados y no se completó.\nCorreo de la cuenta a eliminar: \nMensaje mostrado (si hubo alguno): \n',
      },
      {
        id: 'datos-o-servicios-desaparecidos',
        number: '03',
        category: 'account',
        title: 'Se borraron o no aparecen los datos y servicios de mi cuenta',
        summary:
          'Entraste a tu espacio y no ves los catálogos, imágenes o endpoints que habías creado.',
        details: [
          'En la gran mayoría de los casos esto sucede al iniciar sesión con un correo de Google distinto al habitual (por ejemplo, una cuenta personal en lugar de la de trabajo).',
          'Si estás seguro de haber entrado con el mismo correo y aun así faltan servicios o imágenes guardadas, escríbenos de inmediato para auditar los registros de tu organización.',
        ],
        checklist: [
          'Correo exacto donde estaban creados los servicios.',
          'Nombre o slug del servicio o URL que ya no visualizas.',
          'Fecha aproximada en la que los viste por última vez.',
        ],
        emailSubject: '[BotVex API] No aparecen los datos de mi cuenta',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nNo encuentro los servicios o imágenes que tenía en mi cuenta.\nCorreo exacto de la cuenta: \nNombre o slug del servicio faltante: \nÚltima fecha en que lo vi activo: \n',
      },
      {
        id: 'validar-o-completar-pago',
        number: '04',
        category: 'billing',
        title: 'No pude validar o completar mi pago',
        summary:
          'La pasarela rechazó tu tarjeta, falló la verificación 3D Secure / Google Pay o marcó error.',
        details: [
          'Los pagos se procesan mediante nuestro Merchant of Record autorizado. Algunos bancos en Latinoamérica requieren habilitar compras internacionales en USD o autorizar el cobro desde la app bancaria.',
          'Si el formulario mostró un mensaje de error técnico o el botón de pago no avanzó en tu navegador o plan, cuéntanos exactamente qué plan elegiste para revisarlo enseguida.',
        ],
        checklist: [
          'Correo de tu cuenta en BotVex API y plan que intentabas adquirir.',
          'Método utilizado (tarjeta Visa/Mastercard, Google Pay, etc.) y mensaje mostrado.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Documentación de pagos y clientes',
        emailSubject: '[BotVex API] Error al intentar validar mi pago',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nNo logré completar el pago de un plan.\nCorreo de mi cuenta: \nPlan seleccionado: \nMedio de pago y mensaje de error: \n',
      },
      {
        id: 'pago-confirmado-plan-sigue-gratuito',
        number: '05',
        category: 'billing',
        title: 'Ya pagué mi plan pero mi cuenta sigue apareciendo en Gratuito',
        summary:
          'El banco realizó el débito o recibiste el comprobante, pero los límites no se desbloquearon.',
        details: [
          'Al finalizar un pago exitoso, nuestra pasarela envía una confirmación automática que actualiza tu plan al instante. Cierra sesión y vuelve a entrar o recarga /planes para refrescar tu estado.',
          'Si tras unos minutos tu cuenta continúa en Plan Gratuito, envíanos el correo o número de orden de tu recibo para sincronizar tu suscripción manualmente.',
        ],
        checklist: [
          'Correo de tu cuenta en BotVex API.',
          'ID de orden o captura/datos del recibo recibido por correo.',
          'Plan adquirido (Plus, Plus+, Pro o Pro+).',
        ],
        relatedDocId: 'subscriptions',
        relatedDocLabel: 'Documentación de suscripciones',
        emailSubject: '[BotVex API] Pagué mi plan pero sigo en Gratuito',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nRealicé el pago pero mi cuenta aún muestra Plan Gratuito.\nCorreo de mi cuenta: \nPlan pagado: \nID de recibo o transacción: \n',
      },
      {
        id: 'inconveniente-cobro-y-devolucion',
        number: '06',
        category: 'billing',
        title: 'Inconveniente con un cobro o solicitud de devolución',
        summary:
          'Necesitas revisar un cargo elegible para devolución o asistencia con una compra reciente.',
        details: [
          'Recuerda que puedes gestionar devoluciones elegibles desde el enlace incluido en tu recibo oficial o consultarnos según nuestras Políticas de reembolso (derecho de desistimiento de 14 días en compra inicial o fallas técnicas verificables).',
          'Siempre es nuestro Merchant of Record quien ejecuta el abono de vuelta hacia el medio de pago original en un plazo habitual de 3 a 5 días hábiles.',
        ],
        checklist: [
          'Correo de la cuenta con la que pagaste.',
          'Número de pedido / factura o fecha exacta del cobro.',
          'Motivo breve del inconveniente para revisarlo prioritariamente.',
        ],
        relatedDocId: 'refund',
        relatedDocLabel: 'Políticas de reembolso',
        emailSubject: '[BotVex API] Revisión de cobro / devolución',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nNecesito revisar un cobro reciente en mi cuenta.\nCorreo de mi cuenta: \nID de orden o fecha del cobro: \nMotivo de la solicitud: \n',
      },
      {
        id: 'cobro-duplicado-o-renovacion',
        number: '07',
        category: 'billing',
        title: 'Cobro duplicado o renovación mensual inesperada',
        summary:
          'Viste dos cargos seguidos en tu tarjeta o se renovó una suscripción que creías cancelada.',
        details: [
          'A veces un primer intento fallido aparece temporalmente como retención bancaria pendiente y desaparece solo, o puede haberse generado una segunda orden si se abrió otro checkout.',
          'Escríbenos con los comprobantes para verificar si existe un cargo duplicado real y resolverlo sin que tengas que abrir una disputa bancaria.',
        ],
        checklist: [
          'Correo de tu cuenta y las dos fechas/montos reflejados en tu extracto.',
          'ID de las facturas si llegaron a tu bandeja de entrada.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Documentación de pagos y clientes',
        emailSubject: '[BotVex API] Reporte de cobro duplicado o renovación',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nDetecté un cobro duplicado o renovación que no esperaba.\nCorreo de mi cuenta: \nFechas y montos de los cargos: \nIDs de recibo (si los tengo): \n',
      },
      {
        id: 'no-encuentro-facturas-o-cancelacion',
        number: '08',
        category: 'billing',
        title: 'No encuentro mis facturas ni el botón para cancelar la renovación',
        summary:
          'Borraste el correo del recibo o no logras abrir el portal de facturación del cliente.',
        details: [
          'Dentro de tu menú de Cuenta → Planes puedes consultar tu estado de facturación y abrir el portal de gestión del cliente para descargar recibos fiscales o cancelar futuras renovaciones en 1 clic.',
          'Si ya no encuentras el enlace en tu correo o el portal no abre, podemos reenviarte el acceso o ayudarte a confirmar que la cancelación quedó programada.',
        ],
        checklist: [
          'Correo exacto registrado en tu cuenta de BotVex API.',
          'Indícanos si necesitas descargar una factura o detener la próxima renovación.',
        ],
        emailSubject: '[BotVex API] Acceso a facturas o cancelación de renovación',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nNecesito ayuda para ubicar mis facturas o cancelar mi renovación.\nCorreo de mi cuenta: \nQué necesito (factura / cancelar renovación): \n',
      },
      {
        id: 'cambio-de-plan-y-limites-al-bajar',
        number: '09',
        category: 'billing',
        title: 'Dudas al subir o bajar de plan y sobre servicios ya creados',
        summary:
          'Cambiaste de plan a mitad de mes, volviste a Gratuito o ves bloqueadas nuevas cargas por excedente.',
        details: [
          'Al subir de plan obtienes los límites nuevos de inmediato; al bajar de plan antes del corte, conservas el plan alto hasta el final del mes ya pagado. Tus servicios creados nunca se borran, pero si superan el cupo de tu plan actual no podrás crear nuevos hasta liberar espacio o reactivar un plan acorde.',
          'Si notaste un cálculo extraño en tus cupos tras cambiar de nivel, cuéntanos para revisarlo.',
        ],
        checklist: [
          'Correo de tu cuenta, plan anterior y plan actual.',
          'Qué límite te aparece bloqueado (imágenes, servicios o ediciones).',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Documentación de pagos y clientes',
        emailSubject: '[BotVex API] Consulta sobre cambio de plan o cupos',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nTengo una consulta sobre un cambio de plan y mis cupos actuales.\nCorreo de mi cuenta: \nPlan anterior y plan actual: \nDetalle del inconveniente: \n',
      },
      {
        id: 'error-401-api-key',
        number: '10',
        category: 'api',
        title: 'Mi endpoint devuelve error 401 (API Key inválida o no autorizada)',
        summary:
          'Tu bot, n8n o servidor recibe HTTP 401 Unauthorized al consultar el catálogo.',
        details: [
          'Comprueba que estés enviando la cabecera exacta x-api-key (o Authorization: Bearer) con la llave vigente de tu organización, sin espacios ni comillas extra al inicio o final.',
          'Recuerda que si rotaste tu API Key desde Organización → Ver API, la llave anterior deja de funcionar de inmediato en todas las integraciones.',
        ],
        checklist: [
          'Slug del servicio que estás consultando (nunca envíes tu API Key secreta completa, solo los últimos 4 caracteres si hace falta).',
          'Herramienta desde la que llamas al endpoint (n8n, Make, curl, código propio).',
        ],
        relatedDocId: 'implementation-guide',
        relatedDocLabel: 'Manual de implementación',
        emailSubject: '[BotVex API] Error 401 al consultar mi endpoint',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nMi endpoint está devolviendo error 401.\nCorreo de mi cuenta: \nSlug o URL del servicio: \nHerramienta (n8n / Make / código): \n',
      },
      {
        id: 'error-403-servicio-pausado-o-hmac',
        number: '11',
        category: 'api',
        title: 'Mi endpoint devuelve error 403 (servicio suspendido o bloqueado)',
        summary:
          'Las peticiones reciben 403 Forbidden aunque la API Key sea correcta.',
        details: [
          'Un 403 suele ocurrir cuando el servicio fue pausado manualmente en Tráfico → Suspender, cuando existe una regla de bloqueo por IP o cuando activaste Seguridad rápida (firma HMAC-SHA256) y las cabeceras de firma no coinciden.',
          'Si revisaste esas opciones en Organización y el bloqueo persiste por error, envíanos el slug del servicio para verificarlo.',
        ],
        checklist: [
          'Correo de tu cuenta y slug del servicio afectado.',
          'Confirma si tienes activa la función Seguridad rápida (HMAC) o Suspender.',
        ],
        relatedDocId: 'traffic',
        relatedDocLabel: 'Documentación de tráfico',
        emailSubject: '[BotVex API] Error 403 en servicio activo',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nRecibo un error 403 en un servicio que debería estar activo.\nCorreo de mi cuenta: \nSlug del servicio: \nTengo HMAC o filtros activos (sí/no): \n',
      },
      {
        id: 'error-429-trafico-y-antirafagas',
        number: '12',
        category: 'api',
        title: 'Mi endpoint devuelve error 429 (límite de tráfico o anti-ráfagas)',
        summary:
          'El sistema está rechazando peticiones por exceso por segundo, minuto, hora, día o mes.',
        details: [
          'Por seguridad para que nunca tengas cargos sorpresa por excedentes, BotVex API detiene peticiones con HTTP 429 cuando alcanzas el límite de tu plan o disparas muchas peticiones simultáneas en menos de 1 a 3 segundos (Bloqueo anti-ráfagas).',
          'Revisa la sección Tráfico de tu servicio para ver qué umbral se alcanzó y considera añadir pausas entre llamadas o escalar a un plan con mayor tolerancia de ráfagas.',
        ],
        checklist: [
          'Correo de tu cuenta, plan actual y slug del servicio.',
          'Aproximado de cuántas peticiones por segundo o minuto envía tu bot.',
        ],
        relatedDocId: 'traffic',
        relatedDocLabel: 'Documentación de tráfico',
        emailSubject: '[BotVex API] Dudas sobre error 429 y límites de tráfico',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nEstoy recibiendo respuestas 429 en mi integración.\nCorreo de mi cuenta: \nSlug del servicio y plan actual: \nFlujo aproximado de peticiones: \n',
      },
      {
        id: 'fallo-extraccion-url-tienda',
        number: '13',
        category: 'api',
        title: 'La extracción por URL falló, se quedó pausada o trajo pocas fotos',
        summary:
          'Pegaste el enlace de una tienda y no encontró productos o fue bloqueado por el sitio destino.',
        details: [
          'Algunas tiendas usan protecciones anti-bot muy estrictas o cargan su catálogo de forma dinámica y bloquean rastreadores externos. En esos casos recomendamos subir tus fotos locales desde el botón de Subida (opción principal) para garantizar el 100% de tus productos.',
          'Si un trabajo quedó atascado o crees que la URL pública debería ser compatible, compártenos el enlace para revisarlo.',
        ],
        checklist: [
          'Correo de tu cuenta y URL pública exacta que intentaste extraer.',
          'Qué mensaje mostró el progreso (bloqueado, vacío o interrumpido).',
        ],
        relatedDocId: 'catalog-extraction',
        relatedDocLabel: 'Extracción de catálogos',
        emailSubject: '[BotVex API] Problema al extraer catálogo desde URL',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nTuve un inconveniente extrayendo un catálogo desde su URL.\nCorreo de mi cuenta: \nURL de la tienda probada: \nQué resultado o error mostró: \n',
      },
      {
        id: 'problema-edicion-imagenes-ia',
        number: '14',
        category: 'api',
        title: 'Falló una edición de imagen con IA o el resultado salió defectuoso',
        summary:
          'Intentaste mejorar una fotografía en Organización → Edición y dio error o consumió cupo sin aplicar.',
        details: [
          'Cuando una edición falla antes de guardarse, el sistema intenta reembolsar tu crédito diario/mensual automáticamente. Si ves que se descontó un intento sin actualizar la imagen o la foto nueva no cargó en tu URL pública, avísanos.',
        ],
        checklist: [
          'Correo de tu cuenta y slug del servicio donde editaste la imagen.',
          'Nombre o posición aproximada del producto editado.',
        ],
        relatedDocId: 'image-edit',
        relatedDocLabel: 'Documentación de ediciones de imágenes',
        emailSubject: '[BotVex API] Incidencia con edición de imagen IA',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nTuve un problema al editar una imagen con IA.\nCorreo de mi cuenta: \nSlug del servicio: \nDescripción del fallo: \n',
      },
      {
        id: 'integracion-n8n-make-whatsapp',
        number: '15',
        category: 'api',
        title: 'No logro conectar mi API con n8n, Make, ManyChat, WhatsApp o GPT',
        summary:
          'Las tarjetas no muestran imagen, el esquema OpenAPI da error o no sabes mapear el JSON.',
        details: [
          'Nuestro Manual de implementación incluye el esquema OpenAPI 3.1.0 listo para importar y ejemplos para enviar el campo imagen_url como imagen real en WhatsApp, Instagram, Telegram, n8n y Make.',
          'Si ya seguiste la guía y tu flujo aún devuelve vacío o error de formato, envíanos en qué plataforma integras y qué respuesta obtienes.',
        ],
        checklist: [
          'Plataforma (n8n, Make, ManyChat, Botpress, Custom GPT, código propio).',
          'Mensaje de error exacto o fragmento de respuesta (sin incluir tu API Key secreta).',
        ],
        relatedDocId: 'implementation-guide',
        relatedDocLabel: 'Manual de implementación',
        emailSubject: '[BotVex API] Ayuda técnica de integración (n8n / Make / Bot)',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nNecesito orientación para conectar mi endpoint.\nCorreo de mi cuenta: \nPlataforma que uso (n8n, Make, ManyChat, etc.): \nError o duda puntual: \n',
      },
      {
        id: 'modo-agencia-conecta-servidor-hmac',
        number: '16',
        category: 'api',
        title: 'Fallo en Conecta tu servidor o validación de firma en Modo Agencia',
        summary:
          'Tu servidor externo no recibe webhooks o rechaza la firma X-SearchLink-Signature.',
        details: [
          'Asegúrate de usar el cuerpo RAW en texto sin re-serializar el JSON antes de calcular el HMAC-SHA256 y de que tu servidor responda HTTP 2xx en menos de unos segundos.',
          'Recuerda que Conecta tu servidor requiere un plan Plus o superior activo.',
        ],
        checklist: [
          'Correo de tu cuenta y código HTTP que responde tu servidor (401, 500, timeout).',
          'Lenguaje o framework de tu backend (Node, Python, n8n webhook, etc.).',
        ],
        relatedDocId: 'agency-guide',
        relatedDocLabel: 'Cosas a tener en cuenta en Modo Agencia',
        emailSubject: '[BotVex API] Problema con Conecta tu servidor / Webhook HMAC',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nTengo problemas sincronizando un servidor externo.\nCorreo de mi cuenta: \nBackend / receptor utilizado: \nError o respuesta observada: \n',
      },
      {
        id: 'banco-publico-imagenes-espera',
        number: '17',
        category: 'api',
        title: 'El banco público de imágenes no carga, falla el captcha o pide espera',
        summary:
          'El buscador de fotos de estudio muestra enfriamiento o no guarda la imagen en tu lote.',
        details: [
          'En Plan Gratuito existe un tiempo de espera de 3 minutos entre búsquedas públicas para proteger la velocidad del sistema. Si usas bloqueadores agresivos que impiden cargar Cloudflare Turnstile, desactívalos brevemente en botvexapi.com.',
        ],
        checklist: [
          'Correo de tu cuenta (o si navegas como invitado) y navegador utilizado.',
          'Qué mensaje exacto aparece debajo de la barra de búsqueda.',
        ],
        emailSubject: '[BotVex API] Problema con el banco público de imágenes',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nEl banco público de imágenes no me permite buscar o guardar.\nCorreo de mi cuenta: \nNavegador utilizado: \nMensaje mostrado: \n',
      },
      {
        id: 'denuncia-identidad-o-rostro',
        number: '18',
        category: 'reports',
        title: 'Denuncia por uso de tu identidad o tu rostro sin autorización',
        summary:
          'Alguien utilizó tu rostro, identidad personal o retrato falsificado dentro de un catálogo o imagen.',
        details: [
          'En BotVex API repudiamos de forma absoluta la falsificación de rostros y cualquier uso no autorizado de la identidad de una persona. Mantenemos cero tolerancia frente a este tipo de denuncias.',
          'Toda cuenta denunciada con evidencia verificada entra de inmediato en etapa de revisión. Si se comprueba la falsificación o el uso indebido de tu rostro o identidad, no habrá apelaciones ni forma alguna de reactivar la cuenta: queda bloqueada en revisión y se elimina de manera definitiva junto con todo su contenido.',
        ],
        checklist: [
          'URL exacta, slug del servicio o enlace donde aparece tu rostro o identidad.',
          'Evidencia clara o enlace verificable que acredite tu identidad y la falsificación o falta de permiso.',
          'Envía la denuncia directamente a report@botvexapi.com para revisión prioritaria.',
        ],
        relatedDocId: 'content',
        relatedDocLabel: 'Políticas de contenido',
        emailRecipient: 'report',
        emailSubject: '[BotVex API · Denuncia] Uso no autorizado de rostro o identidad',
        emailBodyTemplate:
          'Hola equipo de Denuncias de BotVex API,\n\nPresento una denuncia formal por uso no autorizado o falsificación de rostro/identidad.\nURL o slug del catálogo implicado: \nEnlace o detalle de la imagen afectada: \nPruebas de identidad / explicación del caso: \n',
      },
      {
        id: 'denuncia-derechos-de-autor-imagenes',
        number: '19',
        category: 'reports',
        title: 'Denuncia por derechos de autor o uso de tus imágenes sin permiso (DMCA)',
        summary:
          'Un usuario o catálogo extrajo, copió o publicó tus fotografías, marcas o productos sin autorización.',
        details: [
          'Mantenemos cero tolerancia frente al robo de catálogos y la infracción intencional de derechos de autor. Si alguien utilizó tus imágenes sin permiso, atendemos tu denuncia con prioridad.',
          'Una vez recibida y verificada la denuncia, la cuenta implicada entra en etapa de revisión; si se comprueba la apropiación fraudulenta o reincidente, no habrá apelaciones ni reactivación posible y la cuenta será eliminada definitivamente tras retirar los archivos.',
        ],
        checklist: [
          'URL específica o identificador del catálogo denunciado en BotVex API.',
          'Acreditación de titularidad (sitio oficial de la marca, registro o pruebas de autoría original).',
          'Declaración breve confirmando que el uso denunciado no cuenta con autorización.',
        ],
        relatedDocId: 'liability',
        relatedDocLabel: 'Propiedad intelectual y responsabilidad',
        emailRecipient: 'report',
        emailSubject: '[BotVex API · Denuncia DMCA] Uso de imágenes sin permiso',
        emailBodyTemplate:
          'Hola equipo de Denuncias de BotVex API,\n\nPresento una denuncia por uso no autorizado de imágenes / derechos de autor (DMCA).\nURL o catálogo denunciado: \nURL original de mi tienda o material propio: \nAcreditación de titularidad y detalle: \n',
      },
      {
        id: 'privacidad-datos-personales',
        number: '20',
        category: 'suggestions',
        title: 'Privacidad, rectificación o eliminación de datos personales',
        summary:
          'Quieres ejercer derechos sobre tus datos personales, acceso, rectificación o borrado.',
        details: [
          'Atendemos solicitudes de privacidad, rectificación de información y supresión definitiva de datos personales conforme a nuestras Políticas de privacidad y uso vigentes.',
        ],
        checklist: [
          'Correo de tu cuenta o contacto afectado.',
          'Explicación clara de la solicitud sobre tus datos.',
        ],
        relatedDocId: 'privacy',
        relatedDocLabel: 'Políticas de privacidad y uso',
        emailRecipient: 'support',
        emailSubject: '[BotVex API] Solicitud de privacidad y datos personales',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nEscribo por una solicitud sobre privacidad o datos personales.\nCorreo de contacto: \nDetalle de la solicitud: \n',
      },
      {
        id: 'sugerir-nueva-funcion-tecnica',
        number: '21',
        category: 'suggestions',
        title: '¿Pueden agregar esta función? Sugerencias y mejoras técnicas',
        summary:
          'Tienes una idea de nuevo conector, filtro en la API, formato de catálogo o herramienta.',
        details: [
          'Escuchamos directamente a desarrolladores, tiendas y agencias para priorizar lo que construimos cada mes. Cuéntanos qué flujo te ahorraría tiempo o qué integración necesitas en tu proyecto.',
        ],
        checklist: [
          'Describe la función que te gustaría ver en BotVex API.',
          'Cuéntanos brevemente para qué tipo de bot o negocio la usarías.',
        ],
        emailSubject: '[BotVex API] Sugerencia de nueva función',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nMe gustaría proponer una nueva función o mejora:\nQué función necesito: \nCómo la usaría en mi flujo o bot: \n',
      },
      {
        id: 'consulta-comercial-agencia-o-general',
        number: '22',
        category: 'suggestions',
        title: 'Otra consulta técnica, soporte para agencias o alianzas',
        summary:
          'Necesitas alto volumen personalizado, asesoría para múltiples clientes o tienes otra pregunta.',
        details: [
          'Si tu pregunta no encaja en las opciones anteriores o gestionas decenas de catálogos de clientes y necesitas orientación técnica o comercial directa, escríbenos y lo revisamos contigo.',
        ],
        checklist: [
          'Cuéntanos tu caso con el mayor detalle posible.',
          'Indica tu correo de cuenta si ya eres usuario registrado.',
        ],
        relatedDocId: 'company',
        relatedDocLabel: 'Search Link Core — Empresa oficial',
        emailSubject: '[BotVex API] Consulta comercial / soporte general',
        emailBodyTemplate:
          'Hola equipo de BotVex API,\n\nLes escribo por una consulta general o comercial.\nNombre / Empresa: \nCorreo de mi cuenta (si aplica): \nMensaje: \n',
      },
    ],
  },

  en: {
    documentTitle: 'Contact Us & Support Center',
    documentSubtitle:
      'Choose the situation that best matches what happened or what you want to ask. Each topic shows quick checks first and a direct link to email support@botvexapi.com or, for formal abuse reports, report@botvexapi.com.',
    backLabel: 'Close',
    searchPlaceholder: 'Search an issue, question, or keyword...',
    searchAriaLabel: 'Search support topic',
    clearSearchLabel: 'Clear search',
    emptyStateTitle: 'No topics matched your search',
    emptyStateDescription:
      'Try another keyword or email support@botvexapi.com or report@botvexapi.com directly with the details of your case.',
    resetFiltersLabel: 'Show all 22 topics',
    allCategoriesLabel: 'All (22)',
    categoryLabels: {
      account: 'Account & Access',
      billing: 'Billing & Plans',
      api: 'API, Extraction & AI',
      reports: 'Reports',
      suggestions: 'Requests & Data',
    },
    whatToCheckLabel: 'What to check and what to include',
    emailCtaLabel: 'Email support@botvexapi.com',
    copyEmailLabel: 'Copy email',
    copiedEmailLabel: 'Copied',
    directEmailHeading: 'Different question or prefer to write directly?',
    directEmailNote:
      'We handle technical support, account access, and billing at support@botvexapi.com, and copyright or identity abuse reports at report@botvexapi.com.',
    generalSubject: '[BotVex API] General Support Inquiry',
    generalBody:
      'Hello BotVex API team,\n\nAccount email: \nTopic: \nDetails: \n',
    reportGeneralSubject: '[BotVex API · Report] Formal Violation Report',
    reportGeneralBody:
      'Hello BotVex API Trust & Safety team,\n\nReport reason (copyright / unauthorized face or identity use): \nAffected URL, slug, or image: \nVerifiable evidence or details: \n',
    generalButtonLabel: 'Send general email',
    responseExpectationLabel: 'Official channels: support@botvexapi.com · report@botvexapi.com',
    topics: [
      {
        id: 'google-sign-in-issue',
        number: '01',
        category: 'account',
        title: 'Could not sign in to my account with Google',
        summary:
          'Sign-in loops back to home, opens the wrong account, or fails inside an in-app browser.',
        details: [
          'If you opened botvexapi.com inside an in-app browser (such as WhatsApp or Instagram), switch to Chrome, Safari, or Edge so Google OAuth can finish cleanly.',
          'Verify that pop-ups or third-party cookies are not blocked and check which Google email you originally registered with.',
        ],
        checklist: [
          'Share the Google email you are trying to use.',
          'Tell us what error or behavior happens on screen.',
          'Include your device and browser name.',
        ],
        emailSubject: '[BotVex API] Cannot access my account',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI cannot sign in to my account.\nGoogle account email: \nDevice and browser: \nWhat happens when signing in: \n',
      },
      {
        id: 'account-deletion-failed',
        number: '02',
        category: 'account',
        title: 'Could not delete my account from the platform',
        summary:
          'You tried deleting your profile in Advanced Settings and the request failed or timed out.',
        details: [
          'Deleting an account from Google Account → Advanced Settings cancels any active paid subscription and deletes your services, API keys, and stored images.',
          'If your connection dropped or you received an error, write to us from that account email so we can verify and finalize the deletion.',
        ],
        checklist: [
          'Write from the exact email of the account you want removed.',
          'Include any error message shown on screen.',
        ],
        relatedDocId: 'privacy',
        relatedDocLabel: 'Privacy and Usage Policies',
        emailSubject: '[BotVex API] Help deleting my account',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI tried deleting my account in Advanced Settings and it failed.\nAccount email to delete: \nError shown (if any): \n',
      },
      {
        id: 'missing-account-data',
        number: '03',
        category: 'account',
        title: 'Account data, services, or images seem missing',
        summary:
          'You signed in and do not see previously saved catalogs, images, or endpoints.',
        details: [
          'Most often this happens when signing in with a different Google address than the one used to create those services.',
          'If you confirmed the exact email and items are still missing, contact us right away so we can inspect your organization records.',
        ],
        checklist: [
          'Exact Google email where the services were created.',
          'Service name or slug that is missing.',
          'Approximate date you last saw it active.',
        ],
        emailSubject: '[BotVex API] Missing account services or data',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nMy previously saved services or images are not showing up.\nAccount email: \nMissing service name or slug: \nLast date seen: \n',
      },
      {
        id: 'payment-validation-failed',
        number: '04',
        category: 'billing',
        title: 'Could not validate or complete my payment',
        summary:
          'Checkout declined your card, 3D Secure / Google Pay failed, or the form showed an error.',
        details: [
          'Payments run in USD through our authorized Merchant of Record. Some banks require enabling international USD online purchases or approving the charge in your banking app.',
          'If the checkout page returned a technical validation error, let us know which plan you selected.',
        ],
        checklist: [
          'Your BotVex API account email and target plan.',
          'Payment method used and exact error shown.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Customer & Payments Documentation',
        emailSubject: '[BotVex API] Unable to complete or validate payment',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI could not complete payment for a plan.\nAccount email: \nSelected plan: \nPayment method and error message: \n',
      },
      {
        id: 'paid-still-showing-free',
        number: '05',
        category: 'billing',
        title: 'Payment succeeded but my account still shows Free plan',
        summary:
          'You were charged and received a receipt, yet your plan limits have not upgraded.',
        details: [
          'Webhooks usually upgrade your account within seconds. Try refreshing /planes or signing out and back in.',
          'If it still displays Free after a couple of minutes, send us your order ID so we can sync your tier right away.',
        ],
        checklist: [
          'Your BotVex API account email.',
          'Order / receipt ID from your confirmation email.',
          'Purchased plan (Plus, Plus+, Pro, or Pro+).',
        ],
        relatedDocId: 'subscriptions',
        relatedDocLabel: 'Subscriptions documentation',
        emailSubject: '[BotVex API] Paid plan not activated yet',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI completed payment but my account still shows Free.\nAccount email: \nPurchased plan: \nOrder or receipt ID: \n',
      },
      {
        id: 'charge-review-and-refund',
        number: '06',
        category: 'billing',
        title: 'Billing issue or refund inquiry',
        summary:
          'You need assistance reviewing a recent charge or requesting an eligible refund.',
        details: [
          'You can submit eligible refund requests via the link inside your official receipt or write to us under our Refund Policy (14-day initial withdrawal right for consumers or verified technical issues).',
          'All refunds are issued back to your original payment method by our Merchant of Record, typically appearing in 3 to 5 business days.',
        ],
        checklist: [
          'Account email used for the purchase.',
          'Order or invoice ID and charge date.',
          'Brief reason for the request.',
        ],
        relatedDocId: 'refund',
        relatedDocLabel: 'Refund Policy',
        emailSubject: '[BotVex API] Billing review / refund inquiry',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI would like to review a recent charge.\nAccount email: \nOrder ID or charge date: \nReason: \n',
      },
      {
        id: 'duplicate-charge-or-renewal',
        number: '07',
        category: 'billing',
        title: 'Duplicate charge or unexpected subscription renewal',
        summary:
          'You noticed two charges or a monthly renewal you believed was canceled.',
        details: [
          'Temporary pending authorizations from failed attempts usually drop automatically, or two separate checkouts may have occurred.',
          'Contact us with both dates/receipts before filing a bank dispute so we can resolve it quickly.',
        ],
        checklist: [
          'Account email and the two dates/amounts shown.',
          'Receipt IDs if available.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Customer & Payments Documentation',
        emailSubject: '[BotVex API] Duplicate charge or renewal report',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI see a duplicate charge or unexpected renewal.\nAccount email: \nCharge dates and amounts: \nReceipt IDs (if available): \n',
      },
      {
        id: 'missing-invoices-or-cancel-portal',
        number: '08',
        category: 'billing',
        title: 'Cannot find my invoices or subscription cancel button',
        summary:
          'You lost your receipt email or cannot open the customer billing portal.',
        details: [
          'You can open the billing portal from your Account → Plans view to download tax receipts or cancel future renewals anytime.',
          'If the portal does not load or you need a receipt resent, email us.',
        ],
        checklist: [
          'Exact BotVex API account email.',
          'Whether you need an invoice copy or help canceling renewal.',
        ],
        emailSubject: '[BotVex API] Invoice copy or renewal cancellation help',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI need help accessing my invoices or canceling renewal.\nAccount email: \nWhat I need: \n',
      },
      {
        id: 'upgrade-downgrade-quota-questions',
        number: '09',
        category: 'billing',
        title: 'Plan upgrade, downgrade, or locked upload quota questions',
        summary:
          'Questions about mid-cycle plan switches or existing services above Free limits.',
        details: [
          'Upgrades unlock immediately; downgrades take effect at the end of your already-paid billing cycle. Existing services remain readable, though new uploads are paused while over your current tier limit.',
        ],
        checklist: [
          'Account email, previous plan, and current plan.',
          'Which quota feels incorrect.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Customer & Payments Documentation',
        emailSubject: '[BotVex API] Plan switch or quota question',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI have a question about my plan switch or quotas.\nAccount email: \nPrevious and current plan: \nDetails: \n',
      },
      {
        id: 'endpoint-401-unauthorized',
        number: '10',
        category: 'api',
        title: 'Endpoint returns 401 Unauthorized (invalid or rotated API key)',
        summary:
          'Your bot, n8n node, or server receives HTTP 401 when fetching catalog data.',
        details: [
          'Make sure you send the exact x-api-key (or Bearer token) header with no extra whitespace, and note that rotating your key immediately invalidates the old one.',
        ],
        checklist: [
          'Service slug (never send your full secret key — last 4 characters only if needed).',
          'Client tool used (n8n, Make, curl, custom code).',
        ],
        relatedDocId: 'implementation-guide',
        relatedDocLabel: 'Implementation Manual (No-Code & API)',
        emailSubject: '[BotVex API] 401 Unauthorized on my endpoint',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nMy endpoint is returning HTTP 401.\nAccount email: \nService slug: \nClient tool: \n',
      },
      {
        id: 'endpoint-403-paused-or-hmac',
        number: '11',
        category: 'api',
        title: 'Endpoint returns 403 Forbidden (paused service or HMAC rule)',
        summary:
          'Requests fail with HTTP 403 even when the API key is valid.',
        details: [
          'HTTP 403 happens when a service is paused in Traffic → Suspend, blocked by an IP filter, or when Quick Security (HMAC-SHA256) signature headers do not match.',
        ],
        checklist: [
          'Account email and service slug.',
          'Whether HMAC Quick Security or IP filters are enabled.',
        ],
        relatedDocId: 'traffic',
        relatedDocLabel: 'Traffic documentation',
        emailSubject: '[BotVex API] 403 Forbidden on active service',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI am getting HTTP 403 on my service.\nAccount email: \nService slug: \nHMAC or filters enabled (yes/no): \n',
      },
      {
        id: 'endpoint-429-rate-or-burst',
        number: '12',
        category: 'api',
        title: 'Endpoint returns 429 Too Many Requests (rate limit or anti-burst)',
        summary:
          'Requests are throttled by per-second burst protection or minute/hour/day/month caps.',
        details: [
          'BotVex API uses strict zero-overage HTTP 429 protection. Check Traffic in your dashboard to see whether you hit a 1–3s anti-burst spike or a monthly/daily cap.',
        ],
        checklist: [
          'Account email, current plan, and service slug.',
          'Approximate request concurrency per second/minute.',
        ],
        relatedDocId: 'traffic',
        relatedDocLabel: 'Traffic documentation',
        emailSubject: '[BotVex API] 429 rate limit / anti-burst question',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nMy integration is hitting HTTP 429.\nAccount email: \nService slug and plan: \nApproximate request rate: \n',
      },
      {
        id: 'url-extraction-failed-or-incomplete',
        number: '13',
        category: 'api',
        title: 'Store URL extraction failed, stalled, or returned few images',
        summary:
          'You pasted a storefront link and the target site blocked crawling or returned incomplete products.',
        details: [
          'Some storefronts enforce aggressive anti-bot firewalls. Uploading local product images via the main Upload button always guarantees 100% of your catalog.',
          'Send us the public storefront URL if you would like us to inspect compatibility.',
        ],
        checklist: [
          'Account email and exact storefront URL tested.',
          'Message or result displayed.',
        ],
        relatedDocId: 'catalog-extraction',
        relatedDocLabel: 'Catalog Extraction',
        emailSubject: '[BotVex API] Store URL extraction issue',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nURL extraction did not complete as expected.\nAccount email: \nStore URL tested: \nResult or error shown: \n',
      },
      {
        id: 'ai-image-edit-issue',
        number: '14',
        category: 'api',
        title: 'Express AI image edit failed or produced a faulty result',
        summary:
          'Editing a product image in Organization → Edit failed or consumed quota without updating.',
        details: [
          'Failed edits automatically attempt to refund your daily/monthly edit credit. If your credit dropped without updating the live asset, let us know.',
        ],
        checklist: [
          'Account email and service slug.',
          'Product title or approximate item index.',
        ],
        relatedDocId: 'image-edit',
        relatedDocLabel: 'Image editing documentation',
        emailSubject: '[BotVex API] AI image edit issue',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nAn AI image edit failed or behaved unexpectedly.\nAccount email: \nService slug: \nDetails: \n',
      },
      {
        id: 'nocode-integration-help',
        number: '15',
        category: 'api',
        title: 'Need help connecting n8n, Make, ManyChat, WhatsApp, or Custom GPT',
        summary:
          'Media cards do not render, OpenAPI 3.1.0 import fails, or JSON mapping is unclear.',
        details: [
          'Check our Implementation Manual for OpenAPI 3.1.0 snippets and direct imagen_url mapping across messaging bots.',
          'If your workflow still throws a parsing error, share your tool and response snippet.',
        ],
        checklist: [
          'Automation platform (n8n, Make, ManyChat, GPT Actions, etc.).',
          'Exact error message (omit your secret API key).',
        ],
        relatedDocId: 'implementation-guide',
        relatedDocLabel: 'Implementation Manual (No-Code & API)',
        emailSubject: '[BotVex API] Integration help (n8n / Make / Bot)',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI need help connecting my endpoint.\nAccount email: \nPlatform used: \nError or question: \n',
      },
      {
        id: 'agency-connect-server-webhook',
        number: '16',
        category: 'api',
        title: 'Connect your server or Agency Mode HMAC webhook failure',
        summary:
          'Your external server is not receiving catalog sync events or rejects X-SearchLink-Signature.',
        details: [
          'Always compute HMAC-SHA256 against the raw request body before parsing JSON, and respond with HTTP 2xx promptly. Connect your server requires Plus or higher.',
        ],
        checklist: [
          'Account email and HTTP status returned by your server.',
          'Backend framework (Node, Python, n8n webhook, etc.).',
        ],
        relatedDocId: 'agency-guide',
        relatedDocLabel: 'Things to Keep in Mind in Agency Mode',
        emailSubject: '[BotVex API] Connect your server / HMAC webhook issue',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI have an issue syncing my external server.\nAccount email: \nBackend stack: \nObserved error: \n',
      },
      {
        id: 'public-image-bank-issue',
        number: '17',
        category: 'api',
        title: 'Public image bank fails Turnstile check or stays on cooldown',
        summary:
          'Royalty-free stock search shows a security prompt error or does not save photos.',
        details: [
          'Free accounts include a 3-minute cooldown between searches. If strict ad-blockers block Cloudflare Turnstile, temporarily allow challenges.cloudflare.com on botvexapi.com.',
        ],
        checklist: [
          'Account email (or guest status) and browser name.',
          'Message displayed under the search bar.',
        ],
        emailSubject: '[BotVex API] Public image bank issue',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nThe public image bank is not working properly.\nAccount email: \nBrowser: \nMessage shown: \n',
      },
      {
        id: 'report-identity-or-face-impersonation',
        number: '18',
        category: 'reports',
        title: 'Report unauthorized use of your face or personal identity',
        summary:
          'Someone uploaded your face, falsified portrait, or personal identity inside a catalog or image.',
        details: [
          'BotVex API strictly condemns face falsification and any unauthorized use of another person’s identity. We enforce a zero-tolerance policy on all identity and face impersonation reports.',
          'Every reported account with verified evidence enters an immediate review stage. Once falsification or unauthorized identity use is confirmed, there are no appeals and no possibility of account reactivation: the account remains locked under review and is permanently deleted along with all associated media.',
        ],
        checklist: [
          'Exact catalog URL, service slug, or link where your face or identity appears.',
          'Verifiable proof of identity and details showing the falsification or lack of authorization.',
          'Send your report directly to report@botvexapi.com for priority enforcement review.',
        ],
        relatedDocId: 'content',
        relatedDocLabel: 'Content Policies',
        emailRecipient: 'report',
        emailSubject: '[BotVex API · Report] Unauthorized Face or Identity Use',
        emailBodyTemplate:
          'Hello BotVex API Reports team,\n\nI am reporting unauthorized use or falsification of my face/identity.\nReported catalog URL or slug: \nAffected image link or details: \nIdentity verification and details: \n',
      },
      {
        id: 'report-copyright-infringement-dmca',
        number: '19',
        category: 'reports',
        title: 'Report copyright infringement or unauthorized image use (DMCA)',
        summary:
          'A user or catalog extracted, copied, or published your product photos or brand assets without permission.',
        details: [
          'We enforce zero tolerance against catalog theft and intentional copyright infringement. If your images were used without permission, our compliance team prioritizes verified reports.',
          'Once a report is verified, the reported account enters a review stage; if infringement or falsification is confirmed, there are no appeals and no reactivation possible—the account is permanently deleted after purging the unauthorized files.',
        ],
        checklist: [
          'Specific BotVex API catalog URL or asset identifier.',
          'Proof of ownership (official store URL, brand registration, or original photography evidence).',
          'Good-faith statement confirming the reported use is unauthorized.',
        ],
        relatedDocId: 'liability',
        relatedDocLabel: 'Intellectual Property and Liability',
        emailRecipient: 'report',
        emailSubject: '[BotVex API · DMCA Report] Unauthorized Image Use',
        emailBodyTemplate:
          'Hello BotVex API Reports team,\n\nI am submitting a copyright / DMCA report for unauthorized image usage.\nReported URL or catalog: \nOriginal store URL or source proof: \nOwnership details and statement: \n',
      },
      {
        id: 'privacy-personal-data-request',
        number: '20',
        category: 'suggestions',
        title: 'Privacy, access, or personal data deletion request',
        summary:
          'Request personal data access, correction, or erasure under applicable privacy rights.',
        details: [
          'We handle personal data privacy requests, rectifications, and permanent erasure requests promptly under our published Privacy and Usage Policies.',
        ],
        checklist: [
          'Affected account email or contact address.',
          'Clear description of your personal data request.',
        ],
        relatedDocId: 'privacy',
        relatedDocLabel: 'Privacy and Usage Policies',
        emailRecipient: 'support',
        emailSubject: '[BotVex API] Privacy / Personal Data Request',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI am writing regarding a privacy or personal data request.\nContact email: \nDetails: \n',
      },
      {
        id: 'suggest-new-feature',
        number: '21',
        category: 'suggestions',
        title: 'Can you add this feature? Technical suggestions & requests',
        summary:
          'Suggest a new connector, JSON field, filter option, or platform capability.',
        details: [
          'We build directly from developer, store, and agency feedback. Tell us what feature or integration would save you the most time.',
        ],
        checklist: [
          'Describe the feature you would like added.',
          'Share a short example of how your bot or workflow would use it.',
        ],
        emailSubject: '[BotVex API] Feature request / technical suggestion',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI would like to suggest a new feature:\nFeature idea: \nHow I would use it: \n',
      },
      {
        id: 'agency-sales-or-general-inquiry',
        number: '22',
        category: 'suggestions',
        title: 'Agency onboarding, high-volume needs, or other questions',
        summary:
          'Ask about managing multiple client catalogs, custom partnerships, or anything else.',
        details: [
          'If your question is not listed above or you manage catalogs for multiple clients and want guidance on Agency Mode, write to us directly.',
        ],
        checklist: [
          'Describe your question or agency setup.',
          'Include your account email if registered.',
        ],
        relatedDocId: 'company',
        relatedDocLabel: 'Search Link Core — Official Company',
        emailSubject: '[BotVex API] Agency / General Inquiry',
        emailBodyTemplate:
          'Hello BotVex API team,\n\nI have a general or agency inquiry.\nName / Organization: \nAccount email (if applicable): \nMessage: \n',
      },
    ],
  },

  pt: {
    documentTitle: 'Fale conosco e central de suporte',
    documentSubtitle:
      'Escolha a situação que melhor descreve o que aconteceu ou o que você precisa perguntar. Cada item mostra o que verificar primeiro e um link direto para support@botvexapi.com ou, para denúncias, report@botvexapi.com.',
    backLabel: 'Fechar',
    searchPlaceholder: 'Buscar problema, dúvida ou palavra-chave...',
    searchAriaLabel: 'Buscar tópico de suporte',
    clearSearchLabel: 'Limpar busca',
    emptyStateTitle: 'Nenhum resultado encontrado',
    emptyStateDescription:
      'Tente outra palavra ou envie um e-mail direto para support@botvexapi.com ou report@botvexapi.com explicando seu caso.',
    resetFiltersLabel: 'Ver todos os 22 casos',
    allCategoriesLabel: 'Todos (22)',
    categoryLabels: {
      account: 'Conta e acesso',
      billing: 'Pagamentos e planos',
      api: 'API, extração e IA',
      reports: 'Denúncias',
      suggestions: 'Sugestões e dados',
    },
    whatToCheckLabel: 'O que verificar e o que enviar',
    emailCtaLabel: 'Escrever para support@botvexapi.com',
    copyEmailLabel: 'Copiar e-mail',
    copiedEmailLabel: 'Copiado',
    directEmailHeading: 'Seu caso é diferente ou prefere escrever direto?',
    directEmailNote:
      'Atendemos suporte técnico, contas e faturamento em support@botvexapi.com, e denúncias de direitos autorais ou identidade em report@botvexapi.com.',
    generalSubject: '[BotVex API] Contato geral de suporte',
    generalBody:
      'Olá equipe BotVex API,\n\nE-mail da conta: \nMotivo do contato: \nDetalhes: \n',
    reportGeneralSubject: '[BotVex API · Denúncia] Relato formal de violação',
    reportGeneralBody:
      'Olá equipe de Denúncias da BotVex API,\n\nMotivo da denúncia (direitos autorais / falsificação de rosto ou identidade): \nURL, slug ou imagem afetada: \nProvas ou detalhes verificáveis: \n',
    generalButtonLabel: 'Enviar e-mail geral',
    responseExpectationLabel: 'Canais oficiais: support@botvexapi.com · report@botvexapi.com',
    topics: [
      {
        id: 'erro-acesso-google',
        number: '01',
        category: 'account',
        title: 'Não consegui acessar minha conta com o Google',
        summary:
          'O login volta para o início, entra em outra conta ou falha em navegador interno de apps.',
        details: [
          'Se abriu o site dentro do WhatsApp ou Instagram, abra botvexapi.com diretamente no Chrome, Safari ou Edge.',
          'Verifique se pop-ups ou cookies de terceiros não estão bloqueados.',
        ],
        checklist: [
          'Informe o e-mail Google com o qual tenta entrar.',
          'Descreva a mensagem de erro ou comportamento na tela.',
        ],
        emailSubject: '[BotVex API] Problema para acessar minha conta',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nNão consigo entrar na minha conta.\nE-mail Google: \nNavegador e dispositivo: \nO que acontece: \n',
      },
      {
        id: 'erro-excluir-conta',
        number: '02',
        category: 'account',
        title: 'Não consegui excluir minha conta da plataforma',
        summary:
          'Você tentou apagar seu perfil em Configurações avançadas, mas o processo falhou.',
        details: [
          'A exclusão em Conta Google → Configurações avançadas cancela assinaturas pagas ativas e remove serviços, chaves e imagens.',
          'Se houve queda de conexão ou erro, escreva pelo mesmo e-mail para concluirmos.',
        ],
        checklist: [
          'Envie do mesmo e-mail da conta que deseja remover.',
          'Informe qualquer erro exibido.',
        ],
        relatedDocId: 'privacy',
        relatedDocLabel: 'Políticas de privacidade e uso',
        emailSubject: '[BotVex API] Ajuda para excluir minha conta',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nTentei excluir minha conta e não concluiu.\nE-mail da conta: \nMensagem de erro: \n',
      },
      {
        id: 'dados-sumiram-conta',
        number: '03',
        category: 'account',
        title: 'Os dados, serviços ou imagens da minha conta sumiram',
        summary:
          'Você entrou na conta e não visualiza catálogos ou endpoints salvos anteriormente.',
        details: [
          'Na maioria das vezes isso ocorre ao fazer login com outro endereço Google.',
          'Se confirmou o e-mail exato e os dados ainda não aparecem, escreva imediatamente para auditarmos.',
        ],
        checklist: [
          'E-mail exato onde os serviços foram criados.',
          'Nome ou slug do serviço ausente.',
        ],
        emailSubject: '[BotVex API] Dados ou serviços ausentes na conta',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nMeus serviços ou imagens não aparecem.\nE-mail da conta: \nSlug do serviço: \nÚltima data em que vi ativo: \n',
      },
      {
        id: 'falha-validar-pagamento',
        number: '04',
        category: 'billing',
        title: 'Não consegui validar ou concluir meu pagamento',
        summary:
          'O cartão foi recusado, o Google Pay falhou ou apareceu erro no checkout.',
        details: [
          'Os pagamentos são processados em USD pelo nosso Merchant of Record. Alguns bancos exigem liberar compras internacionais online no aplicativo do banco.',
        ],
        checklist: [
          'E-mail da conta e plano selecionado.',
          'Meio de pagamento e mensagem exibida.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Documentação de pagamentos e clientes',
        emailSubject: '[BotVex API] Erro ao validar pagamento',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nNão consegui finalizar o pagamento.\nE-mail da conta: \nPlano escolhido: \nErro exibido: \n',
      },
      {
        id: 'paguei-mas-continua-gratuito',
        number: '05',
        category: 'billing',
        title: 'Paguei o plano, mas minha conta continua no Gratuito',
        summary:
          'O pagamento foi aprovado e chegou o recibo, porém os limites não atualizaram.',
        details: [
          'Recarregue /planes ou faça logout e login novamente. Se continuar no plano Gratuito após alguns minutos, envie o ID do pedido para sincronizarmos.',
        ],
        checklist: [
          'E-mail da conta e plano pago.',
          'ID do pedido ou recibo recebido.',
        ],
        relatedDocId: 'subscriptions',
        relatedDocLabel: 'Documentação de assinaturas',
        emailSubject: '[BotVex API] Plano pago não ativado',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nFiz o pagamento, mas a conta segue no Gratuito.\nE-mail da conta: \nPlano pago: \nID do recibo: \n',
      },
      {
        id: 'revisao-cobranca-e-reembolso',
        number: '06',
        category: 'billing',
        title: 'Problema com cobrança ou solicitação de devolução',
        summary:
          'Precisa revisar uma cobrança recente ou verificar elegibilidade para reembolso.',
        details: [
          'Você pode solicitar devoluções elegíveis pelo link do recibo oficial ou falar conosco conforme nossas Políticas de reembolso (14 dias para desistência na compra inicial ou falhas técnicas comprovadas).',
        ],
        checklist: [
          'E-mail da conta, ID da fatura e data da cobrança.',
          'Motivo resumido.',
        ],
        relatedDocId: 'refund',
        relatedDocLabel: 'Políticas de reembolso',
        emailSubject: '[BotVex API] Revisão de cobrança / devolução',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nPreciso revisar uma cobrança recente.\nE-mail da conta: \nID do pedido ou data: \nMotivo: \n',
      },
      {
        id: 'cobranca-duplicada-renovacao',
        number: '07',
        category: 'billing',
        title: 'Cobrança duplicada ou renovação inesperada',
        summary:
          'Apareceram dois lançamentos seguidos ou uma renovação após tentar cancelar.',
        details: [
          'Pré-autorizações pendentes costumam sumir sozinhas; caso existam duas faturas reais, envie os dados antes de abrir contestação no banco.',
        ],
        checklist: [
          'E-mail da conta, datas e valores cobrados.',
          'IDs dos recibos se disponíveis.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Documentação de pagamentos e clientes',
        emailSubject: '[BotVex API] Cobrança duplicada ou renovação',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nNotei uma cobrança duplicada ou renovação inesperada.\nE-mail da conta: \nDatas e valores: \n',
      },
      {
        id: 'faturas-e-portal-cancelamento',
        number: '08',
        category: 'billing',
        title: 'Não encontro minhas faturas ou o botão para cancelar renovação',
        summary:
          'Perdeu o e-mail do recibo ou não consegue abrir o portal do cliente.',
        details: [
          'Em Conta → Planos você pode abrir o portal de cobrança para baixar faturas ou cancelar renovações futuras.',
        ],
        checklist: [
          'E-mail da conta BotVex API.',
          'Se precisa da segunda via ou ajuda para cancelar.',
        ],
        emailSubject: '[BotVex API] Acesso a faturas ou cancelamento',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nPreciso de ajuda com minhas faturas ou cancelamento.\nE-mail da conta: \nO que preciso: \n',
      },
      {
        id: 'duvidas-mudanca-de-plano',
        number: '09',
        category: 'billing',
        title: 'Dúvidas ao subir/baixar de plano e serviços existentes',
        summary:
          'Dúvidas sobre mudança no meio do ciclo ou bloqueio de novos envios acima do limite.',
        details: [
          'Upgrades valem na hora; downgrades valem na próxima renovação. Serviços já criados nunca são apagados.',
        ],
        checklist: [
          'E-mail da conta, plano anterior e plano atual.',
          'Detalhe da dúvida.',
        ],
        relatedDocId: 'customer-payments',
        relatedDocLabel: 'Documentação de pagamentos e clientes',
        emailSubject: '[BotVex API] Dúvida sobre mudança de plano ou cotas',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nTenho dúvida sobre mudança de plano.\nE-mail da conta: \nPlano anterior e atual: \nDetalhes: \n',
      },
      {
        id: 'erro-401-chave-api',
        number: '10',
        category: 'api',
        title: 'Endpoint retorna erro 401 (API Key inválida ou rotacionada)',
        summary:
          'Sua integração recebe HTTP 401 Unauthorized ao consultar o catálogo.',
        details: [
          'Confira o cabeçalho x-api-key sem espaços extras. Se você rotacionou a chave em Organização, atualize nos seus fluxos.',
        ],
        checklist: [
          'Slug do serviço (nunca envie a chave secreta inteira).',
          'Ferramenta usada (n8n, Make, código próprio).',
        ],
        relatedDocId: 'implementation-guide',
        relatedDocLabel: 'Manual de implementação',
        emailSubject: '[BotVex API] Erro 401 no meu endpoint',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nMeu endpoint retorna HTTP 401.\nE-mail da conta: \nSlug do serviço: \nFerramenta: \n',
      },
      {
        id: 'erro-403-suspenso-hmac',
        number: '11',
        category: 'api',
        title: 'Endpoint retorna erro 403 (serviço pausado ou regra HMAC)',
        summary:
          'Chamadas recebem HTTP 403 Forbidden mesmo com API Key correta.',
        details: [
          'Verifique se o serviço não está pausado em Tráfego → Suspender ou se a Segurança rápida HMAC-SHA256 está ativa.',
        ],
        checklist: [
          'E-mail da conta e slug do serviço.',
          'Se usa HMAC ou filtro de IP.',
        ],
        relatedDocId: 'traffic',
        relatedDocLabel: 'Documentação de tráfego',
        emailSubject: '[BotVex API] Erro 403 em serviço ativo',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nRecebo HTTP 403 no meu serviço.\nE-mail da conta: \nSlug do serviço: \nHMAC ativo (sim/não): \n',
      },
      {
        id: 'erro-429-limite-trafego',
        number: '12',
        category: 'api',
        title: 'Endpoint retorna erro 429 (limite de tráfego ou anti-rajadas)',
        summary:
          'Requisições bloqueadas por limite de rajada ou teto por minuto, hora, dia ou mês.',
        details: [
          'A proteção HTTP 429 evita cobranças extras. Confira a aba Tráfego para ver qual limite foi atingido.',
        ],
        checklist: [
          'E-mail da conta, plano atual e slug.',
          'Volume aproximado de requisições.',
        ],
        relatedDocId: 'traffic',
        relatedDocLabel: 'Documentação de tráfego',
        emailSubject: '[BotVex API] Dúvida sobre erro 429 e tráfego',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nEstou recebendo erro 429.\nE-mail da conta: \nSlug e plano: \nTaxa aproximada de requisições: \n',
      },
      {
        id: 'falha-extracao-url',
        number: '13',
        category: 'api',
        title: 'Extração por URL falhou, travou ou trouxe poucas imagens',
        summary:
          'O site da loja bloqueou a leitura ou não retornou os produtos.',
        details: [
          'Algumas lojas bloqueiam robôs externos; o envio de fotos locais garante 100% do catálogo. Envie a URL para analisarmos.',
        ],
        checklist: [
          'E-mail da conta e URL exata testada.',
          'Mensagem exibida.',
        ],
        relatedDocId: 'catalog-extraction',
        relatedDocLabel: 'Extração de catálogo',
        emailSubject: '[BotVex API] Problema na extração por URL',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nA extração por URL falhou.\nE-mail da conta: \nURL testada: \nResultado: \n',
      },
      {
        id: 'erro-edicao-ia',
        number: '14',
        category: 'api',
        title: 'Falha na edição de imagem com IA ou resultado inesperado',
        summary:
          'Ao editar uma foto em Organização → Edição ocorreu erro ou desconto indevido de cota.',
        details: [
          'Edições com falha tentam estornar o crédito automaticamente. Se a cota caiu sem atualizar a foto, avise-nos.',
        ],
        checklist: [
          'E-mail da conta e slug do serviço.',
          'Produto afetado.',
        ],
        relatedDocId: 'image-edit',
        relatedDocLabel: 'Documentação de edição de imagens',
        emailSubject: '[BotVex API] Problema na edição de imagem com IA',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nTive um problema editando imagem com IA.\nE-mail da conta: \nSlug do serviço: \nDetalhes: \n',
      },
      {
        id: 'ajuda-integracao-nocode',
        number: '15',
        category: 'api',
        title: 'Ajuda para conectar n8n, Make, ManyChat, WhatsApp ou Custom GPT',
        summary:
          'Dúvidas no mapeamento de imagen_url ou importação do esquema OpenAPI 3.1.0.',
        details: [
          'Veja nosso Manual de implementação ou envie em qual plataforma você integra e o erro retornado.',
        ],
        checklist: [
          'Plataforma utilizada (n8n, Make, ManyChat, etc.).',
          'Erro retornado (sem incluir sua API Key secreta).',
        ],
        relatedDocId: 'implementation-guide',
        relatedDocLabel: 'Manual de implementação',
        emailSubject: '[BotVex API] Ajuda técnica de integração',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nPreciso de ajuda para integrar meu endpoint.\nE-mail da conta: \nPlataforma: \nDúvida ou erro: \n',
      },
      {
        id: 'modo-agencia-webhook',
        number: '16',
        category: 'api',
        title: 'Falha em Conecte seu servidor ou webhook HMAC do Modo Agência',
        summary:
          'Seu servidor externo não recebe eventos ou rejeita X-SearchLink-Signature.',
        details: [
          'Calcule o HMAC-SHA256 sobre o body bruto antes do parse JSON e responda HTTP 2xx rapidamente.',
        ],
        checklist: [
          'E-mail da conta e código HTTP retornado pelo seu servidor.',
          'Stack do backend.',
        ],
        relatedDocId: 'agency-guide',
        relatedDocLabel: 'O que considerar no Modo Agência',
        emailSubject: '[BotVex API] Problema com Conecte seu servidor / HMAC',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nTenho problema sincronizando meu servidor.\nE-mail da conta: \nStack do servidor: \nErro: \n',
      },
      {
        id: 'banco-publico-espera',
        number: '17',
        category: 'api',
        title: 'Banco público de imagens não carrega ou trava no tempo de espera',
        summary:
          'Erro no Turnstile ou dificuldade para salvar imagens da busca pública.',
        details: [
          'O plano Gratuito possui intervalo de 3 minutos entre buscas. Desative bloqueadores extremos em botvexapi.com caso o captcha falhe.',
        ],
        checklist: [
          'E-mail da conta e navegador.',
          'Mensagem exibida.',
        ],
        emailSubject: '[BotVex API] Problema no banco público de imagens',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nO banco público não está funcionando.\nE-mail da conta: \nNavegador: \nMensagem: \n',
      },
      {
        id: 'denuncia-identidade-ou-rosto',
        number: '18',
        category: 'reports',
        title: 'Denúncia por uso da sua identidade ou rosto sem autorização',
        summary:
          'Alguém utilizou seu rosto, retrato falsificado ou identidade pessoal dentro de um catálogo.',
        details: [
          'A BotVex API repudia integralmente a falsificação de rostos e o uso não autorizado da identidade de terceiros. Aplicamos tolerância zero para esse tipo de denúncia.',
          'Toda conta denunciada com evidência verificada entra imediatamente em etapa de revisão. Comprovada a falsificação ou o uso indevido do seu rosto ou identidade, não haverá recursos nem possibilidade alguma de reativação: a conta é bloqueada e excluída definitivamente junto com todos os arquivos.',
        ],
        checklist: [
          'URL exata, slug do serviço ou link onde seu rosto ou identidade aparece.',
          'Provas verificáveis de identidade e explicação da falsificação ou falta de autorização.',
          'Envie sua denúncia diretamente para report@botvexapi.com para análise prioritária.',
        ],
        relatedDocId: 'content',
        relatedDocLabel: 'Políticas de conteúdo',
        emailRecipient: 'report',
        emailSubject: '[BotVex API · Denúncia] Uso não autorizado de rosto ou identidade',
        emailBodyTemplate:
          'Olá equipe de Denúncias da BotVex API,\n\nEnvio denúncia formal por uso não autorizado ou falsificação de rosto/identidade.\nURL ou slug do catálogo: \nImagem ou recurso afetado: \nComprovação e detalhes: \n',
      },
      {
        id: 'denuncia-direitos-autorais-dmca',
        number: '19',
        category: 'reports',
        title: 'Denúncia por direitos autorais ou uso de imagens sem permissão (DMCA)',
        summary:
          'Alguém extraiu, copiou ou publicou suas fotos, marcas ou produtos sem autorização.',
        details: [
          'Aplicamos tolerância zero contra roubo de catálogos e violação intencional de direitos autorais. Caso suas imagens tenham sido usadas sem permissão, tratamos sua denúncia com prioridade.',
          'Após o recebimento e verificação da denúncia, a conta denunciada entra em etapa de revisão; comprovada a violação ou falsificação, não haverá apelação nem reativação possível, resultando na exclusão definitiva da conta.',
        ],
        checklist: [
          'URL específica ou identificador do catálogo denunciado na BotVex API.',
          'Comprovação de titularidade (site oficial da loja, registro ou provas das fotos originais).',
          'Declaração confirmando que o uso contestado não possui autorização.',
        ],
        relatedDocId: 'liability',
        relatedDocLabel: 'Propriedade intelectual e responsabilidade',
        emailRecipient: 'report',
        emailSubject: '[BotVex API · Denúncia DMCA] Uso de imagens sem permissão',
        emailBodyTemplate:
          'Olá equipe de Denúncias da BotVex API,\n\nEnvio denúncia DMCA por uso de imagens sem autorização.\nURL ou catálogo denunciado: \nURL original da minha loja ou material: \nComprovação de titularidade: \n',
      },
      {
        id: 'privacidade-dados-pessoais',
        number: '20',
        category: 'suggestions',
        title: 'Privacidade, correção ou exclusão de dados pessoais',
        summary:
          'Solicitações sobre acesso, retificação ou eliminação definitiva de dados pessoais.',
        details: [
          'Atendemos pedidos de privacidade e proteção de dados pessoais conforme nossas Políticas de privacidade e uso publicadas.',
        ],
        checklist: [
          'E-mail da conta ou contato envolvido.',
          'Descrição clara da solicitação.',
        ],
        relatedDocId: 'privacy',
        relatedDocLabel: 'Políticas de privacidade e uso',
        emailRecipient: 'support',
        emailSubject: '[BotVex API] Solicitação de Privacidade e Dados',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nEscrevo sobre privacidade ou dados pessoais.\nE-mail de contato: \nDetalhes: \n',
      },
      {
        id: 'sugerir-nova-funcao',
        number: '21',
        category: 'suggestions',
        title: 'Podem adicionar esta função? Sugestões e melhorias técnicas',
        summary:
          'Ideias de novos conectores, filtros de API ou recursos para sua automação.',
        details: [
          'Priorizamos novas funções com base no retorno real de desenvolvedores, lojas e agências.',
        ],
        checklist: [
          'Descreva a função desejada.',
          'Explique rapidamente como usaria no seu fluxo.',
        ],
        emailSubject: '[BotVex API] Sugestão de nova função',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nGostaria de sugerir uma nova função:\nIdeia: \nComo eu usaria: \n',
      },
      {
        id: 'consulta-comercial-ou-geral',
        number: '22',
        category: 'suggestions',
        title: 'Outras dúvidas técnicas, parcerias ou suporte para agências',
        summary:
          'Alto volume personalizado, múltiplos clientes ou qualquer outra pergunta.',
        details: [
          'Se sua dúvida não estiver acima ou você gerencia vários catálogos de clientes, escreva diretamente para nós.',
        ],
        checklist: [
          'Conte sua necessidade com o máximo de detalhes.',
          'Informe o e-mail da conta se já for cadastrado.',
        ],
        relatedDocId: 'company',
        relatedDocLabel: 'Search Link Core — Empresa oficial',
        emailSubject: '[BotVex API] Contato comercial / suporte geral',
        emailBodyTemplate:
          'Olá equipe BotVex API,\n\nEscrevo para uma consulta geral ou comercial.\nNome / Empresa: \nE-mail da conta: \nMensagem: \n',
      },
    ],
  },
};
