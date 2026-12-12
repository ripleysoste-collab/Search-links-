import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const SUBSCRIPTIONS_DOC_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Documentación de suscripciones',
    documentCategory:
      'Guía oficial de planes, precios, diferencias técnicas, ciclos de facturación y límites operativos',
    effectiveLabel: 'Última actualización',
    effectiveDate: '2 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo:
      'Planes BotVex API · Gratuito ($0), Plus ($9), Plus+ ($15), Pro ($29) y Pro+ ($49)',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Esta documentación oficial explica la estructura completa de suscripciones de BotVex API: cuánto cuesta cada plan, qué capacidades exactas incluye, qué diferencia técnicamente a un nivel de otro, cómo funcionan la facturación mensual, los cambios de plan, las cancelaciones, el reinicio de cuotas, el uso de tu propio servidor y las reglas de cumplimiento.',
    sections: [
      {
        id: 'vision-general-y-tabla-comparativa',
        number: '01',
        title: 'Visión general y tabla comparativa de los cinco planes',
        paragraphs: [
          'BotVex API organiza su infraestructura en cinco niveles progresivos diseñados para acompañar desde una primera prueba personal hasta operaciones comerciales continuas con múltiples tiendas, integraciones conversacionales y servidores externos sincronizados.',
          'Todos los planes se cobran en dólares estadounidenses (USD) bajo modalidad mensual sin permanencia mínima obligatoria, y cada nivel incrementa de forma transparente la capacidad de almacenamiento visual, el número de servicios activos, el tráfico mensual en BotVex API, la tolerancia ante ráfagas, el volumen de ediciones de imagen, el banco público, la generación de imágenes con IA y las consultas a BotVex IA.',
        ],
        table: {
          headers: ['Plan y precio', 'Imágenes y servicios', 'Core API y velocidad', 'IA y herramientas'],
          rows: [
            {
              category: 'Gratuito — $0/mes',
              collectedData: '20 imágenes · 3 servicios activos',
              processor: '1,000 req/mes · 20/min · 150/h · 400/día · 8 req/s (12 en 3s)',
              retention: '2 ediciones/mes · Banco 1/3 min · Sin IA img · 5 BotVex IA/día',
            },
            {
              category: 'Plus — $9/mes',
              collectedData: '80 imágenes · 5 servicios activos',
              processor: '8,000 req/mes · 60/min · 600/h · 2,000/día · 15 req/s (25 en 3s)',
              retention: '12 ediciones/mes (2/día) · Banco 8/min · 3 img IA/día · 20 BotVex IA/día + Servidor propio',
            },
            {
              category: 'Plus+ — $15/mes',
              collectedData: '160 imágenes · 10 servicios activos',
              processor: '25,000 req/mes · 120/min · 1,500/h · 5,000/día · 25 req/s (40 en 3s)',
              retention: '30 ediciones/mes (5/día) · Banco 15/min · 8 img IA/día · 50 BotVex IA/día + Servidor propio',
            },
            {
              category: 'Pro — $29/mes',
              collectedData: '350 imágenes · 20 servicios activos',
              processor: '75,000 req/mes · 200/min · 3,000/h · 12,000/día · 40 req/s (65 en 3s)',
              retention: '75 ediciones/mes (10/día) · Banco 20/min · 15 img IA/día · 120 BotVex IA/día + Servidor propio',
            },
            {
              category: 'Pro+ — $49/mes',
              collectedData: '600 imágenes · 50 servicios activos',
              processor: '150,000 req/mes · 300/min · 6,000/h · 25,000/día · 60 req/s (100 en 3s)',
              retention: '150 ediciones/mes (20/día) · Banco 30/min · 30 img IA/día · 250 BotVex IA/día + Servidor propio',
            },
          ],
        },
      },
      {
        id: 'precios-y-que-incluye-cada-nivel',
        number: '02',
        title: 'Cuánto cuesta cada plan y a qué operación responde',
        paragraphs: [
          'Cada suscripción refleja el costo real de cómputo, almacenamiento multimedia optimizado en R2, protección de tráfico en tiempo real y modelos de inteligencia artificial asignados a tu cuenta:',
        ],
        bullets: [
          'Plan Gratuito ($0 USD/mes): orientado a evaluación real sin tarjeta. Permite subir o extraer hasta 20 imágenes repartidas en hasta 3 servicios activos, probar 1,000 peticiones mensuales en BotVex API, usar 2 ediciones de prueba/mes, acceder al banco público con enfriamiento de 3 minutos y realizar 5 consultas diarias en BotVex IA.',
          'Plan Plus ($9 USD/mes): nivel inicial de pago para tiendas pequeñas y proyectos reales. Multiplica por 4 el límite de imágenes (80) y por 8 las peticiones Core (8,000/mes), habilita 5 servicios, 12 ediciones de imagen/mes (2/día), 3 imágenes generadas con IA al día, 20 consultas diarias de BotVex IA, exportación PDF de tráfico, Seguridad rápida HMAC y Conecta tu servidor ilimitado.',
          'Plan Plus+ ($15 USD/mes): equilibrio ideal para comercios activos con catálogo dinámico. Duplica imágenes frente a Plus (160) y servicios (10), triplica con creces las peticiones Core (25,000/mes) con topes de 120/min · 1,500/h · 5,000/día, sube a 30 ediciones/mes (5/día), 8 imágenes IA/día, 15 búsquedas/min en banco público y 50 consultas diarias en BotVex IA.',
          'Plan Pro ($29 USD/mes): diseñado para marcas en crecimiento, bots de alta demanda y catálogos extensos. Escala a 350 imágenes totales, 20 servicios activos, 75,000 peticiones Core/mes (200/min · 3,000/h · 12,000/día), anti-ráfagas hasta 40 req/s (65 en 3s), 75 ediciones/mes (10/día), 15 imágenes IA/día, 20 búsquedas/min y 120 consultas diarias en BotVex IA.',
          'Plan Pro+ ($49 USD/mes): máxima capacidad para agencias, integradores multi-cliente y operaciones continuas. Entrega 600 imágenes totales, 50 servicios activos, 150,000 peticiones Core/mes (300/min · 6,000/h · 25,000/día), anti-ráfagas hasta 60 req/s (100 en 3s), 150 ediciones/mes (20/día), 30 imágenes IA/día, 30 búsquedas/min en banco público y 250 consultas diarias en BotVex IA.',
        ],
      },
      {
        id: 'que-diferencia-un-plan-de-otro',
        number: '03',
        title: 'Qué diferencia exactamente un plan de otro',
        paragraphs: [
          'Aunque los cuatro planes de pago comparten acceso a funciones profesionales clave como Conecta tu servidor, Modo Agencia, Mi tienda, Seguridad rápida por firma HMAC-SHA256, Suspender (HTTP 503), Filtrar tráfico y exportación PDF/JSON/ZIP, la diferencia práctica entre niveles está en seis ejes medibles:',
        ],
        bullets: [
          '1. Salto de Gratuito a Plus ($0 → $9): no es solo una función extra; marca el paso de prueba limitada a infraestructura comercial. Plus desbloquea generar imágenes con IA (3/día), Conecta tu servidor (peticiones ilimitadas en tu propia máquina), Modo Agencia, Seguridad rápida HMAC, reportes PDF de tráfico, 8 veces más tráfico Core (8,000 req/mes) y elimina la espera de 3 minutos en el banco público.',
          '2. Capacidad de catálogo y segmentación (20 → 80 → 160 → 350 → 600 imágenes y 3 → 5 → 10 → 20 → 50 servicios): a medida que gestionas más líneas de producto, sucursales o clientes, necesitas más servicios independientes con su propia API Key, tienda y estadísticas.',
          '3. Techo mensual y simultaneidad en BotVex API (1k → 8k → 25k → 75k → 150k/mes): un chatbot o sitio con picos de visitas simultáneas exige ventanas por minuto/hora amplias y mayor tolerancia anti-ráfagas (de 8 req/s en Gratuito hasta 60 req/s en Pro+) para no devolver HTTP 429 en momentos pico.',
          '4. Mantenimiento visual con Edición de imágenes (2 → 12 → 30 → 75 → 150/mes): cada actualización individual de foto de producto consume un evento de edición validado con mapeo limpio e intercambio atómico.',
          '5. Creación visual con Generar imágenes con IA (0 → 3 → 8 → 15 → 30 imágenes/día): disponible exclusivamente desde Plan Plus, escalando el margen creativo diario sin depender de bancos externos.',
          '6. Volumen conversacional en BotVex IA (5 → 20 → 50 → 120 → 250 consultas/día): permite validar, probar y operar catálogos asistidos por IA con mayor intensidad diaria según el tamaño del equipo.',
        ],
      },
      {
        id: 'facturacion-renovacion-upgrades-y-cancelacion',
        number: '04',
        title: 'Facturación, renovación mensual, cambios de plan y cancelación',
        paragraphs: [
          'BotVex API aplica reglas claras y predecibles durante todo el ciclo de vida de tu suscripción, alineadas con nuestros Términos y condiciones:',
        ],
        bullets: [
          'Ciclo mensual transparente: cada suscripción de pago se calcula por periodos mensuales de 30 días o ciclo mensual calendario desde el alta, con renovación automática salvo que decidas cancelar antes de la fecha de corte.',
          'Subir de plan (Upgrade): el cambio se aplica de inmediato. Tu nuevo techo de imágenes, servicios, peticiones mensuales, ediciones, generación con IA y BotVex IA queda habilitado al instante sin perder API Keys, URLs públicas ni configuraciones previas.',
          'Bajar de plan (Downgrade): puedes programar el cambio a un nivel inferior o a Gratuito antes del cierre de tu ciclo vigente; conservarás las capacidades del plan ya pagado hasta terminar el periodo abonado.',
          'Qué ocurre si al bajar superas el nuevo límite: no eliminamos ni apagamos tus servicios o imágenes existentes porque corresponden a contenido que ya pagaste. Tus endpoints siguen vivos y respondiendo en lectura sujetos a las peticiones y velocidad de tu plan actual, y únicamente se bloquea crear servicios nuevos o subir/extraer imágenes adicionales hasta que depures el excedente o reactives un plan acorde. Puedes ver todos los ejemplos prácticos en Documentación de pagos y clientes.',
          'Cancelación sin penalizaciones: puedes cancelar en cualquier momento sin recargos. Al concluir el periodo pagado, la cuenta pasa al plan Gratuito y funciones exclusivas de pago como Conecta tu servidor y generación de imágenes IA quedan pausadas hasta una nueva suscripción.',
        ],
      },
      {
        id: 'reinicio-de-cuotas-y-servidor-propio',
        number: '05',
        title: 'Reinicio de cuotas, ventanas UTC y relación con Conecta tu servidor',
        paragraphs: [
          'Para evitar sorpresas operativas, todas las métricas de consumo se miden con reglas uniformes de reinicio temporal y separación estricta entre tráfico servido por BotVex API y tráfico servido por tu propia infraestructura:',
        ],
        bullets: [
          'Ventanas instantáneas y diarias (UTC): los límites por minuto, hora y día en BotVex API, así como los topes diarios de ediciones de imagen, generación de imágenes con IA y consultas de BotVex IA, se reinician automáticamente al cierre de cada ventana UTC (00:00 UTC para contadores diarios).',
          'Cuota mensual: el contador mensual de peticiones de BotVex API y el tope mensual de ediciones de imagen se reinician al iniciar cada nuevo ciclo mensual.',
          'Peticiones protegidas contra abuso: como detalla Documentación de tráfico, las peticiones bloqueadas antes del procesamiento por Seguridad rápida (HTTP 403), Suspender (HTTP 503), Limitar o Bloqueo anti-ráfagas (HTTP 429) no consumen tu cuota mensual de consultas exitosas.',
          'Conecta tu servidor (desde Plus hasta Pro+): cuando vinculas tu propio servidor para atender consultas localmente mediante sincronización en vivo, las búsquedas servidas desde tu propio hardware son ilimitadas y no consumen la bolsa mensual de BotVex API. No obstante, el alojamiento de imágenes en R2, la edición de imágenes, el banco público, la generación con IA y BotVex IA siguen regidos por las cuotas de tu plan.',
        ],
      },
      {
        id: 'cumplimiento-uso-historico-y-privacidad',
        number: '06',
        title: 'Registro histórico antifraude, uso justo y políticas vinculadas',
        paragraphs: [
          'La integridad de las cuotas garantiza la estabilidad del servicio para todos los usuarios. En el nivel Gratuito, el consumo histórico asociado al correo electrónico y a señales antifraude se conserva en registro técnico conforme a nuestras Políticas de privacidad y uso para impedir el reinicio artificial de cuotas borrando y recreando cuentas.',
          'Asimismo, todo archivo subido, editado o generado mediante IA y toda URL procesada están sujetos a nuestras Políticas de contenido y a Propiedad intelectual, límites y responsabilidad. El incumplimiento grave de contenido prohibido o ataques deliberados a la infraestructura puede conllevar suspensión de servicio o terminación de cuenta sin derecho a reembolso.',
        ],
      },
      {
        id: 'como-elegir-y-guias-por-plan',
        number: '07',
        title: 'Cómo elegir el plan correcto según tus objetivos',
        paragraphs: [
          'Antes de seleccionar una suscripción, evalúa cuatro variables concretas: cuántas imágenes totales manejará tu inventario, si conectarás tu propio servidor o dependerás 100% de BotVex API, con qué frecuencia editarás fotografías o generarás recursos con IA, y cuántos clientes o bots consultarán simultáneamente tus endpoints.',
          'Si estás validando una idea o primer catálogo pequeño, inicia en Gratuito. Si operas una tienda real o quieres usar tu servidor propio e IA visual, Plus o Plus+ cubren la gran mayoría de comercios. Si gestionas alto tráfico continuo o varias marcas en Modo Agencia, Pro y Pro+ ofrecen el margen por segundo y el volumen mensual necesarios sin cuellos de botella. En la interfaz de Planes BotVex API encontrarás además la documentación individual detallada de cada uno de los cinco planes.',
        ],
      },
    ],
    footerNote:
      'Documento oficial de suscripciones de BotVex API. Las condiciones legales y operativas se complementan con Documentación de pagos y clientes, Políticas de reembolso, Términos y condiciones, Políticas de privacidad y uso, Documentación de tráfico y Documentación de ediciones de imágenes.',
  },
  en: {
    documentTitle: 'Subscriptions documentation',
    documentCategory:
      'Official guide to plans, pricing, technical differences, billing cycles, and operational quotas',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 2, 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Scope',
    appliesTo:
      'BotVex API Plans · Free ($0), Plus ($9), Plus+ ($15), Pro ($29), and Pro+ ($49)',
    backLabel: 'Close',
    tocHeading: 'Table of contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This official documentation explains the complete BotVex API subscription structure: what each plan costs, exact technical capabilities included, what separates one tier from another, and how monthly billing, plan changes, cancellations, quota resets, Connect your server, and fair-use compliance work.',
    sections: [
      {
        id: 'overview-and-comparison-table',
        number: '01',
        title: 'Overview and full comparison across all five plans',
        paragraphs: [
          'BotVex API organizes its infrastructure into five progressive tiers built to scale smoothly from a first personal catalog test up to high-volume commercial stores, automated chatbots, and synced agency servers.',
          'All paid plans are billed in USD on a monthly cycle with no mandatory lock-in contracts. Each step expands image capacity, active services, monthly BotVex API requests, burst resilience, image editing allowances, public bank speed, daily AI image generation, and daily BotVex AI queries.',
        ],
        table: {
          headers: ['Plan & price', 'Images & services', 'Core API & speed', 'AI & tools'],
          rows: [
            {
              category: 'Free — $0/mo',
              collectedData: '20 images · 3 active services',
              processor: '1,000 req/mo · 20/min · 150/hr · 400/day · 8 req/s (12 per 3s)',
              retention: '2 trial edits/mo · Bank 1/3 min · No AI gen · 5 BotVex AI/day',
            },
            {
              category: 'Plus — $9/mo',
              collectedData: '80 images · 5 active services',
              processor: '8,000 req/mo · 60/min · 600/hr · 2,000/day · 15 req/s (25 per 3s)',
              retention: '12 edits/mo (2/day) · Bank 8/min · 3 AI img/day · 20 BotVex AI/day + Own server',
            },
            {
              category: 'Plus+ — $15/mo',
              collectedData: '160 images · 10 active services',
              processor: '25,000 req/mo · 120/min · 1,500/hr · 5,000/day · 25 req/s (40 per 3s)',
              retention: '30 edits/mo (5/day) · Bank 15/min · 8 AI img/day · 50 BotVex AI/day + Own server',
            },
            {
              category: 'Pro — $29/mo',
              collectedData: '350 images · 20 active services',
              processor: '75,000 req/mo · 200/min · 3,000/hr · 12,000/day · 40 req/s (65 per 3s)',
              retention: '75 edits/mo (10/day) · Bank 20/min · 15 AI img/day · 120 BotVex AI/day + Own server',
            },
            {
              category: 'Pro+ — $49/mo',
              collectedData: '600 images · 50 active services',
              processor: '150,000 req/mo · 300/min · 6,000/hr · 25,000/day · 60 req/s (100 per 3s)',
              retention: '150 edits/mo (20/day) · Bank 30/min · 30 AI img/day · 250 BotVex AI/day + Own server',
            },
          ],
        },
      },
      {
        id: 'pricing-and-tier-fit',
        number: '02',
        title: 'Plan pricing and operational scope',
        paragraphs: [
          'Every subscription reflects the real allocation of managed R2 storage, low-latency Core API compute, anti-burst protection, and AI model quotas assigned to your account:',
        ],
        bullets: [
          'Free Plan ($0/mo): built for evaluation without payment details. Includes 20 total images across up to 3 active services, 1,000 BotVex API requests/month, 2 trial image edits/month, public bank access with a 3-minute cooldown, and 5 BotVex AI queries/day.',
          'Plus Plan ($9/mo): true paid entry tier for live small stores and serious side projects. Multiplies images 4x (80) and Core requests 8x (8,000/mo), unlocks 5 services, 12 image edits/month (2/day), 3 AI generated images/day, 20 BotVex AI queries/day, PDF traffic reports, HMAC fast security, and unlimited Connect your server.',
          'Plus+ Plan ($15/mo): balanced tier for active businesses with daily traffic. Doubles images (160) and services (10) over Plus, exceeds 3x Core volume (25,000/mo) at 120/min · 1,500/hr · 5,000/day, raises edits to 30/mo (5/day), AI generation to 8 images/day, public bank to 15 searches/min, and BotVex AI to 50 queries/day.',
          'Pro Plan ($29/mo): designed for growing brands, busy assistants, and multi-catalog operations. Scales to 350 images, 20 services, 75,000 Core requests/month (200/min · 3,000/hr · 12,000/day), 40 req/s burst tolerance, 75 edits/mo (10/day), 15 AI images/day, and 120 BotVex AI queries/day.',
          'Pro+ Plan ($49/mo): maximum capacity for agencies and continuous high-concurrency operations. Delivers 600 images, 50 services, 150,000 Core requests/month (300/min · 6,000/hr · 25,000/day), 60 req/s (100 per 3s) anti-burst, 150 edits/mo (20/day), 30 AI images/day, 30 bank searches/min, and 250 BotVex AI queries/day.',
        ],
      },
      {
        id: 'key-differences-between-plans',
        number: '03',
        title: 'What separates one plan from another',
        paragraphs: [
          'While all four paid plans include Connect your server, Agency Mode, My store, HMAC-SHA256 fast security, Suspend (HTTP 503), Traffic Filtering, and PDF/JSON/ZIP exports, six concrete dimensions separate each tier:',
        ],
        bullets: [
          '1. Free to Plus ($0 → $9): moves from evaluation into production. Plus adds AI image generation (3/day), unlimited self-hosted requests via Connect your server, Agency Mode, HMAC fast security, PDF traffic reports, 8x Core volume, and removes the 3-minute public bank cooldown.',
          '2. Catalog & multi-service scale (20 → 80 → 160 → 350 → 600 images; 3 → 5 → 10 → 20 → 50 services): crucial when separating brands, product lines, or client stores under distinct API Keys.',
          '3. Core concurrency & monthly headroom (1k → 8k → 25k → 75k → 150k req/mo): higher tiers lift per-minute/hour/day thresholds and anti-burst limits (up to 60 req/s on Pro+) so traffic spikes do not trigger HTTP 429.',
          '4. Visual maintenance via Image Editing (2 → 12 → 30 → 75 → 150 edits/mo): every single product photo replacement runs atomic mapping and R2 cleanup.',
          '5. AI Image Generation allowance (0 → 3 → 8 → 15 → 30 images/day): exclusive to paid plans from Plus upward.',
          '6. BotVex AI daily depth (5 → 20 → 50 → 120 → 250 queries/day): supports heavier live assistant testing and customer interactions.',
        ],
      },
      {
        id: 'billing-upgrades-downgrades-cancellation',
        number: '04',
        title: 'Billing cycles, upgrades, downgrades, and cancellations',
        paragraphs: [
          'Subscription transitions follow clear, predictable SaaS rules aligned with our Terms and Conditions:',
        ],
        bullets: [
          'Monthly billing cycle: paid tiers renew on a monthly cycle in USD and can be canceled anytime prior to renewal with no exit fees.',
          'Instant upgrades: moving to a higher plan activates your expanded quotas immediately without changing existing API Keys, URLs, or services.',
          'Scheduled downgrades: stepping down to a lower tier or Free takes effect at the end of your current paid period so you keep what you already paid for until cycle close.',
          'Over-limit handling after downgrade: existing services and images are never deleted or shut off abruptly because you already paid to create them. Endpoints stay live for read queries under your active plan throughput caps, while creating new services or uploading additional images is blocked until usage fits within your plan or you upgrade again. See Customer & Payments Documentation for every billing scenario.',
          'Cancellation: canceling returns the account to the Free plan at period end and pauses paid-only capabilities such as Connect your server sync and AI image generation.',
        ],
      },
      {
        id: 'quota-resets-and-own-server',
        number: '05',
        title: 'Quota resets, UTC windows, and Connect your server',
        paragraphs: [
          'Usage windows reset deterministically in UTC, and requests handled by your own hardware are accounted separately from BotVex API cloud requests:',
        ],
        bullets: [
          'Instant & daily UTC windows: per-minute, per-hour, daily Core caps, daily image edit caps, daily AI generation caps, and daily BotVex AI caps reset automatically at 00:00 UTC.',
          'Monthly quotas: monthly Core API volume and monthly image edit allowances reset on each new monthly billing cycle.',
          'Rejected traffic does not waste quota: requests stopped by Fast Security (HTTP 403), Suspend (HTTP 503), Rate Limiting, or Anti-Burst (HTTP 429) do not consume successful monthly Core quota.',
          'Connect your server (Plus through Pro+): catalog queries served by your own server via live sync are unlimited on your hardware and do not deduct from BotVex API cloud request quota. R2 storage, image editing, public bank, AI generation, and BotVex AI still follow your tier quotas.',
        ],
      },
      {
        id: 'fair-use-and-linked-policies',
        number: '06',
        title: 'Anti-abuse ledger, fair use, and linked policies',
        paragraphs: [
          'To protect platform stability, historical Free-tier usage metrics linked to an account email may remain recorded in our anti-abuse ledger in accordance with our Privacy and Usage Policies so free quotas cannot be bypassed via repeated account deletion.',
          'All uploaded, edited, or AI-generated assets remain governed by our Content Policies and Intellectual Property, Limits, and Liability.',
        ],
      },
      {
        id: 'choosing-the-right-tier',
        number: '07',
        title: 'Choosing the right plan and per-tier guides',
        paragraphs: [
          'Pick your tier based on total image count, whether you rely on BotVex API servers or self-hosting, daily visual edits/AI creation volume, and peak request concurrency.',
          'You can inspect the dedicated breakdown for each of the five plans directly inside the BotVex API Plans interface.',
        ],
      },
    ],
    footerNote:
      'Official BotVex API subscriptions documentation. Governed alongside Customer & Payments Documentation, Refund Policy, Terms and Conditions, Privacy and Usage Policies, Traffic documentation, and Image editing documentation.',
  },
  pt: {
    documentTitle: 'Documentação de assinaturas',
    documentCategory:
      'Guia oficial de planos, preços, diferenças técnicas, faturamento mensal e limites operacionais',
    effectiveLabel: 'Última atualização',
    effectiveDate: '2 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Âmbito',
    appliesTo:
      'Planos BotVex API · Gratuito ($0), Plus ($9), Plus+ ($15), Pro ($29) e Pro+ ($49)',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Esta documentação oficial explica toda a estrutura de assinaturas do BotVex API: quanto custa cada plano, quais recursos exatos inclui, o que diferencia tecnicamente um nível do outro e como funcionam o faturamento mensal, upgrades, downgrades, cancelamentos, reinício de cotas e conexão com seu próprio servidor.',
    sections: [
      {
        id: 'visao-geral-e-tabela-comparativa',
        number: '01',
        title: 'Visão geral e tabela comparativa dos cinco planos',
        paragraphs: [
          'O BotVex API organiza sua infraestrutura em cinco níveis progressivos, do primeiro teste gratuito até operações comerciais contínuas com dezenas de serviços e servidores sincronizados.',
          'Todos os planos pagos são cobrados em USD por ciclo mensal sem fidelidade obrigatória.',
        ],
        table: {
          headers: ['Plano e preço', 'Imagens e serviços', 'Core API e velocidade', 'IA e ferramentas'],
          rows: [
            {
              category: 'Gratuito — $0/mês',
              collectedData: '20 imagens · 3 serviços ativos',
              processor: '1.000 req/mês · 20/min · 150/h · 400/dia · 8 req/s (12 em 3s)',
              retention: '2 edições/mês · Banco 1/3 min · Sem IA img · 5 BotVex IA/dia',
            },
            {
              category: 'Plus — $9/mês',
              collectedData: '80 imagens · 5 serviços ativos',
              processor: '8.000 req/mês · 60/min · 600/h · 2.000/dia · 15 req/s (25 em 3s)',
              retention: '12 edições/mês (2/dia) · Banco 8/min · 3 img IA/dia · 20 BotVex IA/dia + Servidor próprio',
            },
            {
              category: 'Plus+ — $15/mês',
              collectedData: '160 imagens · 10 serviços ativos',
              processor: '25.000 req/mês · 120/min · 1.500/h · 5.000/dia · 25 req/s (40 em 3s)',
              retention: '30 edições/mês (5/dia) · Banco 15/min · 8 img IA/dia · 50 BotVex IA/dia + Servidor próprio',
            },
            {
              category: 'Pro — $29/mês',
              collectedData: '350 imagens · 20 serviços ativos',
              processor: '75.000 req/mês · 200/min · 3.000/h · 12.000/dia · 40 req/s (65 em 3s)',
              retention: '75 edições/mês (10/dia) · Banco 20/min · 15 img IA/dia · 120 BotVex IA/dia + Servidor próprio',
            },
            {
              category: 'Pro+ — $49/mês',
              collectedData: '600 imagens · 50 serviços ativos',
              processor: '150.000 req/mês · 300/min · 6.000/h · 25.000/dia · 60 req/s (100 em 3s)',
              retention: '150 edições/mês (20/dia) · Banco 30/min · 30 img IA/dia · 250 BotVex IA/dia + Servidor próprio',
            },
          ],
        },
      },
      {
        id: 'precos-e-escopo-de-cada-plano',
        number: '02',
        title: 'Quanto custa cada plano e o que ele entrega',
        paragraphs: [
          'Cada assinatura dimensiona armazenamento gerenciado, capacidade da API BotVex API, proteção anti-rajadas e uso diário de IA:',
        ],
        bullets: [
          'Plano Gratuito ($0/mês): 20 imagens, até 3 serviços, 1.000 requisições/mês, 2 edições de teste/mês, banco público a cada 3 minutos e 5 consultas/dia no BotVex IA.',
          'Plano Plus ($9/mês): 80 imagens, 5 serviços, 8.000 requisições/mês, 12 edições/mês (2/dia), 3 imagens geradas com IA/dia, 20 consultas BotVex IA/dia, PDF de tráfego, HMAC e Conecte seu servidor ilimitado.',
          'Plano Plus+ ($15/mês): 160 imagens, 10 serviços, 25.000 requisições/mês, 30 edições/mês (5/dia), 8 imagens IA/dia, 15 buscas/min no banco e 50 consultas/dia no BotVex IA.',
          'Plano Pro ($29/mês): 350 imagens, 20 serviços, 75.000 requisições/mês, 40 req/s anti-rajadas, 75 edições/mês (10/dia), 15 imagens IA/dia e 120 consultas/dia no BotVex IA.',
          'Plano Pro+ ($49/mês): 600 imagens, 50 serviços, 150.000 requisições/mês, 60 req/s anti-rajadas, 150 edições/mês (20/dia), 30 imagens IA/dia e 250 consultas/dia no BotVex IA.',
        ],
      },
      {
        id: 'diferencas-entre-planos',
        number: '03',
        title: 'O que diferencia um plano do outro',
        paragraphs: [
          'A evolução entre os cinco níveis se concentra em seis pilares operacionais:',
        ],
        bullets: [
          'Salto do Gratuito para o Plus ($0 → $9): libera geração de imagens com IA (3/dia), Conecte seu servidor ilimitado, Modo Agência, segurança rápida HMAC, PDF de tráfego e 8x mais chamadas Core.',
          'Escala de imagens e serviços (20 → 80 → 160 → 350 → 600 imagens; 3 → 5 → 10 → 20 → 50 serviços).',
          'Volume e concorrência no Core (1k → 8k → 25k → 75k → 150k req/mês; 8 → 15 → 25 → 40 → 60 req/s).',
          'Edições de imagem (2 → 12 → 30 → 75 → 150/mês) e geração de imagens IA (0 → 3 → 8 → 15 → 30/dia).',
          'Consultas diárias no BotVex IA (5 → 20 → 50 → 120 → 250/dia) e velocidade do banco público.',
        ],
      },
      {
        id: 'faturamento-mudancas-e-cancelamento',
        number: '04',
        title: 'Faturamento mensal, upgrades, downgrades e cancelamento',
        paragraphs: [
          'As transições de plano preservam suas chaves e serviços conforme nossos Termos e condições:',
        ],
        bullets: [
          'Ciclo mensal em USD sem multa de cancelamento.',
          'Upgrades são aplicados na hora sem alterar URLs nem API Keys.',
          'Downgrades e cancelamentos mantêm seus benefícios pagos até o fim do ciclo atual; caso ultrapasse os limites do plano inferior ao final do período, seus serviços existentes continuam ativos em leitura sob as cotas do plano atual e apenas novas criações ou envios ficam bloqueados até adequação ou upgrade (veja Documentação de pagamentos e clientes).',
        ],
      },
      {
        id: 'reinicio-de-cotas-e-servidor-proprio',
        number: '05',
        title: 'Reinício de cotas e relação com Conecte seu servidor',
        paragraphs: [
          'Contadores diários reiniciam às 00:00 UTC e chamadas rejeitadas por segurança (403/429/503) não gastam sua cota mensal.',
          'No modo Conecte seu servidor (Plus a Pro+), consultas respondidas pelo seu próprio servidor são ilimitadas na sua infraestrutura, mantendo as cotas do plano para armazenamento R2, edições, banco público, geração IA e BotVex IA.',
        ],
      },
      {
        id: 'uso-justo-e-conformidade',
        number: '06',
        title: 'Uso justo, registro antifraude e políticas aplicáveis',
        paragraphs: [
          'O histórico de uso gratuito pode permanecer registrado para prevenção de abuso multi-conta conforme nossas Políticas de privacidade e uso e Políticas de conteúdo.',
        ],
      },
      {
        id: 'como-escolher-seu-plano',
        number: '07',
        title: 'Como escolher o melhor plano para você',
        paragraphs: [
          'Avalie seu total de imagens, se usará servidor próprio ou nuvem Core, ritmo diário de edições/IA e picos simultâneos. Na interface de Planos BotVex API você também encontra a documentação detalhada de cada plano.',
        ],
      },
    ],
    footerNote:
      'Documento oficial de assinaturas do BotVex API. Complementado por Documentação de pagamentos e clientes, Políticas de reembolso, Termos e condições, Políticas de privacidade e uso, Documentação de tráfego e Documentação de edição de imagens.',
  },
};
