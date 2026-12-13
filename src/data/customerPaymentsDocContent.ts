import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const CUSTOMER_PAYMENTS_DOC_CONTENT: Record<
  SupportedLocale,
  PrivacyPolicyDocument
> = {
  es: {
    documentTitle: 'Documentación de pagos y clientes',
    documentCategory:
      'Guía práctica de cobros, cambios de plan, falta de renovación, servicios existentes y reembolsos',
    effectiveLabel: 'Última actualización',
    effectiveDate: '12 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.1',
    appliesToLabel: 'Ámbito',
    appliesTo:
      'Clientes y suscriptores de BotVex API · Pagos vía Paddle (Search Link Core)',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Esta guía práctica explica de forma transparente cómo funcionan todos los escenarios reales de pago para los clientes de BotVex API (operado por Search Link Core): quién procesa las suscripciones, qué sucede al subir o bajar de plan antes de terminar el mes, qué pasa si pagas un mes y decides no pagar el siguiente, qué ocurre con los servicios e imágenes que ya creaste y cómo se solicitan los reembolsos.',
    sections: [
      {
        id: 'procesador-de-pagos-y-facturacion',
        number: '01',
        title: 'Quién procesa los pagos, moneda, impuestos y portal del cliente',
        paragraphs: [
          'BotVex API comercializa sus suscripciones mensuales en dólares estadounidenses (USD) y opera sus cobros globales a través de Paddle como Merchant of Record autorizado. Esto significa que Paddle gestiona de manera segura la transacción, calcula y liquida los impuestos locales aplicables (como IVA, GST o impuestos sobre ventas según tu país), emite tu recibo y factura fiscal oficial y procesa cualquier devolución.',
          'Desde el enlace de gestión incluido en tu recibo de compra por correo o desde tu cuenta dentro de la plataforma puedes abrir el portal de facturación del cliente en Paddle para actualizar tu tarjeta o medio de pago, descargar tus facturas fiscales con impuestos desglosados o cancelar futuras renovaciones en cualquier momento sin penalizaciones.',
        ],
      },
      {
        id: 'subir-de-plan-a-mitad-de-mes',
        number: '02',
        title: 'Qué pasa cuando subes de plan a mitad de mes (Upgrade)',
        paragraphs: [
          'Si tienes una suscripción activa (por ejemplo Plus o Plus+) y decides escalar a un plan superior (como Pro o Pro+) antes de que termine tu ciclo mensual, el cambio se aplica de forma inmediata sobre tu misma suscripción, sin duplicar suscripciones activas ni alterar tus API Keys, URLs de catálogo o integraciones existentes.',
          'Al confirmarse la mejora, el procesador aplica el ajuste o prorrateo correspondiente por el tiempo restante del periodo vigente y desbloquea al instante los nuevos límites de imágenes, servicios activos, peticiones en BotVex API, tolerancia anti-ráfagas, ediciones de imagen, generación de imágenes con IA y consultas diarias en BotVex IA.',
        ],
      },
      {
        id: 'bajar-de-plan-antes-de-terminar-el-mes',
        number: '03',
        title: 'Qué pasa cuando bajas de plan antes de terminar el mes (Downgrade)',
        paragraphs: [
          'Si contrataste un plan superior (por ejemplo Pro+ de $49/mes) y antes de terminar el mes decides bajar a un plan menor (por ejemplo Plus de $9/mes), no se te cobra doble ni se te recorta el servicio de inmediato:',
        ],
        bullets: [
          'Cambio programado a la renovación: tu bajada de plan queda programada para la fecha de cierre de tu ciclo ya pagado. Conservas el 100% de las capacidades de Pro+ hasta el último día de ese mes y, en la renovación automática, comienza a regir Plus con su tarifa correspondiente.',
          'Sin acumulación ni suma de cuotas sobrantes: las peticiones API, ediciones de imágenes, generación con IA o consultas a BotVex IA que no hayas consumido en el plan superior no se suman, no se arrastran ni se acumulan al nuevo plan menor ni al siguiente mes.',
        ],
      },
      {
        id: 'pagar-mes-1-y-no-pagar-mes-2',
        number: '04',
        title: 'Qué pasa si pagas el mes 1 y NO pagas el mes 2',
        paragraphs: [
          'En BotVex API no existen contratos de permanencia obligatoria ni cobros forzados. Si pagaste un primer mes, cancelas antes de la renovación o falla el cobro del segundo mes y no se renueva la suscripción:',
        ],
        bullets: [
          'Regreso automático al Plan Gratuito: al finalizar el periodo que ya habías pagado, tu cuenta regresa automáticamente a los topes del Plan Gratuito ($0/mes): 1,000 peticiones API al mes (máximo 20/min, 150/h y 400/día), 2 ediciones de prueba al mes, 5 consultas diarias en BotVex IA y enfriamiento de 3 minutos en el banco público.',
          'Pausa de funciones exclusivas de pago: herramientas incluidas únicamente desde Plan Plus en adelante —como Conecta tu servidor (sincronización en vivo en tu propio hardware), Seguridad rápida por firma HMAC-SHA256, generación de imágenes con IA, Modo Agencia y exportación de reportes PDF— quedan pausadas automáticamente hasta que vuelvas a suscribirte.',
          'Cero arrastre de saldo no utilizado: las peticiones, ediciones o créditos diarios del mes anterior que no se usaron expiran al cierre del ciclo pagado.',
        ],
      },
      {
        id: 'servicios-e-imagenes-ya-creados-al-bajar',
        number: '05',
        title:
          'Qué pasa con los servicios e imágenes que ya creaste si bajas de plan o pasas a Gratuito',
        paragraphs: [
          'Consideramos fundamental respetar el trabajo y el contenido por el cual ya pagaste. Si durante un plan superior creaste más servicios o subiste más imágenes de las que permite tu nuevo plan o el Plan Gratuito (por ejemplo, creaste 20 servicios y 300 imágenes en Pro y luego regresas a Gratuito cuyo tope base es de 3 servicios y 20 imágenes):',
        ],
        bullets: [
          'No borramos ni apagamos tus servicios existentes: todos los servicios e imágenes que ya creaste y pagaste permanecen intactos y siguen respondiendo normalmente en lectura a través de sus endpoints de BotVex API.',
          'Las peticiones y límites pasan a ser los de tu plan actual: aunque mantengas esos servicios e imágenes en lectura, toda tu cuenta pasa a regirse estrictamente por los topes de tráfico, velocidad por minuto/hora/día y anti-ráfagas de tu plan vigente (por ejemplo, todos los servicios comparten la bolsa de 1,000 peticiones/mes y 20 peticiones/min en Gratuito).',
          'Bloqueo únicamente de nuevas creaciones o cargas mientras exista excedente: mientras tu cuenta siga por encima del número de imágenes o servicios permitidos por tu plan actual, el sistema impedirá crear servicios nuevos o subir/extraer imágenes adicionales hasta que liberes espacio eliminando excedentes o reactives un plan acorde.',
        ],
        table: {
          headers: [
            'Escenario del cliente',
            'Estado de servicios e imágenes ya creados',
            'Peticiones y funciones',
            'Nuevas cargas o servicios',
          ],
          rows: [
            {
              category: 'Subida de plan (Upgrade)',
              collectedData: 'Se conservan intactos con mismas URLs y API Keys',
              processor: 'Se amplían de inmediato al techo del nuevo plan',
              retention: 'Permitidas al instante hasta el nuevo tope',
            },
            {
              category: 'Bajada de plan antes de fin de mes',
              collectedData: 'Se conservan intactos durante todo el ciclo',
              processor: 'Mantiene plan alto hasta el corte; luego aplica el plan menor (sin acumular sobras)',
              retention: 'Permitidas hasta fin de ciclo; luego sujetas al tope del plan menor',
            },
            {
              category: 'Mes 1 pagado · Mes 2 sin pago',
              collectedData: 'Siguen vivos y en lectura sin borrarse',
              processor: 'Pasan a topes Gratuitos (1,000 req/mes · 20/min) y se pausan funciones de pago',
              retention: 'Bloqueadas si superan 20 imágenes o 3 servicios hasta liberar o re-suscribir',
            },
            {
              category: 'Reembolso solicitado o aprobado',
              collectedData: 'Se conservan en lectura salvo abuso/fraude grave',
              processor: 'Acceso pago suspendido al instante; cuenta vuelve a Plan Gratuito',
              retention: 'Bloqueadas si superan el tope gratuito hasta depurar o contratar plan',
            },
          ],
        },
      },
      {
        id: 'reembolsos-quien-devuelve-y-plazos',
        number: '06',
        title:
          'Reembolsos: a quién se solicitan, quién devuelve el dinero y qué ocurre en tu cuenta',
        paragraphs: [
          'Todas las devoluciones monetarias siguen nuestras Políticas de reembolso y las reglas obligatorias de protección al consumidor del Merchant of Record:',
        ],
        bullets: [
          'A quién se solicita: puedes pedir un reembolso directamente desde el enlace de gestión incluido en el correo de recibo de compra emitido por Paddle, o escribiendo al canal oficial de soporte de BotVex API indicando tu correo de cuenta y el identificador de la transacción.',
          'Quién procesa y devuelve el dinero: siempre es Paddle quien ejecuta el abono de vuelta hacia la misma tarjeta, cuenta PayPal o método de pago original. El reflejo bancario suele tardar entre 3 y 5 días hábiles (y excepcionalmente hasta 10 días hábiles según el banco emisor).',
          'Cuándo procede: aplica el derecho legal obligatorio de desistimiento de 14 días sobre la compra inicial para consumidores individuales (en la UE, EEE, Reino Unido y jurisdicciones equivalentes), cargos duplicados o errores técnicos verificables y fallas críticas no resueltas. Las renovaciones mensuales recurrentes ya cobradas no tienen devolución prorrateada por días no usados.',
          'Efecto inmediato en la plataforma: desde que se solicita o se aprueba un reembolso, el acceso del plan de pago se suspende de inmediato y tu cuenta regresa a los límites del Plan Gratuito (si el reembolso fuera rechazado manteniendo la suscripción activa, el plan se restablece automáticamente).',
        ],
      },
      {
        id: 'preguntas-frecuentes-y-contracargos',
        number: '07',
        title: 'Preguntas frecuentes rápidas y prevención de contracargos',
        paragraphs: [
          'Resumimos las dudas más habituales antes y después de contratar cualquier plan en BotVex API:',
        ],
        bullets: [
          '¿Las peticiones o ediciones que no consumí este mes se acumulan para el siguiente? No. Tanto las cuotas mensuales (peticiones BotVex API y ediciones) como los límites diarios UTC (generación de imágenes IA y BotVex IA) se reinician en cada periodo y nunca se acumulan.',
          '¿Puedo cancelar en cualquier momento? Sí. Puedes cancelar sin multas ni cargos de salida desde el portal del cliente de Paddle antes de la fecha de renovación, y seguirás usando tu plan hasta el cierre del ciclo ya pagado.',
          '¿Qué pasa si dejo de pagar un tiempo y vuelvo a contratar meses después? Si habías conservado servicios o imágenes por encima del límite gratuito, en cuanto actives nuevamente un plan acorde recuperas de inmediato tus herramientas de pago, el volumen mensual de peticiones y la posibilidad de seguir agregando contenido.',
          '¿Puedo contratar solo un mes sin cobros automáticos el mes siguiente? Sí. Antes de abrir la pasarela de pago puedes elegir «No, solo este mes»; usarás tu plan pagado durante todo ese mes y la renovación automática quedará desactivada desde el primer momento para no volver a cobrarte.',
          '¿Qué pasa si elimino mi cuenta teniendo un plan pagado activo? Antes de confirmar te mostramos un aviso específico: al eliminar tu cuenta cancelamos inmediatamente cualquier suscripción activa en Paddle para garantizar que nunca más se te cobre nada por sorpresa, pierdes el plan pagado restante y, si vuelves a entrar en el futuro, iniciarás en el Plan Gratuito.',
          '¿Por qué solicitar el reembolso por el recibo oficial y no abrir un contracargo bancario directo? Iniciar una disputa o contracargo directamente en el banco sin usar el portal del recibo de Paddle activa alertas automáticas antifraude y puede restringir la cuenta; gestionarlo por el canal oficial permite resolver los casos elegibles en 3 a 5 días hábiles sin fricciones.',
        ],
      },
    ],
    footerNote:
      'Documento oficial de pagos y clientes de BotVex API (Search Link Core). Complementa la Documentación de suscripciones, las Políticas de reembolso y los Términos y condiciones.',
  },

  en: {
    documentTitle: 'Customer & Payments Documentation',
    documentCategory:
      'Practical guide to billing, plan upgrades and downgrades, non-renewal, existing catalogs, and refunds',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 12, 2026',
    versionLabel: 'Version',
    version: '1.1',
    appliesToLabel: 'Scope',
    appliesTo:
      'BotVex API customers & subscribers · Payments processed by Paddle (Search Link Core)',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This practical guide explains every real-world billing scenario for BotVex API customers (operated by Search Link Core): who processes payments, what happens when you upgrade or downgrade mid-month, what happens if you pay month 1 and do not pay month 2, what happens to your already-created services and images, and how refunds work.',
    sections: [
      {
        id: 'payment-processor-currency-and-portal',
        number: '01',
        title: 'Who processes payments, currency, taxes, and customer billing portal',
        paragraphs: [
          'BotVex API offers monthly subscriptions billed in US Dollars (USD) and processes all global checkouts through Paddle as our authorized Merchant of Record. Paddle securely handles payment collection, calculates and remits local sales taxes or VAT/GST based on your location, issues official tax invoices, and settles approved refunds.',
          'Through the billing management link in your email receipt or inside your account portal, you can update your payment card, download tax invoices, or cancel automatic renewals at any time with zero exit penalties.',
        ],
      },
      {
        id: 'upgrading-mid-month',
        number: '02',
        title: 'What happens when you upgrade mid-month',
        paragraphs: [
          'If you have an active paid subscription (such as Plus or Plus+) and upgrade to a higher tier (such as Pro or Pro+) before your billing period ends, the change applies immediately to your existing subscription without creating a duplicate subscription or breaking your existing API Keys, slugs, or endpoints.',
          'Upon confirmation, Paddle calculates the applicable mid-cycle adjustment/proration and your expanded allowances for images, active services, BotVex API monthly requests, anti-burst throughput, image edits, daily AI image generation, and daily BotVex AI queries take effect immediately.',
        ],
      },
      {
        id: 'downgrading-before-month-end',
        number: '03',
        title: 'What happens when you downgrade before month-end',
        paragraphs: [
          'If you subscribed to a higher tier (for example Pro+ at $49/month) and choose to step down to a lower tier (such as Plus at $9/month) before your month closes, you are never double-billed and never cut off early:',
        ],
        bullets: [
          'Scheduled for renewal date: your downgrade is scheduled for the end of your current already-paid billing cycle. You retain 100% of your higher-tier allowances through the final day you already paid for, and the lower tier begins automatically on your next renewal date.',
          'No rollover or stacking of unused quotas: unused monthly API requests, image edits, AI image credits, or BotVex AI queries from the higher plan do not roll over, carry forward, or add onto the lower plan.',
        ],
      },
      {
        id: 'paying-month-1-and-not-month-2',
        number: '04',
        title: 'What happens if you pay Month 1 and do NOT pay Month 2',
        paragraphs: [
          'BotVex API has no mandatory lock-in periods. If you pay for Month 1 and cancel before renewal, or if Month 2 payment is not completed:',
        ],
        bullets: [
          'Automatic return to the Free Plan: once the paid period ends, your account automatically reverts to Free Plan limits ($0/month): 1,000 BotVex API requests/month (max 20/min, 150/hr, and 400/day), 2 trial image edits/month, 5 daily BotVex AI queries, and a 3-minute public image bank cooldown.',
          'Paid-only tools pause automatically: features available strictly from Plus upward—including Connect your server (live external server sync), HMAC-SHA256 Fast Security, AI image generation, Agency Mode, and PDF traffic reports—are paused until a paid plan is active again.',
          'No carry-over balance: unused requests or daily credits from Month 1 expire at period end.',
        ],
      },
      {
        id: 'existing-services-and-images-on-downgrade',
        number: '05',
        title:
          'What happens to services and images you already created on downgrade or Free tier',
        paragraphs: [
          'We believe it is essential to respect the assets and catalogs you already paid to build. If you created more services or uploaded more images on a higher tier than your lower plan or the Free tier allows (for example, 20 services and 300 images created under Pro before returning to Free caps of 3 services and 20 images):',
        ],
        bullets: [
          'Your existing services and images are NOT deleted or shut off: every service and WebP image you built while paying remains intact and continues serving live read traffic through its BotVex API endpoints.',
          'Traffic and rate limits follow your current active plan: while existing catalogs stay readable, the entire account shares and enforces the request volume and speed thresholds of your current tier (for instance, all existing services share the Free tier pool of 1,000 requests/month and 20 requests/minute).',
          'Only new creations or uploads are blocked while over limit: as long as total images or active services exceed your active tier cap, creating new services or uploading/extracting additional images is blocked until you trim excess assets or upgrade again.',
        ],
        table: {
          headers: [
            'Customer scenario',
            'Existing services & images',
            'Requests & paid features',
            'New uploads or services',
          ],
          rows: [
            {
              category: 'Mid-cycle upgrade',
              collectedData: 'Kept intact with identical URLs and API Keys',
              processor: 'Immediately expanded to the new tier quotas',
              retention: 'Allowed immediately up to the new cap',
            },
            {
              category: 'Mid-cycle downgrade',
              collectedData: 'Kept intact throughout the full cycle',
              processor: 'Keeps higher tier until period end; lower tier starts at renewal (no rollover)',
              retention: 'Allowed until cycle end; then governed by lower tier cap',
            },
            {
              category: 'Month 1 paid · Month 2 unpaid',
              collectedData: 'Remain live for read queries without deletion',
              processor: 'Reverts to Free limits (1,000 req/mo · 20/min) and pauses paid-only tools',
              retention: 'Blocked while over 20 images or 3 services until trimmed or renewed',
            },
            {
              category: 'Requested or approved refund',
              collectedData: 'Kept readable absent severe abuse/fraud',
              processor: 'Paid access suspended immediately; account returns to Free tier',
              retention: 'Blocked while over Free limits until trimmed or upgraded',
            },
          ],
        },
      },
      {
        id: 'refunds-who-processes-and-timelines',
        number: '06',
        title: 'Refunds: who to contact, who issues the funds, and account impact',
        paragraphs: [
          'All refund evaluations and payouts follow our Refund Policy and mandatory international consumer rules:',
        ],
        bullets: [
          'Where to request a refund: use the billing portal link inside your Paddle purchase receipt email, or write to official BotVex API support with your account email and transaction ID.',
          'Who issues the money: Paddle, as Merchant of Record, always processes approved refunds directly back to your original card, PayPal, or payment method. Bank posting typically takes 3 to 5 business days (up to 10 business days depending on your issuing bank).',
          'When refunds apply: eligible consumers receive the mandatory 14-day statutory withdrawal right on initial purchases (EU, EEA, UK, and equivalent jurisdictions), plus coverage for duplicate charges, verified billing errors, or unresolved critical failures. Recurring monthly charges already started are not refunded pro-rata for unused days.',
          'Immediate account effect: as soon as a refund is requested or approved, paid plan access is suspended immediately and your account returns straight to Free tier limits (if a request is later rejected while the subscription remains active, paid access is restored).',
        ],
      },
      {
        id: 'quick-faq-and-chargeback-prevention',
        number: '07',
        title: 'Quick customer FAQ and avoiding unnecessary chargebacks',
        paragraphs: [
          'A concise summary of the questions customers ask most often around billing:',
        ],
        bullets: [
          'Do unused API requests or edits roll over into next month? No. Monthly quotas and UTC daily quotas reset each cycle and never carry forward.',
          'Can I cancel anytime without penalties? Yes. Cancel anytime via the Paddle customer portal prior to renewal and keep full access until your already-paid cycle finishes.',
          'What happens if I re-subscribe months later? Your saved catalogs remain ready; as soon as you activate a matching paid plan, you regain paid tools, higher monthly throughput, and permission to add new services or images.',
          'Can I pay for a single month without automatic charges next month? Yes. Before checkout opens you can select "No, just this month"; you keep full paid access for that month while automatic renewal is disabled from day one.',
          'What happens if I permanently delete my account while on an active paid plan? You will see an explicit confirmation warning: deleting your account immediately cancels any active Paddle subscription so you are never billed again unexpectedly, forfeits your remaining paid plan access, and any future sign-in starts on the Free plan.',
          'Why request a refund through the receipt link instead of filing a bank chargeback? Filing a direct bank dispute without contacting support or using the Paddle receipt portal triggers automated anti-fraud restrictions; official refund requests settle cleanly in 3 to 5 business days.',
        ],
      },
    ],
    footerNote:
      'Official BotVex API (Search Link Core) customer and payments guide. Complements Subscriptions documentation, Refund Policy, and Terms and Conditions.',
  },

  pt: {
    documentTitle: 'Documentação de pagamentos e clientes',
    documentCategory:
      'Guia prático de cobranças, trocas de plano, não renovação, serviços existentes e reembolsos',
    effectiveLabel: 'Última atualização',
    effectiveDate: '12 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.1',
    appliesToLabel: 'Escopo',
    appliesTo:
      'Clientes e assinantes do BotVex API · Pagamentos via Paddle (Search Link Core)',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Este guia prático explica de forma clara como funcionam todos os cenários reais de pagamento para clientes do BotVex API (operado pela Search Link Core): quem processa as cobranças, o que acontece ao subir ou descer de plano no meio do mês, o que ocorre se você pagar o mês 1 e não pagar o mês 2, o que acontece com os serviços e imagens já criados e como funcionam os reembolsos.',
    sections: [
      {
        id: 'processador-de-pagamentos-e-portal',
        number: '01',
        title: 'Quem processa os pagamentos, moeda, impostos e portal do cliente',
        paragraphs: [
          'O BotVex API oferece assinaturas mensais cobradas em dólares americanos (USD) com processamento global realizado pela Paddle como Merchant of Record autorizado. A Paddle processa a cobrança, calcula e recolhe impostos locais aplicáveis, emite recibos e faturas fiscais e realiza eventuais estornos.',
          'Pelo link de gerenciamento presente no recibo enviado por e-mail ou pelo painel da conta, você acessa o portal do cliente na Paddle para atualizar seu cartão, baixar faturas ou cancelar renovações automáticas sem multa.',
        ],
      },
      {
        id: 'upgrade-no-meio-do-mes',
        number: '02',
        title: 'O que acontece quando você sobe de plano no meio do mês (Upgrade)',
        paragraphs: [
          'Se você possui uma assinatura ativa e decide migrar para um plano superior antes do término do mês, a atualização é aplicada imediatamente na mesma assinatura, sem criar cobrança duplicada nem alterar suas API Keys, URLs ou catálogos existentes.',
          'Na confirmação, a Paddle aplica o ajuste proporcional aplicável ao período restante e seus novos limites de imagens, serviços, requisições mensais, edições, geração com IA e BotVex IA passam a valer na hora.',
        ],
      },
      {
        id: 'downgrade-antes-do-fim-do-mes',
        number: '03',
        title: 'O que acontece quando você desce de plano antes do fim do mês (Downgrade)',
        paragraphs: [
          'Ao migrar de um plano maior para um menor antes do fechamento do ciclo atual, não há cobrança dupla nem corte antecipado:',
        ],
        bullets: [
          'Alteração agendada para a renovação: o downgrade é agendado para o término do ciclo já pago. Você continua utilizando 100% do plano superior até o último dia pago e passa ao plano menor na renovação seguinte.',
          'Sem acúmulo de saldo não usado: requisições, edições ou consultas diárias restantes do plano anterior não são somadas nem transferidas ao plano menor.',
        ],
      },
      {
        id: 'pagar-mes-1-e-nao-pagar-mes-2',
        number: '04',
        title: 'O que acontece se você pagar o mês 1 e NÃO pagar o mês 2',
        paragraphs: [
          'Não há fidelidade obrigatória. Caso você cancele antes da renovação ou não efetue o pagamento do segundo mês:',
        ],
        bullets: [
          'Retorno automático ao Plano Gratuito: ao encerrar o ciclo pago, a conta volta aos limites do Plano Gratuito (1.000 req/mês, 20/min, 2 edições/mês, 5 consultas BotVex IA/dia e intervalo de 3 minutos no banco público).',
          'Pausa dos recursos exclusivos de planos pagos: Conecte seu servidor, Segurança rápida HMAC, geração de imagens com IA, Modo Agência e relatórios em PDF ficam pausados até uma nova assinatura ativa.',
          'Sem acúmulo de cotas: créditos e requisições não utilizados no mês anterior expiram no fechamento do ciclo.',
        ],
      },
      {
        id: 'servicos-e-imagens-existentes-ao-descer',
        number: '05',
        title:
          'O que acontece com serviços e imagens já criados ao descer de plano ou voltar ao Gratuito',
        paragraphs: [
          'Respeitamos integralmente o catálogo que você já construiu enquanto pagava. Se você criou mais serviços ou enviou mais imagens do que o plano inferior ou o Plano Gratuito comportam:',
        ],
        bullets: [
          'Não apagamos nem desligamos seus serviços existentes: todas as imagens e serviços criados permanecem salvos e continuam respondendo normalmente em leitura pelos seus endpoints.',
          'Limites e velocidade passam a seguir o plano vigente: toda a conta passa a compartilhar as cotas de requisições e velocidade do plano atual (por exemplo, 1.000 req/mês e 20 req/min no Gratuito).',
          'Bloqueio apenas de novas criações ou envios enquanto houver excedente: enquanto o total superar o limite do plano atual, não é possível criar novos serviços nem enviar/extrair novas imagens até remover excedentes ou reativar um plano compatível.',
        ],
        table: {
          headers: [
            'Cenário do cliente',
            'Serviços e imagens já criados',
            'Requisições e ferramentas',
            'Novas criações ou envios',
          ],
          rows: [
            {
              category: 'Upgrade no meio do mês',
              collectedData: 'Mantidos intactos com mesmas URLs e API Keys',
              processor: 'Ampliados imediatamente ao novo teto',
              retention: 'Liberados na hora até o novo limite',
            },
            {
              category: 'Downgrade antes do fim do mês',
              collectedData: 'Mantidos intactos durante todo o ciclo',
              processor: 'Mantém plano maior até o vencimento; depois aplica o menor (sem acúmulo)',
              retention: 'Permitidos até o vencimento; depois seguem o teto do plano menor',
            },
            {
              category: 'Mês 1 pago · Mês 2 sem pagamento',
              collectedData: 'Continuam ativos em leitura sem exclusão',
              processor: 'Voltam aos limites gratuitos (1.000 req/mês · 20/min) e pausam extras pagos',
              retention: 'Bloqueados acima de 20 imagens ou 3 serviços até adequação ou renovação',
            },
            {
              category: 'Reembolso solicitado ou aprovado',
              collectedData: 'Mantidos em leitura salvo fraude ou abuso grave',
              processor: 'Acesso pago suspenso na hora; conta retorna ao Plano Gratuito',
              retention: 'Bloqueados acima do limite gratuito até adequação ou novo plano',
            },
          ],
        },
      },
      {
        id: 'reembolsos-quem-devolve-e-prazos',
        number: '06',
        title: 'Reembolsos: onde pedir, quem devolve e impacto na conta',
        paragraphs: [
          'Todo pedido de estorno segue nossas Políticas de reembolso e as normas obrigatórias aplicáveis:',
        ],
        bullets: [
          'Onde solicitar: pelo link do portal de cobrança no recibo da Paddle ou junto ao suporte oficial do BotVex API informando e-mail da conta e ID da transação.',
          'Quem realiza a devolução: sempre a Paddle, diretamente para o meio de pagamento original, com crédito bancário habitual em 3 a 5 dias úteis (até 10 dias úteis conforme o banco emissor).',
          'Quando se aplica: direito legal obrigatório na compra inicial de consumidor conforme sua jurisdição, cobranças duplicadas ou falhas técnicas críticas não solucionadas.',
          'Efeito imediato na conta: assim que um reembolso é solicitado ou aprovado, os recursos pagos são suspensos na hora e a conta volta aos limites do Plano Gratuito (caso o pedido seja recusado com a assinatura ativa, o plano é restabelecido).',
        ],
      },
      {
        id: 'duvidas-frequentes-e-chargebacks',
        number: '07',
        title: 'Dúvidas rápidas de clientes e prevenção de contestações',
        paragraphs: [
          'Resumo direto das dúvidas mais frequentes sobre faturamento:',
        ],
        bullets: [
          'As requisições não usadas acumulam para o mês seguinte? Não. Todas as cotas mensais e diárias UTC são reiniciadas por ciclo.',
          'Posso cancelar a qualquer momento sem multa? Sim, pelo portal do cliente da Paddle antes da data de renovação.',
          'E se eu voltar a assinar meses depois? Seus catálogos permanecem prontos e você recupera imediatamente os recursos pagos e limites ampliados.',
          'Posso contratar apenas um mês sem cobranças automáticas no mês seguinte? Sim. Antes de abrir o checkout você pode escolher «Não, só este mês»; você utiliza todo o mês contratado e a renovação automática já fica desativada desde o início.',
          'O que acontece se eu excluir minha conta com um plano pago ativo? Exibimos um aviso adicional de confirmação: ao excluir sua conta cancelamos imediatamente qualquer assinatura ativa na Paddle para garantir zero cobranças futuras inesperadas, você perde o plano pago restante e, caso entre novamente no futuro, começará no Plano Gratuito.',
          'Por que pedir reembolso pelo recibo em vez de contestar direto no banco? Contestações diretas sem contato prévio geram bloqueios automáticos antifraude; pelo canal oficial do recibo o estorno elegível ocorre em 3 a 5 dias úteis sem bloqueios.',
        ],
      },
    ],
    footerNote:
      'Documento oficial de pagamentos e clientes do BotVex API (Search Link Core). Complementa a Documentação de assinaturas, as Políticas de reembolso e os Termos e condições.',
  },
};
