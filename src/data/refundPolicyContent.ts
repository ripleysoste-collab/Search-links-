import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const REFUND_POLICY_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Políticas de reembolso',
    documentCategory: 'Documentación legal de facturación, derecho de desistimiento y reembolsos',
    effectiveLabel: 'Última actualización',
    effectiveDate: '11 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo: 'Suscripciones de pago BotVex API (Plus, Plus+, Pro y Pro+) · Search Link Core',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Estas Políticas de reembolso establecen de manera clara y conforme al derecho internacional del consumidor las condiciones aplicables a cancelaciones, derecho legal de desistimiento y devoluciones de las suscripciones de pago de BotVex API (plataforma operada por Search Link Core), procesadas a través de nuestro Merchant of Record autorizado.',
    sections: [
      {
        id: 'alcance-y-procesamiento-mor',
        number: '01',
        title: 'Alcance comercial y procesamiento mediante Merchant of Record',
        paragraphs: [
          'Search Link Core opera la plataforma tecnológica BotVex API y sus planes de suscripción mensual en dólares estadounidenses (USD). El Plan Gratuito ($0/mes) no solicita tarjeta ni genera cargos.',
          'Todos los cobros de planes de pago (Plus, Plus+, Pro y Pro+), cálculo y liquidación de impuestos locales (IVA, GST o impuestos sobre ventas según el país del comprador), emisión de facturas fiscales y ejecución técnica de reembolsos se procesan a través de nuestro Merchant of Record global autorizado. En consecuencia, las devoluciones aprobadas son ejecutadas directamente por dicho procesador sobre el método de pago original utilizado en la compra.',
        ],
      },
      {
        id: 'regla-general-servicios-digitales',
        number: '02',
        title: 'Principio general para infraestructura digital SaaS',
        paragraphs: [
          'SE HACEN COBROS AUTOMÁTICOS A MENOS QUE TÚ DESEES LO CONTRARIO. Todas las suscripciones de pago operan por defecto bajo renovación mensual recurrente, salvo que elijas no activar los cobros automáticos o canceles la renovación antes de la fecha de corte.',
          'Al confirmar el pago de una suscripción en BotVex API, la infraestructura técnica —incluyendo ampliación de almacenamiento WebP en Cloudflare R2, habilitación de servicios activos, cuotas mensuales en BotVex API, acceso a Conecta tu servidor, generación de imágenes con IA y consultas diarias de BotVex IA— se aprovisiona y queda disponible de forma inmediata.',
          'Como regla general en servicios digitales SaaS de activación instantánea, las tarifas abonadas por periodos mensuales ya iniciados no son reembolsables de forma automática ni se emiten reembolsos prorrateados por días no utilizados dentro de un ciclo mensual tras una cancelación, salvo los derechos legales obligatorios y las excepciones objetivas descritas en este documento.',
        ],
      },
      {
        id: 'derecho-legal-desistimiento-14-dias',
        number: '03',
        title: 'Derecho internacional de desistimiento de 14 días para consumidores',
        paragraphs: [
          'En estricto cumplimiento de la normativa internacional imperativa de protección al consumidor —incluyendo la Directiva Europea sobre los Derechos de los Consumidores (UE 2011/83), el Espacio Económico Europeo (EEE), el Reino Unido (Consumer Contracts Regulations) y jurisdicciones equivalentes con derecho obligatorio de retracto como Suiza, Turquía o Israel—, los usuarios que contraten como consumidores individuales tienen derecho a cancelar su compra inicial y solicitar un reembolso íntegro dentro de los catorce (14) días calendario siguientes a la transacción inicial, sin necesidad de justificar motivo alguno.',
          'Conforme a dicha normativa internacional y a las reglas del Merchant of Record, el plazo legal obligatorio de 14 días aplica sobre la compra inicial de la suscripción como consumidor y no se extiende automáticamente a renovaciones mensuales recurrentes posteriores ni a contrataciones efectuadas con fines comerciales, corporativos o de reventa empresarial (B2B), salvo cuando una ley nacional imperativa disponga lo contrario en tu jurisdicción.',
        ],
      },
      {
        id: 'diferencia-cancelacion-y-reembolso',
        number: '04',
        title: 'Diferencia entre cancelación de suscripción y solicitud de reembolso',
        paragraphs: [
          'Para evitar confusiones operativas, distinguimos claramente ambos procesos dentro de BotVex API y en nuestra Documentación de suscripciones:',
        ],
        bullets: [
          'Cancelación de suscripción: detiene de inmediato las futuras renovaciones automáticas sin penalizaciones ni comisiones de salida. Conservas todas las capacidades y cuotas de tu plan pagado hasta el último día del ciclo vigente; al finalizar dicho ciclo, la cuenta vuelve automáticamente al Plan Gratuito.',
          'Reembolso de un cargo realizado: implica la devolución monetaria de la transacción ya cobrada hacia tu medio de pago original. Desde el momento en que se solicita o se aprueba un reembolso, los beneficios del plan pagado se suspenden de inmediato y la cuenta retorna a los límites del Plan Gratuito (restaurándose únicamente si la solicitud es rechazada y la suscripción continúa vigente).',
        ],
      },
      {
        id: 'casos-elegibles-y-plazos',
        number: '05',
        title: 'Escenarios elegibles, criterios y tiempos de acreditación',
        paragraphs: [
          'Además del derecho legal obligatorio de 14 días para consumidores en su compra inicial, Search Link Core y nuestro Merchant of Record evaluarán y aprobarán reembolsos en los supuestos detallados en la siguiente matriz:',
        ],
        table: {
          headers: ['Supuesto', 'Criterio de elegibilidad', 'Canal de solicitud', 'Plazo estimado de abono'],
          rows: [
            {
              category: 'Derecho legal de desistimiento (14 días)',
              collectedData: 'Consumidores en UE, EEE, Reino Unido y jurisdicciones con retracto obligatorio sobre la compra inicial',
              processor: 'Enlace del recibo de compra / portal de facturación del Merchant of Record o soporte oficial',
              retention: 'Aprobación inmediata/48 h; reflejo bancario en 3 a 5 días hábiles',
            },
            {
              category: 'Cargo duplicado o error de facturación',
              collectedData: 'Cobros dobles accidentales verificables o montos incorrectos atribuibles al sistema de cobro',
              processor: 'Portal de recibo del Merchant of Record o correo de soporte con ID de transacción',
              retention: 'Revisión en 24–72 h; acreditación en tarjeta en 3 a 5 días hábiles',
            },
            {
              category: 'Falla técnica crítica no resuelta',
              collectedData: 'Imposibilidad técnica comprobada y atribuible a BotVex API de aprovisionar el plan contratado tras reporte',
              processor: 'Soporte técnico de BotVex API / Search Link Core con evidencia de cuenta',
              retention: 'Evaluación en 2–3 días hábiles; devolución bancaria en 3 a 5 días hábiles',
            },
            {
              category: 'Evaluación excepcional de buena fe',
              collectedData: 'Solicitudes recientes por error involuntario cuando no exista consumo significativo de cuotas o tráfico',
              processor: 'Evaluación discrecional conjunta entre Search Link Core y el Merchant of Record',
              retention: 'Respuesta en 2–5 días hábiles; acreditación en 3 a 5 días hábiles',
            },
          ],
        },
      },
      {
        id: 'exclusiones-y-abuso',
        number: '06',
        title: 'Exclusiones de reembolso y prevención de fraude o abuso',
        paragraphs: [
          'Sin perjuicio de los derechos irrenunciables que te otorgue la ley imperativa de tu país, no procederán reembolsos discrecionales en los siguientes escenarios:',
        ],
        bullets: [
          'Suspensión o terminación por incumplimiento grave de nuestros Términos y condiciones, Políticas de contenido (uso de material prohibido o ilícito) o Propiedad intelectual, límites y responsabilidad.',
          'Consumo intensivo, masivo o abusivo de peticiones API, generación de imágenes con IA o almacenamiento durante el periodo previo a la solicitud cuando el motivo invocado sea ajeno a un derecho legal obligatorio.',
          'Renovaciones mensuales automáticas que no hayan sido canceladas antes de la fecha de corte, fuera de las excepciones legales imperativas o errores técnicos verificables.',
          'Contracargos directos (chargebacks) iniciados sin contacto previo con soporte o con nuestro Merchant of Record: recomendamos solicitar siempre la revisión por el canal oficial del recibo para resolver cualquier incidencia en 3 a 5 días hábiles sin bloqueos antifraude automáticos sobre tu cuenta.',
        ],
      },
      {
        id: 'como-solicitar-reembolso',
        number: '07',
        title: 'Cómo solicitar un reembolso o gestionar tu facturación',
        paragraphs: [
          'Puedes gestionar tu suscripción, descargar facturas con impuestos desglosados, cancelar la renovación automática o solicitar una devolución directamente desde el enlace de gestión incluido en tu recibo de compra emitido por el Merchant of Record o escribiendo al canal oficial de soporte de BotVex API indicando el correo asociado a tu cuenta y el identificador de la transacción.',
          'Los plazos finales en los que el dinero aparece reflejado en tu estado de cuenta pueden variar entre 3 y 5 días hábiles (y excepcionalmente hasta 10 días hábiles) según los tiempos de compensación de tu banco emisor o red de tarjeta.',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Políticas de reembolso. Complementan nuestra Documentación de pagos y clientes, Documentación de suscripciones, Términos y condiciones y Políticas de privacidad y uso.',
  },

  en: {
    documentTitle: 'Refund Policy',
    documentCategory: 'Legal Documentation on Billing, Statutory Withdrawal, and Refunds',
    effectiveLabel: 'Last updated',
    effectiveDate: 'December 11, 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Scope',
    appliesTo: 'Paid BotVex API Subscriptions (Plus, Plus+, Pro, and Pro+) · Search Link Core',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'This Refund Policy explains, in accordance with international consumer protection laws, how cancellations, mandatory statutory withdrawal rights, and refunds work for paid BotVex API subscriptions (operated by Search Link Core) processed through our authorized Merchant of Record.',
    sections: [
      {
        id: 'scope-and-merchant-of-record',
        number: '01',
        title: 'Scope and Merchant of Record billing framework',
        paragraphs: [
          'Search Link Core operates the BotVex API platform and offers monthly subscription plans billed in US Dollars (USD). The Free Plan ($0/month) does not require payment details and incurs no charges.',
          'All paid subscription checkouts (Plus, Plus+, Pro, and Pro+), sales tax/VAT/GST calculation and remittance, official tax invoicing, and refund settlements are handled by our authorized global Merchant of Record. Approved refunds are issued directly by that Merchant of Record back to the original payment method used at checkout.',
        ],
      },
      {
        id: 'general-digital-saas-rule',
        number: '02',
        title: 'General rule for instant-provisioned SaaS subscriptions',
        paragraphs: [
          'AUTOMATIC RECURRING CHARGES ARE APPLIED UNLESS YOU CHOOSE OTHERWISE. Paid subscriptions default to monthly automatic renewal unless you choose to disable automatic charges or cancel renewal before your next billing date.',
          'Upon payment confirmation, BotVex API immediately provisions dedicated cloud infrastructure—including expanded Cloudflare R2 WebP storage, active API services, monthly BotVex API request allowances, Connect your server access, AI image generation, and daily BotVex AI queries.',
          'As a general rule for instant-access SaaS infrastructure, recurring charges already processed for an active monthly billing period are non-refundable and no partial or prorated refunds are issued automatically for unused days after cancellation, except where required by applicable law or covered under the eligibility rules below.',
        ],
      },
      {
        id: 'statutory-14-day-withdrawal-right',
        number: '03',
        title: 'International 14-day statutory right of withdrawal for consumers',
        paragraphs: [
          'In full compliance with mandatory international consumer laws—including the EU Consumer Rights Directive (2011/83/EU), European Economic Area (EEA) regulations, the UK Consumer Contracts Regulations, and equivalent mandatory withdrawal jurisdictions such as Switzerland, Turkey, and Israel—eligible individual consumers have the right to cancel an initial subscription purchase and receive a full refund within fourteen (14) calendar days of the initial transaction date without giving any reason.',
          'Consistent with international consumer statutes and Merchant of Record rules, the mandatory 14-day right of withdrawal applies to initial consumer purchases and does not automatically extend to subsequent recurring monthly renewals or to commercial/business-to-business (B2B) purchases made for corporate, agency, or commercial resale operations, unless otherwise mandated by local law in your jurisdiction.',
        ],
      },
      {
        id: 'cancellation-vs-refund',
        number: '04',
        title: 'Distinction between subscription cancellation and refund',
        paragraphs: [
          'To ensure complete billing clarity, we separate subscription cancellation from monetary refunds as documented in our Subscriptions documentation:',
        ],
        bullets: [
          'Subscription cancellation: immediately stops future automatic monthly renewals with zero cancellation fees. You retain full access to your paid plan quotas and features until the end of your current already-paid billing cycle, after which your account automatically transitions back to the Free Plan.',
          'Monetary refund: returns the charged transaction funds to your original payment method. As soon as a refund is requested or approved, paid plan benefits are suspended immediately and account limits revert to the Free tier (paid access only resumes if the refund request is declined and the subscription remains active).',
        ],
      },
      {
        id: 'eligible-scenarios-and-timelines',
        number: '05',
        title: 'Eligible scenarios, criteria, and settlement timelines',
        paragraphs: [
          'In addition to mandatory 14-day statutory consumer withdrawal rights on initial purchases, Search Link Core and our Merchant of Record evaluate and honor refund requests under the following criteria:',
        ],
        table: {
          headers: ['Scenario', 'Eligibility criteria', 'Submission channel', 'Expected settlement timeline'],
          rows: [
            {
              category: 'Statutory withdrawal right (14 days)',
              collectedData: 'Individual consumers in the EU, EEA, UK, and mandatory withdrawal jurisdictions on initial purchase',
              processor: 'Merchant of Record purchase receipt link / customer billing portal or official support',
              retention: 'Approval within 24–48 h; card/bank posting in 3 to 5 business days',
            },
            {
              category: 'Duplicate charge or billing error',
              collectedData: 'Verified accidental double billing or erroneous amount caused by checkout processing',
              processor: 'Merchant of Record receipt portal or support email with transaction ID',
              retention: 'Reviewed within 24–72 h; card refund posted in 3 to 5 business days',
            },
            {
              category: 'Unresolved critical provisioning failure',
              collectedData: 'Verified BotVex API platform failure preventing delivery of paid access after support notice',
              processor: 'BotVex API / Search Link Core technical support with account details',
              retention: 'Evaluated within 2–3 business days; card refund posted in 3 to 5 business days',
            },
            {
              category: 'Discretionary good-faith review',
              collectedData: 'Prompt requests following an accidental charge where substantial API or AI quotas remain unused',
              processor: 'Case-by-case review by Search Link Core and our Merchant of Record',
              retention: 'Decision within 2–5 business days; card refund posted in 3 to 5 business days',
            },
          ],
        },
      },
      {
        id: 'exclusions-and-abuse-prevention',
        number: '06',
        title: 'Refund exclusions and fraud/abuse prevention',
        paragraphs: [
          'Without limiting any non-waivable statutory consumer rights under applicable law, discretionary refunds do not apply in the following cases:',
        ],
        bullets: [
          'Account suspension or termination caused by material breaches of our Terms and Conditions, Content Policies (prohibited or unlawful content), or Intellectual Property and Liability rules.',
          'Substantial, automated, or abusive consumption of monthly API traffic, AI image generation, or cloud storage prior to requesting a discretionary refund outside statutory withdrawal rights.',
          'Automatic monthly subscription renewals not cancelled before the scheduled renewal date, absent mandatory statutory exceptions or verified billing errors.',
          'Direct bank chargebacks initiated prior to contacting support or our Merchant of Record: please request refunds through the receipt portal or support first so legitimate cases can settle smoothly in 3 to 5 business days without triggering automated fraud blocks.',
        ],
      },
      {
        id: 'how-to-request-a-refund',
        number: '07',
        title: 'How to request a refund or manage billing',
        paragraphs: [
          'You may manage renewals, download tax-compliant invoices, cancel your subscription, or submit a refund request directly via the billing portal link inside your Merchant of Record purchase receipt, or by contacting BotVex API official support with your account email and transaction ID.',
          'Once issued by our Merchant of Record, refunds typically appear on credit card, debit card, or wallet statements within 3 to 5 business days (and up to 10 business days depending on your issuing bank).',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Refund Policy. Supplements our Customer & Payments Documentation, Subscriptions documentation, Terms and Conditions, and Privacy and Usage Policies.',
  },

  pt: {
    documentTitle: 'Políticas de reembolso',
    documentCategory: 'Documentação legal de faturamento, direito de arrependimento e reembolsos',
    effectiveLabel: 'Última atualização',
    effectiveDate: '11 de dezembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Escopo',
    appliesTo: 'Assinaturas pagas do BotVex API (Plus, Plus+, Pro e Pro+) · Search Link Core',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Estas Políticas de reembolso explicam, em conformidade com o direito internacional do consumidor, as regras aplicáveis a cancelamentos, direito legal de arrependimento e devoluções de assinaturas pagas do BotVex API (operado pela Search Link Core), processadas por meio do nosso Merchant of Record autorizado.',
    sections: [
      {
        id: 'escopo-e-merchant-of-record',
        number: '01',
        title: 'Escopo comercial e processamento via Merchant of Record',
        paragraphs: [
          'A Search Link Core opera a plataforma BotVex API e disponibiliza planos de assinatura mensal cobrados em dólares americanos (USD). O Plano Gratuito ($0/mês) não exige cartão nem gera cobranças.',
          'Todas as cobranças dos planos pagos (Plus, Plus+, Pro e Pro+), apuração e recolhimento de impostos locais, emissão de faturas fiscais e execução de reembolsos são realizados pelo nosso Merchant of Record global autorizado. Quando aprovado, o estorno é efetuado diretamente por esse processador para o método de pagamento original.',
        ],
      },
      {
        id: 'regra-geral-servicos-saas',
        number: '02',
        title: 'Regra geral para assinaturas SaaS de ativação imediata',
        paragraphs: [
          'SÃO FEITAS COBRANÇAS AUTOMÁTICAS A MENOS QUE VOCÊ DESEJE O CONTRÁRIO. Todos os planos pagos funcionam por padrão com renovação mensal recorrente, salvo se você optar por não ativar cobranças automáticas ou cancelar a renovação antes da próxima data de vencimento.',
          'Após a confirmação do pagamento, o BotVex API provisiona imediatamente a infraestrutura em nuvem — incluindo ampliação de armazenamento WebP no Cloudflare R2, serviços ativos, cotas mensais do BotVex API, acesso ao Conecte seu servidor, geração de imagens por IA e consultas diárias ao BotVex IA.',
          'Como regra geral de serviços digitais SaaS, valores referentes a ciclos mensais já iniciados não são reembolsáveis automaticamente nem há estorno proporcional por dias não utilizados após o cancelamento, salvo nos direitos legais obrigatórios e hipóteses objetivas descritas abaixo.',
        ],
      },
      {
        id: 'direito-legal-de-arrependimento',
        number: '03',
        title: 'Direito internacional de desistência em 14 dias e garantias legais locais',
        paragraphs: [
          'Em conformidade com legislações internacionais imperativas de proteção ao consumidor — incluindo a Diretiva Europeia de Direitos dos Consumidores (2011/83/UE), o Espaço Econômico Europeu (EEE), o Reino Unido e jurisdições equivalentes (como Suíça, Turquia e Israel), bem como prazos legais obrigatórios locais aplicáveis (incluindo o direito de arrependimento de 7 dias previsto no Código de Defesa do Consumidor no Brasil para compras online)—, consumidores individuais têm direito de cancelar a compra inicial e solicitar reembolso integral dentro do respectivo prazo legal aplicável, sem necessidade de justificativa.',
          'Nos termos dessas normas internacionais e das regras do Merchant of Record, o prazo legal obrigatório de 14 dias (ou prazo legal local superior/aplicável ao consumidor) incide sobre a aquisição inicial como consumidor, não se estendendo automaticamente a renovações mensais recorrentes posteriores nem a compras empresariais/B2B destinadas a uso corporativo ou revenda, salvo exigência legal imperativa.',
        ],
      },
      {
        id: 'diferenca-cancelamento-e-reembolso',
        number: '04',
        title: 'Diferença entre cancelamento de assinatura e pedido de reembolso',
        paragraphs: [
          'Para total clareza financeira, distinguimos claramente os dois procedimentos conforme nossa Documentação de assinaturas:',
        ],
        bullets: [
          'Cancelamento da assinatura: interrompe imediatamente futuras renovações automáticas sem multa nem taxas. Você mantém acesso integral ao plano pago até o término do ciclo já faturado, migrando automaticamente ao Plano Gratuito em seguida.',
          'Reembolso de cobrança: devolve os valores de uma transação já efetuada ao método de pagamento original. A partir do momento em que um reembolso é solicitado ou aprovado, os benefícios do plano pago são suspensos imediatamente e a conta retorna aos limites do Plano Gratuito (sendo restaurados apenas se o pedido for recusado e a assinatura seguir ativa).',
        ],
      },
      {
        id: 'cenarios-elegiveis-e-prazos',
        number: '05',
        title: 'Cenários elegíveis, critérios e prazos de crédito',
        paragraphs: [
          'Além dos prazos legais obrigatórios aplicáveis ao consumidor em sua compra inicial, a Search Link Core e nosso Merchant of Record avaliam e aprovam reembolsos nos seguintes cenários:',
        ],
        table: {
          headers: ['Cenário', 'Critério de elegibilidade', 'Canal de solicitação', 'Prazo estimado de estorno'],
          rows: [
            {
              category: 'Direito legal de arrependimento / desistência',
              collectedData: 'Consumidores na UE, EEE, Reino Unido (14 dias) e jurisdições com prazo legal obrigatório na compra inicial',
              processor: 'Link do recibo de compra / portal do Merchant of Record ou suporte oficial',
              retention: 'Aprovação em até 48 h; crédito bancário em 3 a 5 dias úteis',
            },
            {
              category: 'Cobrança duplicada ou erro de faturamento',
              collectedData: 'Cobrança dupla comprovada ou valor incorreto causado pelo processamento de pagamento',
              processor: 'Portal do recibo do Merchant of Record ou suporte com ID da transação',
              retention: 'Análise em 24–72 h; crédito no cartão em 3 a 5 dias úteis',
            },
            {
              category: 'Falha técnica crítica não resolvida',
              collectedData: 'Impossibilidade técnica comprovada atribuível ao BotVex API de liberar o plano contratado após relato',
              processor: 'Suporte técnico do BotVex API / Search Link Core com dados da conta',
              retention: 'Avaliação em 2–3 dias úteis; estorno em 3 a 5 dias úteis',
            },
            {
              category: 'Análise excepcional de boa-fé',
              collectedData: 'Solicitações recentes por engano involuntário sem consumo expressivo de cotas ou tráfego',
              processor: 'Análise conjunta caso a caso entre Search Link Core e Merchant of Record',
              retention: 'Resposta em 2–5 dias úteis; estorno em 3 a 5 dias úteis',
            },
          ],
        },
      },
      {
        id: 'exclusoes-e-prevencao-a-fraudes',
        number: '06',
        title: 'Exclusões de reembolso e prevenção contra abuso',
        paragraphs: [
          'Sem prejuízo dos direitos irrenunciáveis previstos na legislação aplicável ao consumidor, não caberá reembolso discricionário nas seguintes situações:',
        ],
        bullets: [
          'Suspensão ou encerramento decorrente de violação grave aos Termos e condições, Políticas de conteúdo (material proibido ou ilícito) ou Propriedade intelectual e responsabilidade.',
          'Consumo expressivo, automatizado ou abusivo de requisições API, geração de imagens por IA ou armazenamento antes do pedido discricionário fora de prazos legais obrigatórios.',
          'Renovações mensais automáticas não canceladas antes da data de vencimento, fora das exceções legais obrigatórias ou erros de cobrança comprovados.',
          'Contestações diretas junto ao banco (chargebacks) abertas antes de contatar nosso suporte ou o Merchant of Record: recomendamos utilizar primeiro o portal do recibo para solução ágil em 3 a 5 dias úteis sem bloqueios automáticos de segurança.',
        ],
      },
      {
        id: 'como-solicitar-reembolso',
        number: '07',
        title: 'Como solicitar reembolso ou gerenciar sua cobrança',
        paragraphs: [
          'Você pode gerenciar renovações, baixar faturas fiscais, cancelar a assinatura ou pedir reembolso diretamente pelo link do portal de cobrança presente no recibo emitido pelo Merchant of Record, ou entrando em contato com o suporte oficial do BotVex API informando seu e-mail de cadastro e o identificador da transação.',
          'Após o processamento pelo Merchant of Record, o estorno costuma aparecer na fatura do cartão ou conta em 3 a 5 dias úteis (podendo levar até 10 dias úteis conforme o banco emissor).',
        ],
      },
    ],
    footerNote:
      'BotVex API (Search Link Core) · Políticas de reembolso. Complementam nossa Documentação de pagamentos e clientes, Documentação de assinaturas, Termos e condições e Políticas de privacidade e uso.',
  },
};
