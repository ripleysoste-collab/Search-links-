import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const TRAFFIC_DOC_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Documentación de tráfico',
    documentCategory:
      'Guía operativa de monitoreo de consumo, límites, bloqueo anti-ráfagas, Suspender y Seguridad rápida',
    effectiveLabel: 'Última actualización',
    effectiveDate: '1 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.1',
    appliesToLabel: 'Ámbito',
    appliesTo:
      'Tráfico · Supervisión por servicio, Limitar, Filtrar, Suspender, Descargar (PDF), Bloqueo anti-ráfagas y Seguridad rápida',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Esta documentación explica cómo funciona el módulo de Tráfico de Search Link para supervisar las peticiones de cada servicio, enfocar una sola métrica en tiempo real con Filtrar, configurar topes por minuto, hora y día, activar el Bloqueo anti-ráfagas, pausar el tráfico de emergencia con Suspender (HTTP 503), exportar un reporte PDF con Descargar, proteger tus endpoints mediante Seguridad rápida por firma POST y actuar con rapidez ante un ciberataque o tráfico anómalo.',
    sections: [
      {
        id: 'para-que-sirve-trafico',
        number: '01',
        title: 'Qué es Tráfico, Filtrar, Descargar y para qué sirve',
        paragraphs: [
          'Dentro de Organización, cada servicio cuenta con su propio panel de Tráfico. Su propósito es darte visibilidad inmediata sobre cuántas peticiones recibe tu endpoint y ofrecerte herramientas directas para proteger tanto el servicio puntual como el saldo mensual compartido de toda tu cuenta.',
          'Al abrir Tráfico ves los indicadores clave del servicio seleccionado: «En total» (peticiones acumuladas del servicio), «Por hora» (peticiones registradas en la hora UTC en curso), «En el día» (peticiones acumuladas durante el día UTC actual) y el saldo mensual restante de tu plan. Desde el menú de opciones puedes abrir Limitar, Filtrar, Suspender o Descargar.',
          'Con Filtrar puedes elegir una vista enfocada («Por minuto», «Por hora», «Por día» o «En total») con un solo recuadro grande actualizado en tiempo real y su propia URL independiente (/filtrar/minuto, /filtrar/hora, /filtrar/dia y /filtrar/total) para vigilar una métrica puntual sin distracciones.',
          'Al tocar Descargar se genera y descarga al instante un reporte en formato PDF con la imagen de los recuadros visuales del servicio, sus métricas en tiempo real (minuto, hora, día, mes y total), los topes configurados en Limitar, el estado de Bloqueo anti-ráfagas y Seguridad rápida, el estado de Suspender y los datos técnicos del servicio (con la API Key enmascarada para proteger tus secretos).',
          'Mantener estos contadores bajo vigilancia te permite detectar a tiempo bots mal configurados, bucles en un chatbot o intentos de abuso externo antes de que consuman tu cuota mensual o degraden la respuesta para tus usuarios legítimos.',
        ],
      },
      {
        id: 'como-limitar-peticiones',
        number: '02',
        title: 'Cómo limitar peticiones por minuto, hora y día',
        paragraphs: [
          'Dentro de Tráfico → Limitar puedes establecer topes independientes para cada servicio sin modificar el código de tu tienda o bot. Hay tres cajas editables y una cuarta caja informativa que muestra las peticiones restantes del mes en tu plan activo (Plan gratuito, Plan Plus o Plan Plus+):',
        ],
        bullets: [
          'Peticiones por minuto: define cuántas consultas válidas puede atender ese servicio dentro de un mismo minuto calendario. Es la primera barrera contra ráfagas o integraciones atascadas.',
          'Peticiones por hora: limita el volumen total en una hora. Resulta ideal para impedir que una automatización descuidada agote tu presupuesto diario en pocos minutos.',
          'Peticiones diarias: fija el tope máximo de un día completo para ese servicio, permitiendo que un servicio importante no deje sin cuota a otros servicios de la misma cuenta.',
          'Topes máximos según tu plan: en Plan gratuito y Plan Plus puedes configurar hasta 20 peticiones por minuto, 150 por hora y 400 por día (con un saldo mensual compartido de 1.000 peticiones). En Plan Plus+ el tope configurable sube hasta 120 peticiones por minuto, 1.500 por hora y 5.000 por día (con 25.000 peticiones mensuales).',
          'Aplicación inmediata: cada cambio queda activo en el instante en que presionas «Guardar». Cuando una petición supera cualquiera de estos tres umbrales o la cuota mensual de la cuenta, el motor devuelve HTTP 429 sin procesar la consulta del catálogo.',
        ],
      },
      {
        id: 'bloqueo-anti-rafagas',
        number: '03',
        title: 'Bloqueo anti-ráfagas inteligente',
        paragraphs: [
          'Incluso si un límite por minuto es bajo, un atacante o un script en bucle puede disparar decenas de peticiones en cuestión de un segundo. Para frenar ese comportamiento antes de que impacte tu límite, Limitar incluye el interruptor «Bloqueo anti-ráfagas», compuesto por tres capas automáticas:',
        ],
        bullets: [
          'Capa 1 — Control de velocidad instantánea: detiene ráfagas que superen 8 peticiones por segundo o 12 en una ventana de 3 segundos en Plan gratuito y Plan Plus (y más de 25 por segundo o 40 cada 3 segundos en Plan Plus+).',
          'Capa 2 — Detector de bucles idénticos: si alguien envía 5 o más peticiones seguidas exactamente iguales (mismo servicio, misma búsqueda y misma categoría) en un lapso de 5 segundos, la petición repetida se bloquea con HTTP 429 y encabezado Retry-After.',
          'Capa 3 — Enfriamiento por insistencia: si un cliente ignora los avisos HTTP 429 y vuelve a insistir 3 o más veces dentro de 15 segundos, el servicio entra en un enfriamiento temporal de 30 segundos para cortar la saturación en seco.',
        ],
      },
      {
        id: 'seguridad-rapida-post-y-rotacion',
        number: '04',
        title: 'Seguridad rápida por firma POST, Esquema y Rotar',
        paragraphs: [
          'La API Key identifica al servicio, pero si alguien descubre tu endpoint y tu llave —o si quieres garantizar que únicamente tu servidor autorizado pueda consultar el servicio—, Seguridad rápida añade una verificación criptográfica HMAC-SHA256 sobre el cuerpo JSON de cada petición.',
          'Search Link genera automáticamente una clave secreta de 46 caracteres (con prefijo sl_core_) y te entrega el nombre exacto de la cabecera (X-SearchLink-Signature), que puedes copiar tocándola debajo del recuadro de la clave.',
        ],
        bullets: [
          'Encendido automático sin fricción: al principio, mientras ningún servidor haya enviado una petición POST válida con la firma, Seguridad rápida permanece en espera y las peticiones estándar con la API Key siguen funcionando normalmente para no interrumpir integraciones existentes.',
          'Activación al primer POST firmado: en el momento en que tu servidor privado envía la primera petición POST con JSON y la cabecera X-SearchLink-Signature calculada con HMAC-SHA256 en hexadecimal usando tu clave secreta, Seguridad rápida se arma automáticamente para ese servicio.',
          'Bloqueo total a terceros (HTTP 403): una vez armada, toda petición que no llegue por POST con una firma válida —incluidas peticiones GET o llamadas sin cabecera de firma— es rechazada de inmediato con HTTP 403 antes de ejecutar búsquedas o descontar peticiones de tu cuota.',
          'Esquema dedicado: debajo de «Guardar» tienes el enlace «Esquema», donde se muestra la guía paso a paso y un ejemplo JSON exacto para que tú, tu equipo o tu asistente técnico integren la firma sin errores.',
          'Rotar clave secreta: al pulsar «Rotar» debajo de «Guardar», se genera una nueva clave secreta de 46 caracteres, la anterior queda invalidada al instante y Seguridad rápida se desconecta automáticamente (volviendo a permitir peticiones normales con API Key) hasta que tu servidor envíe la primera firma válida con la clave nueva.',
        ],
        table: {
          headers: ['Mecanismo', 'Qué protege', 'Cómo actúa', 'Impacto en cuota'],
          rows: [
            {
              category: 'Limitar (min / hora / día)',
              collectedData: 'Volumen sostenido por servicio',
              processor: 'Rechaza con HTTP 429 al superar el límite configurado o el plan',
              retention: 'No descuenta cuota cuando la petición es rechazada',
            },
            {
              category: 'Bloqueo anti-ráfagas',
              collectedData: 'Picos por segundo, bucles y bots insistentes',
              processor: 'Activa freno instantáneo y enfriamiento de 30s (HTTP 429)',
              retention: 'Protege la cuota mensual antes del conteo',
            },
            {
              category: 'Seguridad rápida (POST)',
              collectedData: 'Autenticidad de origen del servidor',
              processor: 'Verifica HMAC-SHA256 en X-SearchLink-Signature o devuelve HTTP 403',
              retention: 'Cero gasto de cuota en intentos sin firma',
            },
            {
              category: 'Rotar (Seguridad rápida)',
              collectedData: 'Recuperación y desconexión controlada',
              processor: 'Invalida la clave anterior y desarma la firma hasta el nuevo POST válido',
              retention: 'Sin impacto; mantiene la continuidad operativa',
            },
            {
              category: 'Suspender',
              collectedData: 'Disponibilidad inmediata del servicio',
              processor: 'Pausa todo el tráfico con HTTP 503 y temporizador o mensaje opcional',
              retention: 'Cero gasto de cuota mensual durante la pausa',
            },
          ],
        },
      },
      {
        id: 'suspender-trafico-503',
        number: '05',
        title: 'Suspender tráfico de emergencia (HTTP 503)',
        paragraphs: [
          'Cuando necesitas cortar de inmediato todas las consultas hacia un servicio —por ejemplo, mientras contienes un ataque masivo, ajustas tus bots o dejas una integración en mantenimiento fuera de servicio—, entra a Tráfico → Suspender.',
          'Al abrir Suspender ves el nombre del servicio, su API Key con botones para mostrar u ocultar y copiar, y un botón azul «Suspender». Mientras la pausa no esté activa, las opciones avanzadas permanecen ocultas para mantener una vista limpia. En el instante en que pulsas «Suspender», el botón cambia a rojo con el texto «Despausar» y aparecen los dos interruptores de configuración:',
        ],
        bullets: [
          'Pausa inmediata con HTTP 503 Service Unavailable: toda petición que llegue al servicio detenido recibe de inmediato estado HTTP 503 antes de ejecutar búsquedas, evaluar ráfagas o descontar una sola petición de tu cuota mensual. Cuando quieras reanudar manualmente, pulsa «Despausar».',
          'Tiempo de activación automática (temporizador sin UTC): si enciendes este interruptor, ingresas cuántas Horas, Minutos y Segundos durará la suspensión; se guarda automáticamente al tocar fuera (en teléfono) o al salir del campo o pulsar Enter (en escritorio), y puedes editar el tiempo en cualquier momento tocando la cuenta regresiva debajo del interruptor. Al trabajar por cuenta regresiva pura en lugar de fechas de calendario, nunca depende de UTC, incluye Retry-After con los segundos restantes y reactiva el servicio al llegar a cero.',
          'Mensaje personalizado en el 503: si enciendes el segundo interruptor, puedes escribir un aviso propio que se guarda automáticamente al tocar fuera o salir del campo; para editarlo luego basta con tocar el texto guardado debajo del interruptor. Si apagas el interruptor, vuelve al mensaje predeterminado.',
        ],
      },
      {
        id: 'que-hacer-ante-ciberataque',
        number: '06',
        title: 'Qué hacer ante un ciberataque o tráfico anormal',
        paragraphs: [
          'Si notas que los contadores «Por hora» o «En el día» suben de forma inusual, o sospechas que un bot externo está atacando tu endpoint, sigue este orden de respuesta rápida para contener el incidente sin perder el control:',
        ],
        bullets: [
          '1. Frena en seco con Suspender si el ataque es masivo: si necesitas detener el consumo al instante mientras investigas el origen o implementas firmas en tu servidor, entra a Tráfico → Suspender y pulsa «Suspender» para devolver HTTP 503 con gasto cero de tu cuota (y fija un temporizador de reactivación si quieres que vuelva solo tras unos minutos u horas).',
          '2. Verifica el servicio afectado en Tráfico: confirma qué servicio específico está recibiendo el exceso de peticiones mirando sus tarjetas «Por hora» y «En el día».',
          '3. Activa el Bloqueo anti-ráfagas y ajusta Limitar: entra a Limitar, enciende «Bloqueo anti-ráfagas» si estaba apagado, baja temporalmente los límites por minuto, hora y día al mínimo que necesite tu operación real y pulsa «Guardar».',
          '4. Arma Seguridad rápida desde tu servidor: si el servicio aún operaba con peticiones abiertas y quieres bloquear de raíz cualquier cliente externo que haya copiado tu API Key, configura tu backend privado para enviar las búsquedas por POST firmadas con la clave de Seguridad rápida y X-SearchLink-Signature. Desde la primera firma válida, cualquier atacante sin esa clave privada recibirá HTTP 403 sin gastar una sola petición de tu plan.',
          '5. Rota tus credenciales si hubo exposición: si sospechas que la clave secreta de Seguridad rápida se filtró en un repositorio o registro, entra a «Rotar» para invalidarla al instante y actualiza el secreto en tu servidor para rearmar la firma. Si la que se expuso fue tu API Key pública, rótala también desde Ver API.',
          '6. Defensa automática adicional por IP: Search Link bloquea de forma automática durante 10 minutos (HTTP 429) cualquier IP que acumule 6 o más intentos no autorizados (401 o 403) dentro de 60 segundos.',
        ],
      },
      {
        id: 'relacion-con-otras-politicas',
        number: '07',
        title: 'Relación con planes, Modo Agencia y otras documentaciones',
        paragraphs: [
          'Las reglas configuradas en Tráfico se aplican exclusivamente sobre los endpoints operados en Search Link Core. Si conectaste tu propia infraestructura mediante Modo Agencia, las peticiones de catálogo pasan a correr directamente contra tu servidor externo y debes aplicar límites y validación de tráfico equivalentes en tu propio entorno.',
          'El uso responsable de endpoints, cuotas y protecciones técnicas se complementa con nuestros Términos y condiciones, Políticas de privacidad y uso y Propiedad intelectual, límites y responsabilidad. A medida que se incorporen nuevas herramientas dentro del menú de Tráfico, esta documentación se actualizará para reflejarlas con precisión.',
        ],
      },
    ],
    footerNote:
      'Search Link · Documentación oficial de Tráfico, límites, Bloqueo anti-ráfagas, Suspender y Seguridad rápida.',
  },

  en: {
    documentTitle: 'Traffic documentation',
    documentCategory:
      'Operational Guide on Usage Monitoring, Rate Limits, Anti-Burst Protection, Suspend, and Quick Security',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 1, 2026',
    versionLabel: 'Version',
    version: '1.1',
    appliesToLabel: 'Scope',
    appliesTo:
      'Traffic · Per-service monitoring, Limit, Filter, Suspend, Download (PDF), Anti-burst protection, and Quick security',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This documentation explains how the Search Link Traffic module works to monitor requests per service, focus on a single live metric with Filter, configure per-minute, per-hour, and daily limits, enable Anti-burst protection, pause endpoint traffic in emergencies with Suspend (HTTP 503), export a PDF snapshot with Download, lock down endpoints with signed POST Quick security, and respond quickly during a cyberattack or traffic spike.',
    sections: [
      {
        id: 'what-traffic-is-for',
        number: '01',
        title: 'What Traffic, Filter, and Download are for',
        paragraphs: [
          'Inside Organization, each service has its own Traffic panel. Its purpose is to give you immediate visibility into how many requests your endpoint receives and provide direct controls to protect both an individual service and your account’s shared monthly allowance.',
          'When you open Traffic, you see key counters for the selected service: "Total" (cumulative requests for that service), "Per hour" (requests during the current UTC hour), "Today" (requests during the current UTC day), and your remaining monthly plan allowance. From the options menu you can open Limit, Filter, Suspend, or Download.',
          'With Filter, you can pick a single focused period ("Per minute", "Per hour", "Per day", or "Total") displayed in one large live card with its own dedicated URL (/filtrar/minuto, /filtrar/hora, /filtrar/dia, and /filtrar/total) to watch one metric clearly without distractions.',
          'Tapping Download immediately generates and downloads a PDF report containing the visual snapshot image of the service cards, live counters (minute, hour, day, month, and total), configured Limit caps, Anti-burst and Quick security states, Suspend status, and service technical details (keeping raw keys and secrets masked).',
          'Keeping an eye on these counters lets you spot misconfigured bots, infinite chatbot loops, or external abuse early before they burn through your monthly allowance or degrade performance for legitimate users.',
        ],
      },
      {
        id: 'how-to-limit-requests',
        number: '02',
        title: 'How to limit requests per minute, hour, and day',
        paragraphs: [
          'Inside Traffic → Limit you can set independent caps for each service without changing your store or bot code. There are three editable boxes plus a fourth read-only card showing your remaining monthly plan allowance (Free plan, Plus plan, or Plus+ plan):',
        ],
        bullets: [
          'Requests per minute: sets how many valid queries that service can serve within a single calendar minute—your first line of defense against bursts or stuck scripts.',
          'Requests per hour: caps total hourly volume so an aggressive or misconfigured integration cannot drain your daily budget in minutes.',
          'Daily requests: sets the maximum daily cap for a single service so one busy service cannot exhaust the shared quota needed by your other services.',
          'Maximum caps by plan: on Free and Plus plans you can configure up to 20 requests/minute, 150/hour, and 400/day (with a shared 1,000 monthly request allowance). On Plus+ the configurable cap increases to 120 requests/minute, 1,500/hour, and 5,000/day (25,000 monthly requests).',
          'Immediate enforcement: every update takes effect as soon as you press "Save". Once any of these three thresholds or your monthly plan allowance is reached, the engine responds with HTTP 429 without running the catalog query.',
        ],
      },
      {
        id: 'anti-burst-protection',
        number: '03',
        title: 'Smart Anti-burst protection',
        paragraphs: [
          'Even with a modest per-minute cap, an attacker or broken script loop can fire dozens of requests inside a single second. To stop that spike before it hits your quotas, Limit includes the "Anti-burst protection" toggle with three automatic layers:',
        ],
        bullets: [
          'Layer 1 — Instant velocity guard: blocks bursts exceeding 8 requests per second or 12 within 3 seconds on Free and Plus plans (or 25/second and 40 within 3 seconds on Plus+).',
          'Layer 2 — Identical loop detector: if a client sends 5 or more identical requests in a row (same service, query, and category) within 5 seconds, repeated calls are blocked with HTTP 429 and a Retry-After header.',
          'Layer 3 — Insistence cooldown: if a caller ignores HTTP 429 responses and keeps retrying 3 or more times within 15 seconds, the service triggers a 30-second cooldown to stop saturation cold.',
        ],
      },
      {
        id: 'quick-security-post-and-rotate',
        number: '04',
        title: 'Quick security with POST signatures, Schema, and Rotate',
        paragraphs: [
          'Your API Key identifies the service, but if someone discovers your endpoint and key—or if you want to ensure only your own authorized server can query the service—Quick security adds cryptographic HMAC-SHA256 verification over the JSON body of every request.',
          'Search Link automatically generates a 46-character secret key (prefixed with sl_core_) and gives you the exact header variable (X-SearchLink-Signature), which you can tap to copy directly below the secret field.',
        ],
        bullets: [
          'Zero-friction standby mode: initially, while no server has sent a validly signed POST request, Quick security stays on standby and standard API Key calls continue working normally so existing integrations are not disrupted.',
          'Auto-arms on the first valid signed POST: the moment your private server sends its first JSON POST request with a valid hex HMAC-SHA256 X-SearchLink-Signature computed using your secret key, Quick security automatically arms for that service.',
          'Full third-party lock (HTTP 403): once armed, every request that is not a properly signed POST—including GET requests or unsigned calls—is immediately rejected with HTTP 403 before executing catalog lookups or consuming plan quota.',
          'Dedicated Schema: below "Save", click "Schema" to view the step-by-step setup guide and a copy-ready JSON specification so you, your team, or your AI coding assistant can wire the signature cleanly.',
          'Rotate secret key: clicking "Rotate" below "Save" generates a fresh 46-character secret key, invalidates the previous secret immediately, and pauses Quick security (allowing normal API Key requests again) until your server sends the first valid request signed with the new key.',
        ],
        table: {
          headers: ['Control', 'What it protects', 'How it enforces', 'Quota impact'],
          rows: [
            {
              category: 'Limit (min / hour / day)',
              collectedData: 'Sustained volume per service',
              processor: 'Returns HTTP 429 once the configured limit or plan allowance is hit',
              retention: 'Rejected requests do not consume plan quota',
            },
            {
              category: 'Anti-burst protection',
              collectedData: 'Per-second spikes, loops, and aggressive bots',
              processor: 'Applies instant burst throttling and 30s cooldowns (HTTP 429)',
              retention: 'Protects monthly quota before counting',
            },
            {
              category: 'Quick security (POST)',
              collectedData: 'Trusted origin authenticity',
              processor: 'Verifies HMAC-SHA256 in X-SearchLink-Signature or returns HTTP 403',
              retention: 'Zero quota consumed on unsigned/invalid calls',
            },
            {
              category: 'Rotate (Quick security)',
              collectedData: 'Key recovery and safe disconnect',
              processor: 'Invalidates old secret and disarms signature until next valid POST',
              retention: 'No quota impact; preserves service continuity',
            },
            {
              category: 'Suspend',
              collectedData: 'Immediate service availability',
              processor: 'Pauses all traffic with HTTP 503 and optional timer or custom message',
              retention: 'Zero monthly quota consumed while paused',
            },
          ],
        },
      },
      {
        id: 'suspend-traffic-503',
        number: '05',
        title: 'Suspending endpoint traffic (HTTP 503)',
        paragraphs: [
          'When you need to immediately pause all incoming requests to a service—for example while containing a large attack, working on your bots, or taking an unused integration offline—open Traffic → Suspend.',
          'Inside Suspend you see the service name, its API Key with show/hide and copy controls, and a blue "Suspend" button. While traffic is active, the advanced switches stay hidden to keep the view uncluttered. The moment you click "Suspend", the button turns red ("Resume") and two configuration switches appear:',
        ],
        bullets: [
          'Immediate pause with HTTP 503 Service Unavailable: every request hitting the paused service immediately receives HTTP 503 before running catalog queries, triggering burst rules, or consuming any monthly quota. Click "Resume" whenever you want to bring the service back manually.',
          'Automatic reactivation timer (UTC-free countdown): toggling this switch on lets you enter Hours, Minutes, and Seconds; changes save automatically when tapping outside (mobile) or leaving the fields / pressing Enter (desktop), and tapping the countdown below lets you edit it anytime. Because it counts down by pure duration rather than calendar dates, reactivation never depends on UTC, returns a Retry-After header, and resumes automatically at zero.',
          'Custom 503 message: toggling the second switch on lets you enter a custom notice that saves automatically when tapping outside or leaving the field; tap the saved text below anytime to edit it, or toggle the switch off to restore the default message.',
        ],
      },
      {
        id: 'cyberattack-response',
        number: '06',
        title: 'What to do during a cyberattack or abnormal traffic',
        paragraphs: [
          'If you see your "Per hour" or "Today" counters spiking unexpectedly, or suspect an external bot is hammering your endpoint, follow this response sequence to contain the incident right away:',
        ],
        bullets: [
          '1. Stop the bleed with Suspend during a heavy attack: if you need an instant zero-quota halt while you investigate or deploy server signatures, open Traffic → Suspend and click "Suspend" to return HTTP 503 (optionally adding a countdown timer to auto-resume later).',
          '2. Confirm the affected service in Traffic: check "Per hour" and "Today" to identify which service is taking the spike.',
          '3. Enable Anti-burst protection and tighten Limit: open Limit, turn on "Anti-burst protection" if it is off, temporarily lower your per-minute, per-hour, and daily limits to the minimum your real traffic requires, and click "Save".',
          '4. Arm Quick security from your server: if the service was still accepting unsigned requests and you want to immediately lock out anyone who copied your API Key, update your private backend to send JSON POST requests signed with your Quick security secret and X-SearchLink-Signature. From the very first valid signature, unauthorized callers receive HTTP 403 without spending any quota.',
          '5. Rotate exposed credentials: if you suspect your Quick security secret leaked in logs or code, use "Rotate" to invalidate it immediately, update your server environment variable, and send a fresh signed POST to re-arm. If your public API Key was exposed, rotate it from View API as well.',
          '6. Built-in IP abuse protection: Search Link automatically blocks any IP address for 10 minutes (HTTP 429) if it triggers 6 or more unauthorized responses (401 or 403) within 60 seconds.',
        ],
      },
      {
        id: 'relation-to-other-docs',
        number: '07',
        title: 'Plans, Agency Mode, and related documentation',
        paragraphs: [
          'Traffic controls apply specifically to endpoints served by Search Link Core. When you connect your own external infrastructure through Agency Mode, catalog queries route directly to your own server, where you should enforce equivalent rate limits and request validation.',
          'Responsible use of endpoints, quotas, and safeguards is also governed by our Terms and Conditions, Privacy and Usage Policies, and Intellectual Property, Limits, and Liability. As additional Traffic tools are released, this documentation will be updated to match.',
        ],
      },
    ],
    footerNote:
      'Search Link · Official documentation for Traffic, rate limits, Anti-burst protection, Suspend, and Quick security.',
  },

  pt: {
    documentTitle: 'Documentação de tráfego',
    documentCategory:
      'Guia operacional de monitoramento de consumo, limites, bloqueio anti-rajadas, Suspender e Segurança rápida',
    effectiveLabel: 'Última atualização',
    effectiveDate: '1 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.1',
    appliesToLabel: 'Escopo',
    appliesTo:
      'Tráfego · Monitoramento por serviço, Limitar, Filtrar, Suspender, Baixar (PDF), Bloqueio anti-rajadas e Segurança rápida',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Esta documentação explica como funciona o módulo de Tráfego do Search Link para acompanhar requisições por serviço, focar em uma métrica ao vivo com Filtrar, definir limites por minuto, hora e dia, ativar o Bloqueio anti-rajadas, pausar o tráfego em emergências com Suspender (HTTP 503), gerar um relatório PDF com Baixar, proteger endpoints com assinatura POST em Segurança rápida e agir rapidamente diante de um ciberataque ou pico incomum.',
    sections: [
      {
        id: 'para-que-serve-trafego',
        number: '01',
        title: 'O que é Tráfego, Filtrar, Baixar e para que serve',
        paragraphs: [
          'Dentro de Organização, cada serviço possui seu próprio painel de Tráfego. O objetivo é dar visibilidade imediata sobre quantas requisições o seu endpoint recebe e oferecer controles diretos para proteger tanto o serviço específico quanto o saldo mensal compartilhado da sua conta.',
          'Ao abrir Tráfego, você acompanha os indicadores principais do serviço selecionado: «No total» (requisições acumuladas do serviço), «Por hora» (requisições registradas na hora UTC atual), «No dia» (requisições do dia UTC atual) e o saldo restante do plano. Pelo menu de opções você acessa Limitar, Filtrar, Suspender ou Baixar.',
          'Com Filtrar, você escolhe uma visão focada («Por minuto», «Por hora», «Por dia» ou «No total») exibida em um único cartão grande em tempo real com URL própria independente (/filtrar/minuto, /filtrar/hora, /filtrar/dia e /filtrar/total) para acompanhar uma métrica sem ruído.',
          'Ao clicar em Baixar, um relatório em PDF é gerado e baixado na hora com a imagem dos cartões visuais do serviço, métricas ao vivo (minuto, hora, dia, mês e total), limites definidos em Limitar, status de Bloqueio anti-rajadas e Segurança rápida, estado de Suspender e detalhes técnicos do serviço (mantendo chaves secretas mascaradas).',
          'Monitorar esses contadores permite identificar rapidamente bots mal configurados, loops em chatbots ou abuso externo antes que consumam sua cota mensal ou prejudiquem usuários legítimos.',
        ],
      },
      {
        id: 'como-limitar-requisicoes',
        number: '02',
        title: 'Como limitar requisições por minuto, hora e dia',
        paragraphs: [
          'Em Tráfego → Limitar você configura tetos independentes para cada serviço sem alterar o código da sua loja ou bot. Há três caixas editáveis e um quarto cartão informativo com o saldo mensal restante do seu plano ativo (Plano gratuito, Plano Plus ou Plano Plus+):',
        ],
        bullets: [
          'Requisições por minuto: define quantas consultas válidas o serviço pode atender em um minuto calendário — sua primeira barreira contra rajadas ou integrações presas.',
          'Requisições por hora: limita o volume total em uma hora para evitar que uma automação agressiva consuma o orçamento do dia em poucos minutos.',
          'Requisições diárias: estabelece o máximo diário de um serviço específico para que ele não esgote a cota compartilhada dos outros serviços da conta.',
          'Tetos máximos por plano: no Plano gratuito e no Plano Plus você pode configurar até 20 requisições/minuto, 150/hora e 400/dia (com saldo mensal compartilhado de 1.000 requisições). No Plano Plus+ o teto configurável sobe para 120 requisições/minuto, 1.500/hora e 5.000/dia (25.000 requisições mensais).',
          'Aplicação imediata: as regras entram em vigor assim que você clica em «Salvar». Ao ultrapassar qualquer um desses limites ou a cota mensal da conta, o motor retorna HTTP 429 sem consultar o catálogo.',
        ],
      },
      {
        id: 'bloqueio-anti-rajadas',
        number: '03',
        title: 'Bloqueio anti-rajadas inteligente',
        paragraphs: [
          'Mesmo com um limite por minuto baixo, um atacante ou script em loop pode disparar dezenas de chamadas dentro de um único segundo. Para conter esse pico antes que ele afete sua cota, Limitar conta com a chave «Bloqueio anti-rajadas» em três camadas automáticas:',
        ],
        bullets: [
          'Camada 1 — Controle instantâneo por segundo: bloqueia rajadas acima de 8 requisições por segundo ou 12 em 3 segundos nos planos Gratuito e Plus (ou acima de 25 por segundo e 40 em 3 segundos no Plus+).',
          'Camada 2 — Detector de loops idênticos: se um cliente enviar 5 ou mais chamadas exatamente iguais (mesmo serviço, busca e categoria) em 5 segundos, as repetições são bloqueadas com HTTP 429 e cabeçalho Retry-After.',
          'Camada 3 — Resfriamento por insistência: se um cliente ignorar os retornos HTTP 429 e insistir 3 ou mais vezes em 15 segundos, o serviço aplica um resfriamento automático de 30 segundos para cortar a saturação.',
        ],
      },
      {
        id: 'seguranca-rapida-post-e-rotacao',
        number: '04',
        title: 'Segurança rápida com assinatura POST, Esquema e Rotar',
        paragraphs: [
          'Sua API Key identifica o serviço, mas se alguém descobrir seu endpoint e sua chave — ou se você quiser garantir que apenas o seu servidor autorizado consulte o serviço — a Segurança rápida adiciona validação criptográfica HMAC-SHA256 sobre o corpo JSON da requisição.',
          'O Search Link gera automaticamente uma chave secreta de 46 caracteres (com prefixo sl_core_) e exibe o nome exato do cabeçalho (X-SearchLink-Signature), que pode ser copiado com um toque abaixo do campo da chave.',
        ],
        bullets: [
          'Modo de espera sem atrito: inicialmente, enquanto nenhum servidor tiver enviado um POST válido assinado, a Segurança rápida permanece aguardando e as chamadas padrão com API Key seguem funcionando normalmente para não quebrar integrações existentes.',
          'Ativação automática no primeiro POST assinado: no instante em que seu servidor privado envia o primeiro POST em JSON com o cabeçalho X-SearchLink-Signature em HMAC-SHA256 hexadecimal gerado com a chave secreta, a Segurança rápida passa a exigir assinatura para esse serviço.',
          'Bloqueio total de terceiros (HTTP 403): depois de armada, qualquer chamada que não seja um POST devidamente assinado — incluindo requisições GET ou chamadas sem assinatura — é rejeitada na hora com HTTP 403 sem consultar o catálogo nem gastar sua cota.',
          'Esquema dedicado: abaixo de «Salvar», o link «Esquema» mostra o guia passo a passo e um exemplo JSON completo para conectar a assinatura com facilidade.',
          'Rotar chave secreta: ao clicar em «Rotar» abaixo de «Salvar», uma nova chave secreta de 46 caracteres é criada, a anterior deixa de valer imediatamente e a Segurança rápida é desconectada automaticamente (voltando a aceitar chamadas normais com API Key) até que o seu servidor envie a primeira assinatura válida com a nova chave.',
        ],
        table: {
          headers: ['Controle', 'O que protege', 'Como atua', 'Impacto na cota'],
          rows: [
            {
              category: 'Limitar (min / hora / dia)',
              collectedData: 'Volume sustentado por serviço',
              processor: 'Retorna HTTP 429 ao atingir o limite configurado ou do plano',
              retention: 'Chamadas bloqueadas não consomem cota',
            },
            {
              category: 'Bloqueio anti-rajadas',
              collectedData: 'Picos por segundo, loops e bots insistentes',
              processor: 'Ativa freio instantâneo e resfriamento de 30s (HTTP 429)',
              retention: 'Protege a cota mensal antes da contagem',
            },
            {
              category: 'Segurança rápida (POST)',
              collectedData: 'Autenticidade de origem do servidor',
              processor: 'Valida HMAC-SHA256 em X-SearchLink-Signature ou devolve HTTP 403',
              retention: 'Zero consumo de cota em tentativas sem assinatura',
            },
            {
              category: 'Rotar (Segurança rápida)',
              collectedData: 'Recuperação de chave e desconexão segura',
              processor: 'Invalida a chave antiga e desarma a assinatura até novo POST válido',
              retention: 'Sem impacto; mantém a continuidade operacional',
            },
            {
              category: 'Suspender',
              collectedData: 'Disponibilidade imediata do serviço',
              processor: 'Pausa todo o tráfego com HTTP 503 e temporizador ou mensagem opcional',
              retention: 'Zero consumo de cota mensal durante a pausa',
            },
          ],
        },
      },
      {
        id: 'suspender-trafego-503',
        number: '05',
        title: 'Suspender tráfego de emergência (HTTP 503)',
        paragraphs: [
          'Quando você precisa interromper imediatamente todas as consultas de um serviço — seja para conter um ataque em massa, ajustar seus bots ou deixar uma integração inativa em manutenção —, acesse Tráfego → Suspender.',
          'Ao abrir Suspender, você vê o nome do serviço, sua API Key com botões para mostrar/ocultar e copiar, e um botão azul «Suspender». Enquanto o serviço estiver ativo, as chaves extras ficam ocultas para manter a tela limpa. Assim que você clica em «Suspender», o botão fica vermelho com o texto «Retomar» e os dois interruptores opcionais são exibidos:',
        ],
        bullets: [
          'Pausa imediata com HTTP 503 Service Unavailable: qualquer requisição enviada ao serviço pausado recebe HTTP 503 na hora, antes de consultar o catálogo, acionar anti-rajadas ou descontar qualquer cota mensal. Clique em «Retomar» sempre que quiser reativar manualmente.',
          'Tempo de ativação automática (temporizador sem UTC): ao ligar esse interruptor, você informa Horas, Minutos e Segundos; as alterações são salvas automaticamente ao tocar fora (no celular) ou sair do campo / pressionar Enter (no computador), e basta tocar na contagem abaixo para editar. Por ser contagem regressiva pura, nunca depende de fuso horário ou UTC, envia o cabeçalho Retry-After e reativa sozinho ao zerar.',
          'Mensagem personalizada no 503: ao ligar o segundo interruptor, você digita seu aviso e ele salva automaticamente ao tocar fora ou sair do campo; para editar depois, toque no texto exibido abaixo do interruptor. Desligando o interruptor, volta a mensagem padrão.',
        ],
      },
      {
        id: 'o-que-fazer-em-ciberataque',
        number: '06',
        title: 'O que fazer diante de um ciberataque ou tráfego anormal',
        paragraphs: [
          'Se você perceber um aumento incomum em «Por hora» ou «No dia», ou suspeitar que um bot externo está atacando seu endpoint, siga esta sequência para conter o problema imediatamente:',
        ],
        bullets: [
          '1. Corte o ataque na hora com Suspender se for massivo: se precisar pausar tudo sem gastar cota enquanto investiga ou ajusta assinaturas no servidor, entre em Tráfego → Suspender e clique em «Suspender» para devolver HTTP 503 (com ou sem temporizador automático).',
          '2. Confirme o serviço afetado em Tráfego: observe os cartões «Por hora» e «No dia» para identificar qual serviço concentra o pico.',
          '3. Ative o Bloqueio anti-rajadas e ajuste Limitar: abra Limitar, ligue «Bloqueio anti-rajadas» caso esteja desligado, reduza temporariamente os tetos por minuto, hora e dia ao mínimo necessário para sua operação real e clique em «Salvar».',
          '4. Arme a Segurança rápida a partir do seu servidor: se o serviço ainda aceitava requisições abertas e você precisa bloquear na hora quem copiou sua API Key, configure seu backend privado para enviar buscas via POST assinadas com a chave de Segurança rápida e X-SearchLink-Signature. A partir da primeira assinatura válida, qualquer invasor sem essa chave privada recebe HTTP 403 sem gastar sua cota.',
          '5. Rotacione credenciais expostas: se suspeitar que a chave secreta vazou em logs ou repositórios, use «Rotar» para invalidá-la na hora, atualize a variável no seu servidor e envie um novo POST assinado. Se a API Key pública também foi exposta, rotacione em Ver API.',
          '6. Proteção automática adicional por IP: o Search Link bloqueia automaticamente por 10 minutos (HTTP 429) qualquer IP que acumule 6 ou mais respostas não autorizadas (401 ou 403) em 60 segundos.',
        ],
      },
      {
        id: 'relacao-com-outras-documentacoes',
        number: '07',
        title: 'Planos, Modo Agência e documentações relacionadas',
        paragraphs: [
          'As regras configuradas em Tráfego valem especificamente para os endpoints servidos pelo Search Link Core. Caso tenha conectado sua própria infraestrutura no Modo Agência, as consultas de catálogo passam a rodar diretamente no seu servidor externo, onde você deve manter limites e validações equivalentes.',
          'O uso responsável de endpoints, cotas e proteções também segue nossos Termos e condições, Políticas de privacidade e uso e Propriedade intelectual, limites e responsabilidade. Conforme novos recursos de Tráfego forem lançados, esta documentação será atualizada.',
        ],
      },
    ],
    footerNote:
      'Search Link · Documentação oficial de Tráfego, limites, Bloqueio anti-rajadas, Suspender e Segurança rápida.',
  },
};
