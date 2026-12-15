import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export const COMPANY_DOC_CONTENT: Record<SupportedLocale, PrivacyPolicyDocument> = {
  es: {
    documentTitle: 'Search Link Core — Empresa oficial',
    documentCategory: 'Documentación institucional y representación legal',
    effectiveLabel: 'Fecha de fundación',
    effectiveDate: 'Septiembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Plataforma representada',
    appliesTo: 'BotVex API (Web, Core API, Cloud & BotVex Asistente)',
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary:
      'Search Link Core es el nombre oficial de la empresa matriz y entidad tecnológica responsable de diseñar, operar, proteger y representar legal y comercialmente a la plataforma BotVex API y a toda su infraestructura de visión artificial, catálogos estructurados y endpoints.',
    sections: [
      {
        id: 'que-es-search-link-core',
        number: '01',
        title: 'Qué es Search Link Core y qué representa',
        paragraphs: [
          'Search Link Core es la organización tecnológica titular y operadora oficial de BotVex API. Aunque la plataforma comercial orientada a desarrolladores, comercios y agencias se presenta públicamente bajo la marca BotVex API, toda la arquitectura de núcleo, la propiedad intelectual, los compromisos contractuales, la facturación y el respaldo institucional corresponden oficialmente a Search Link Core.',
          'Ante clientes finales, socios tecnológicos, proveedores de nube, pasarelas de pago y autoridades competentes, Search Link Core actúa como la entidad representante de BotVex API, garantizando continuidad técnica y unidad jurídica bajo todos nuestros documentos publicados.',
        ],
      },
      {
        id: 'origen-e-historia',
        number: '02',
        title: 'Cuándo nace y cómo ha evolucionado',
        paragraphs: [
          'Search Link Core nace en septiembre de 2026 con el propósito concreto de eliminar la fricción técnica entre los archivos visuales de un negocio y los sistemas modernos de automatización conversacional. Desde su origen, el proyecto adoptó una hoja de ruta por etapas de ingeniería enfocada en confiabilidad real.',
        ],
        bullets: [
          'Etapa inicial y núcleo de extracción (septiembre de 2026): lanzamiento del motor base para normalizar imágenes en WebP, alojarlas de forma inmutable en la nube y exponer APIs estructuradas listas para bots.',
          'Etapa de escalabilidad y facturación: implementación de colas justas por usuario, control granular de cuotas mensuales, almacenamiento por plan y arquitectura preparada para crecimiento comercial.',
          'Etapa de ciberseguridad: endurecimiento integral frente a abusos automatizados, validación criptográfica de cabeceras (X-SearchLink-Signature / HMAC-SHA256), bloqueo anti-ráfagas, reversión automática ante contenido prohibido y protección contra SSRF.',
          'Etapa multiagente de visión y evolución a BotVex API (diciembre de 2026): incorporación de un motor multiagente de tres modelos de visión trabajando en paralelo para multiplicar la velocidad y precisión de mapeo, consolidando la identidad pública de la plataforma como BotVex API bajo el respaldo oficial de Search Link Core.',
        ],
      },
      {
        id: 'mision-y-objetivo',
        number: '03',
        title: 'Misión, visión y objetivo principal',
        paragraphs: [
          'El objetivo central de Search Link Core es democratizar el acceso a catálogos visuales inteligentes de grado productivo para que cualquier comercio, desarrollador independiente o agencia pueda conectar su inventario con asistentes de WhatsApp, Telegram, web o aplicaciones propias en minutos y con costos mínimos de operación.',
        ],
        bullets: [
          'Precisión visual automatizada: transformar fotografías brutas o URLs públicas en objetos JSON limpios con nombre, categoría, descripción semántica y enlaces WebP optimizados.',
          'Eficiencia multiagente: distribuir la carga de análisis entre múltiples agentes de procesamiento automatizado especializados para evitar cuellos de botella y mantener tiempos de respuesta predecibles incluso bajo alta concurrencia.',
          'Control total para el cliente: ofrecer herramientas integradas de tráfico, suspensión instantánea, Modo Agencia para servidores externos y asistente BotVex Asistente sin encerrar al usuario en flujos opacos.',
        ],
      },
      {
        id: 'relacion-con-botvex-api',
        number: '04',
        title: 'Relación entre Search Link Core y BotVex API',
        paragraphs: [
          'Search Link Core y BotVex API forman una misma unidad técnica y operativa con roles claramente definidos:',
        ],
        table: {
          headers: ['Concepto', 'Rol oficial', 'Alcance', 'Vigencia'],
          rows: [
            {
              category: 'Search Link Core',
              collectedData: 'Empresa oficial y entidad titular',
              processor: 'Representación legal, propiedad intelectual, núcleo Core e infraestructura',
              retention: 'Desde sept. 2026',
            },
            {
              category: 'BotVex API',
              collectedData: 'Plataforma pública y marca comercial',
              processor: 'Interfaz web, APIs de catálogo, BotVex Asistente, planes y Modo Agencia',
              retention: 'Operación continua',
            },
            {
              category: 'Credenciales y cabeceras técnicas',
              collectedData: 'Prefijos sl_core_ / slk_ y X-SearchLink-Signature',
              processor: 'Compatibilidad criptográfica oficial emitida por Search Link Core para BotVex API',
              retention: 'Permanente',
            },
          ],
        },
      },
      {
        id: 'marco-legal-y-confianza',
        number: '05',
        title: 'Marco legal, seguridad y documentación vinculada',
        paragraphs: [
          'Toda referencia a "Search Link Core" o "BotVex API" dentro de los contratos, avisos en pantalla, reportes PDF, esquemas OpenAPI o paneles de cuenta remite al mismo marco institucional encabezado por Search Link Core.',
          'El funcionamiento detallado de la plataforma se rige conjuntamente por nuestros Términos y condiciones, Políticas de privacidad y uso, Políticas de contenido, Políticas de cookies, Propiedad intelectual, límites y responsabilidad, Modo Agencia y Documentación de tráfico.',
        ],
      },
    ],
    footerNote:
      'Search Link Core · Empresa oficial representante de BotVex API. Fundada en septiembre de 2026. Consulta también nuestros Términos y condiciones y Políticas de privacidad y uso.',
  },
  en: {
    documentTitle: 'Search Link Core — Official Company',
    documentCategory: 'Corporate Documentation & Official Legal Representation',
    effectiveLabel: 'Founded',
    effectiveDate: 'September 2026',
    versionLabel: 'Version',
    version: '1.0',
    appliesToLabel: 'Represented Platform',
    appliesTo: 'BotVex API (Web, Core API, Cloud & BotVex Asistente)',
    backLabel: 'Close',
    tocHeading: 'Document contents',
    mobileTocToggleLabel: 'Section index',
    leadSummary:
      'Search Link Core is the official parent company and technology entity responsible for designing, operating, securing, and legally representing the BotVex API platform and all of its vision AI, structured catalog, and API endpoint infrastructure.',
    sections: [
      {
        id: 'what-is-search-link-core',
        number: '01',
        title: 'What Search Link Core is and what it represents',
        paragraphs: [
          'Search Link Core is the parent technology organization that owns and operates BotVex API. While the developer-facing, merchant-facing, and agency-facing product brand is BotVex API, all core architecture, intellectual property, contractual commitments, billing governance, and institutional backing belong officially to Search Link Core.',
          'Before end customers, technology partners, cloud infrastructure providers, payment processors, and regulatory authorities, Search Link Core acts as the official entity representing BotVex API across all published documentation.',
        ],
      },
      {
        id: 'founding-and-evolution',
        number: '02',
        title: 'When it was founded and how it evolved',
        paragraphs: [
          'Search Link Core was founded in September 2026 with a clear engineering goal: removing technical friction between raw business product photos and modern conversational automation systems. From day one, the company progressed through focused engineering stages built for production reliability.',
        ],
        bullets: [
          'Founding & extraction engine (September 2026): launch of the core pipeline to normalize images into WebP, host them immutably in object storage, and expose structured APIs for bots.',
          'Scalability & billing stage: introduction of fair per-user job queues, granular monthly quota enforcement, and tier-aware resource isolation.',
          'Cybersecurity hardening stage: multi-layer defense against automated abuse, cryptographic request verification (X-SearchLink-Signature / HMAC-SHA256), anti-burst throttling, automated moderation rollback, and SSRF protection.',
          'Multi-agent vision stage & BotVex API identity (December 2026): deployment of a three-agent vision architecture working in parallel to scale mapping throughput and accuracy, launching the unified platform brand BotVex API under Search Link Core.',
        ],
      },
      {
        id: 'mission-and-objective',
        number: '03',
        title: 'Mission and primary objective',
        paragraphs: [
          'Search Link Core’s main objective is to make production-grade visual catalog infrastructure accessible to any business, developer, or agency—allowing inventory to connect seamlessly with WhatsApp bots, Telegram assistants, web chats, and custom apps in minutes at minimal operating cost.',
        ],
        bullets: [
          'Automated visual accuracy: convert raw product uploads or public web catalogs into clean JSON records with product names, categories, semantic descriptions, and optimized WebP URLs.',
          'Multi-agent resilience: distribute vision analysis across independent AI vision providers so traffic spikes never bottleneck a single model.',
          'Transparent control: equip operators with live traffic telemetry, instant pause controls, Agency Mode self-hosted syncing, and the BotVex Asistente tester.',
        ],
      },
      {
        id: 'relationship-with-botvex-api',
        number: '04',
        title: 'Relationship between Search Link Core and BotVex API',
        paragraphs: [
          'Search Link Core and BotVex API operate as one unified technical and corporate organization with clear responsibilities:',
        ],
        table: {
          headers: ['Entity', 'Official Role', 'Scope', 'Status'],
          rows: [
            {
              category: 'Search Link Core',
              collectedData: 'Official parent company',
              processor: 'Legal representation, IP ownership, core engine, and platform governance',
              retention: 'Founded Sept 2026',
            },
            {
              category: 'BotVex API',
              collectedData: 'Public platform & product brand',
              processor: 'Web workspace, catalog APIs, BotVex Asistente, subscription plans, and Agency Mode',
              retention: 'Active platform',
            },
            {
              category: 'Technical credentials & headers',
              collectedData: 'sl_core_ / slk_ keys & X-SearchLink-Signature',
              processor: 'Official cryptographic protocol issued by Search Link Core for BotVex API',
              retention: 'Permanent',
            },
          ],
        },
      },
      {
        id: 'legal-framework',
        number: '05',
        title: 'Legal framework and linked documentation',
        paragraphs: [
          'Any reference to "Search Link Core" or "BotVex API" across service agreements, OpenAPI schemas, PDF exports, or account dashboards refers to the same institutional framework represented by Search Link Core.',
          'Platform operations are governed jointly by our Terms and Conditions, Privacy and Usage Policies, Content Policies, Cookie Policies, Intellectual Property and Liability, Agency Mode, and Traffic documentation.',
        ],
      },
    ],
    footerNote:
      'Search Link Core · Official company representing BotVex API. Founded in September 2026. Also review our Terms and Conditions and Privacy and Usage Policies.',
  },
  pt: {
    documentTitle: 'Search Link Core — Empresa oficial',
    documentCategory: 'Documentação institucional e representação legal',
    effectiveLabel: 'Fundação',
    effectiveDate: 'Setembro de 2026',
    versionLabel: 'Versão',
    version: '1.0',
    appliesToLabel: 'Plataforma representada',
    appliesTo: 'BotVex API (Web, Core API, Cloud e BotVex Asistente)',
    backLabel: 'Fechar',
    tocHeading: 'Conteúdo do documento',
    mobileTocToggleLabel: 'Índice de seções',
    leadSummary:
      'Search Link Core é o nome oficial da empresa matriz e entidade tecnológica responsável por projetar, operar, proteger e representar legal e comercialmente a plataforma BotVex API e toda a sua infraestrutura de visão computacional, catálogos estruturados e endpoints.',
    sections: [
      {
        id: 'o-que-e-search-link-core',
        number: '01',
        title: 'O que é a Search Link Core e o que representa',
        paragraphs: [
          'A Search Link Core é a organização tecnológica titular e operadora oficial da BotVex API. Embora o produto voltado a desenvolvedores, lojas e agências seja apresentado ao público com o nome comercial BotVex API, toda a arquitetura central, propriedade intelectual, compromissos contratuais, faturamento e respaldo institucional pertencem oficialmente à Search Link Core.',
          'Perante clientes finais, parceiros tecnológicos, provedores de nuvem, meios de pagamento e autoridades aplicáveis, a Search Link Core atua como a entidade representante oficial da BotVex API.',
        ],
      },
      {
        id: 'origem-e-evolucao',
        number: '02',
        title: 'Quando nasceu e como evoluiu',
        paragraphs: [
          'A Search Link Core nasceu em setembro de 2026 com o propósito direto de eliminar o atrito técnico entre imagens brutas de produtos e sistemas modernos de automação conversacional. Desde a origem, o projeto avançou por etapas estruturadas de engenharia focadas em confiabilidade real.',
        ],
        bullets: [
          'Etapa inicial e núcleo de extração (setembro de 2026): lançamento do motor base para comprimir imagens em WebP, hospedar de forma imutável na nuvem e expor APIs estruturadas para bots.',
          'Etapa de escalabilidade e faturamento: criação de filas justas por usuário, controle de cotas mensais e isolamento operacional por plano.',
          'Etapa de cibersegurança: blindagem contra abuso automatizado, validação criptográfica de cabeçalhos (X-SearchLink-Signature / HMAC-SHA256), proteção anti-rajadas, reversão automática de conteúdo proibido e proteção contra SSRF.',
          'Etapa multiagente de visão e marca BotVex API (dezembro de 2026): integração de três modelos de visão em paralelo para acelerar o mapeamento de catálogos, consolidando a identidade pública da plataforma como BotVex API sob representação oficial da Search Link Core.',
        ],
      },
      {
        id: 'missao-e-objetivo',
        number: '03',
        title: 'Missão e objetivo principal',
        paragraphs: [
          'O objetivo principal da Search Link Core é tornar acessível a infraestrutura de catálogos visuais inteligentes em nível de produção para que qualquer loja, desenvolvedor ou agência conecte seu inventário a bots no WhatsApp, Telegram, web chats ou aplicativos próprios em minutos e com custo mínimo.',
        ],
        bullets: [
          'Precisão visual automatizada: transformar fotos enviadas ou URLs públicas em registros JSON estruturados com nome, categoria, descrição semântica e links WebP otimizados.',
          'Resiliência multiagente: distribuir a análise visual entre múltiplos provedores de IA para evitar saturação e manter respostas rápidas mesmo em picos de acesso.',
          'Controle completo: disponibilizar métricas de tráfego ao vivo, suspensão imediata, Modo Agência para servidor próprio e o assistente BotVex Asistente.',
        ],
      },
      {
        id: 'relacao-com-botvex-api',
        number: '04',
        title: 'Relação entre Search Link Core e BotVex API',
        paragraphs: [
          'A Search Link Core e a BotVex API compõem uma única organização técnica e jurídica com papéis bem definidos:',
        ],
        table: {
          headers: ['Entidade', 'Papel oficial', 'Escopo', 'Vigência'],
          rows: [
            {
              category: 'Search Link Core',
              collectedData: 'Empresa oficial e titular',
              processor: 'Representação legal, propriedade intelectual, motor Core e infraestrutura',
              retention: 'Desde set. 2026',
            },
            {
              category: 'BotVex API',
              collectedData: 'Plataforma pública e marca comercial',
              processor: 'Aplicação web, APIs de catálogo, BotVex Asistente, planos e Modo Agência',
              retention: 'Operação contínua',
            },
            {
              category: 'Credenciais e cabeçalhos técnicos',
              collectedData: 'Prefixos sl_core_ / slk_ e X-SearchLink-Signature',
              processor: 'Protocolo criptográfico oficial emitido pela Search Link Core para a BotVex API',
              retention: 'Permanente',
            },
          ],
        },
      },
      {
        id: 'marco-legal',
        number: '05',
        title: 'Marco legal e documentação vinculada',
        paragraphs: [
          'Qualquer menção a "Search Link Core" ou "BotVex API" nos contratos, cabeçalhos, relatórios em PDF, esquemas OpenAPI ou painéis de conta refere-se à mesma estrutura institucional liderada pela Search Link Core.',
          'O uso da plataforma é regido em conjunto pelos nossos Termos e condições, Políticas de privacidade e uso, Políticas de conteúdo, Políticas de cookies, Propriedade intelectual e responsabilidade, Modo Agência e Documentação de tráfego.',
        ],
      },
    ],
    footerNote:
      'Search Link Core · Empresa oficial representante da BotVex API. Fundada em setembro de 2026. Consulte também nossos Termos e condições e Políticas de privacidade e uso.',
  },
};
