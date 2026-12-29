import type { SupportedLocale } from './i18n';
import type { LegalDocId } from '../components/LegalDocumentPage';

export interface FanCardLocaleCopy {
  subline: string;
  userPrompt: string;
  botIntro: string;
  inputPlaceholder: string;
  itemTitles: [string, string];
}

export interface VisionSampleLocaleCopy {
  title: string;
  category: string;
  subcategory: string;
  description: string;
}

export interface DesktopPresentationCopy {
  nav: {
    guides: string;
    pricing: string;
    quotas: string;
    privacy: string;
    terms: string;
    contact: string;
    getStarted: string;
    openWorkspace: string;
  };
  hero: {
    title: string;
    desc: string;
    signIn: string;
    openWorkspaceLower: string;
    metaLine: string;
    fanCards: Record<string, FanCardLocaleCopy>;
  };
  cloud: {
    title: string;
    desc: string;
  };
  urlExtraction: {
    title: string;
    desc: string;
    badge: string;
    statusTyping: string;
    statusSearching: string;
    statusHiding: string;
    statusIsolated: (count: number) => string;
  };
  multiAgent: {
    title: string;
    desc: string;
    stages: Array<{ index: string; title: string; body: string }>;
    structuredBy: string;
    schemaValidated: string;
    samples: Record<string, VisionSampleLocaleCopy>;
  };
  studio: {
    title: string;
    desc: string;
    highlights: Array<{ index: string; title: string; body: string }>;
    prompts: Record<string, string>;
  };
  faq: {
    title: string;
    desc: string;
    guideLink: string;
  };
  footer: {
    tagline: string;
    subTagline: string;
    legalHeading: string;
    docsHeading: string;
    subscriptionsHeading: string;
    comparePlans: string;
    subscriptionLabels: Partial<Record<LegalDocId, string>>;
  };
}

export const DESKTOP_PRESENTATION_COPY: Record<
  SupportedLocale,
  DesktopPresentationCopy
> = {
  en: {
    nav: {
      guides: 'Guides',
      pricing: 'Pricing',
      quotas: 'Quotas',
      privacy: 'Privacy',
      terms: 'Terms',
      contact: 'Contact',
      getStarted: 'Get Started',
      openWorkspace: 'Open Workspace',
    },
    hero: {
      title: 'One visual catalog API for every messaging channel.',
      desc: 'Turn any store link into a fast WebP JSON catalog API, plus one Cloud API for real-time image compression, R2 storage, voice-note audio transcription, AI vision analysis, and text-to-reply chat—ready for n8n, Make, WhatsApp, Instagram, Telegram, Messenger, and Discord.',
      signIn: 'Sign in',
      openWorkspaceLower: 'Open workspace',
      metaLine:
        'REST JSON & OpenAPI 3.1 · Cloud API (WebP, Audio, Text & Vision) · Free ($0/mo)',
      fanCards: {
        whatsapp: {
          subline: 'WhatsApp Catalog',
          userPrompt: 'Specialty beans & mugs?',
          botIntro: 'Freshly roasted in stock:',
          inputPlaceholder: 'Message',
          itemTitles: ['Ethiopia Guji', 'Stoneware Mug'],
        },
        instagram: {
          subline: 'Instagram DM',
          userPrompt: 'Botanical gift picks?',
          botIntro: 'Studio favorites ready today:',
          inputPlaceholder: 'Message...',
          itemTitles: ['Repair Serum', 'Santal Candle'],
        },
        telegram: {
          subline: 'Telegram Bot',
          userPrompt: 'Weekend travel gear?',
          botIntro: 'Curated carry editions:',
          inputPlaceholder: 'Write a message...',
          itemTitles: ['Cognac Tote', 'Rangefinder M3'],
        },
        messenger: {
          subline: 'Messenger',
          userPrompt: 'Desk lamp & seating?',
          botIntro: 'Ready for express dispatch:',
          inputPlaceholder: 'Aa',
          itemTitles: ['Cream Lamp', 'Studio Chair'],
        },
        discord: {
          subline: 'Discord App',
          userPrompt: '/menu burger & shake',
          botIntro: 'BotVex · Kitchen Match',
          inputPlaceholder: 'Message #crave-order',
          itemTitles: ['Brioche Melt', 'Cocoa Shake'],
        },
      },
    },
    cloud: {
      title: 'Compressed in the cloud, ready for every bot.',
      desc: 'Every catalog image is compressed to WebP, absorbed into global edge storage, and streamed in real time to your API endpoints.',
    },
    urlExtraction: {
      title: 'Search any store link. Extract every product cleanly.',
      desc: 'Paste any Shopify, WooCommerce, or custom storefront URL and watch BotVex API locate, isolate, and organize high-resolution product photography automatically.',
      badge: 'Storefront URL',
      statusTyping: 'Entering store address...',
      statusSearching: 'Scanning storefront for product frames...',
      statusHiding: 'Preparing next store scan...',
      statusIsolated: (count) => `${count} product images isolated`,
    },
    multiAgent: {
      title: 'Raw product photos turned into clean catalog schemas.',
      desc: 'Three coordinated AI vision agents analyze isolated imagery, normalize titles, categories, and descriptions, and publish production JSON with zero manual tagging.',
      stages: [
        {
          index: '01.',
          title: 'Primary Visual Lead',
          body: 'Inspects product silhouette, material texture, finish, and commercial context from clean pixels.',
        },
        {
          index: '02.',
          title: 'Cross-Agent Verification',
          body: 'Validates category hierarchy, normalizes multilingual labels, and strips noisy descriptions.',
        },
        {
          index: '03.',
          title: 'Strict Schema & Endpoint Sync',
          body: 'Locks validated JSON records and updates your live REST endpoints immediately.',
        },
      ],
      structuredBy: 'Structured by 3 AI Agents',
      schemaValidated: 'Schema Validated',
      samples: {
        camera: {
          title: 'Rangefinder M3 Camera',
          category: 'Optics & Audio',
          subcategory: '35mm Film Cameras',
          description:
            'Brushed silver top plate with textured black grip and 35mm prime lens.',
        },
        lamp: {
          title: 'Sculptural Ceramic Lamp',
          category: 'Home & Lighting',
          subcategory: 'Table Lamps',
          description:
            'Matte warm cream ceramic dome shade diffusing soft ambient architectural glow.',
        },
        matcha: {
          title: 'Ceremonial Matcha Set',
          category: 'Food & Beverage',
          subcategory: 'Tea & Infusions',
          description:
            'Hand-glazed sage stoneware bowl paired with bamboo chasen and airtight tin.',
        },
        watch: {
          title: 'Australis Automatic Watch',
          category: 'Accessories',
          subcategory: 'Mechanical Timepieces',
          description:
            'Brushed gold 40mm case with Roman numerals, date aperture, and leather strap.',
        },
      },
    },
    studio: {
      title: 'Upgrade ordinary product photos into studio assets.',
      desc: 'Harmonize natural studio lighting, replace cluttered backdrops, and sync lighter WebP frames directly into your live API endpoints.',
      highlights: [
        {
          index: '01.',
          title: 'Express Priority Queue',
          body: 'Single-image refinements run in an express lane so catalog updates never wait behind bulk imports.',
        },
        {
          index: '02.',
          title: 'Automatic WebP Re-Compression',
          body: 'Upgraded visuals stay lightweight on Cloudflare R2 while preserving crisp product details.',
        },
        {
          index: '03.',
          title: 'Zero Broken Endpoint Links',
          body: 'Existing REST endpoints and chat bots receive upgraded product photography automatically.',
        },
      ],
      prompts: {
        vase: 'Warm limestone pedestal, crisp morning shadows, studio tone',
        sneaker:
          'Clean travertine floor, soft diffused daylight, crisp edge contrast',
        turntable:
          'Architectural room lighting, remove background clutter, warm balance',
        'olive-oil':
          'Editorial kitchen countertop, golden hour highlights, clean bottle reflection',
      },
    },
    faq: {
      title: 'Clear answers before you ship.',
      desc: 'Everything automation builders ask about n8n, Make, messaging bots, WebP delivery speeds, traffic limits, and agency setups.',
      guideLink: 'Read implementation guide',
    },
    footer: {
      tagline:
        'Visual catalog REST APIs, multi-agent indexing, and edge WebP delivery built for conversational commerce and workflow automation.',
      subTagline:
        'Structured visual endpoints for modern chat & workflow engines.',
      legalHeading: 'Legal & Content',
      docsHeading: 'Documentation',
      subscriptionsHeading: 'Subscriptions & Plans',
      comparePlans: 'Compare Plans & Quotas',
      subscriptionLabels: {
        subscriptions: 'Subscriptions Documentation',
        'plan-free': 'Free Plan Documentation',
        'plan-plus': 'Plus Plan Documentation',
        'plan-plus-max': 'Plus+ Plan Documentation',
        'plan-pro': 'Pro Plan Documentation',
        'plan-pro-max': 'Pro+ Plan Documentation',
      },
    },
  },
  es: {
    nav: {
      guides: 'Guías',
      pricing: 'Precios',
      quotas: 'Cuotas',
      privacy: 'Privacidad',
      terms: 'Términos',
      contact: 'Contacto',
      getStarted: 'Empezar',
      openWorkspace: 'Abrir Panel',
    },
    hero: {
      title: 'Una API de catálogo visual para cada canal de mensajería.',
      desc: 'Convierte cualquier enlace de tienda en una API JSON de catálogo WebP rápida, más una Cloud API para compresión en tiempo real, almacenamiento R2, transcripción de notas de voz, análisis de visión IA y respuestas de texto—lista para n8n, Make, WhatsApp, Instagram, Telegram, Messenger y Discord.',
      signIn: 'Iniciar sesión',
      openWorkspaceLower: 'Abrir panel',
      metaLine:
        'REST JSON y OpenAPI 3.1 · Cloud API (WebP, Audio, Texto y Visión) · Gratis ($0/mes)',
      fanCards: {
        whatsapp: {
          subline: 'Catálogo WhatsApp',
          userPrompt: '¿Café de origen y tazas?',
          botIntro: 'Recién tostado en stock:',
          inputPlaceholder: 'Mensaje',
          itemTitles: ['Etiopía Guji', 'Taza Cerámica'],
        },
        instagram: {
          subline: 'Instagram DM',
          userPrompt: '¿Ideas de regalo botánico?',
          botIntro: 'Favoritos listos hoy:',
          inputPlaceholder: 'Mensaje...',
          itemTitles: ['Sérum Reparador', 'Vela Sándalo'],
        },
        telegram: {
          subline: 'Bot de Telegram',
          userPrompt: '¿Accesorios para viaje?',
          botIntro: 'Ediciones seleccionadas:',
          inputPlaceholder: 'Escribe un mensaje...',
          itemTitles: ['Bolso Coñac', 'Cámara M3'],
        },
        messenger: {
          subline: 'Messenger',
          userPrompt: '¿Lámpara y silla de estudio?',
          botIntro: 'Listo para envío rápido:',
          inputPlaceholder: 'Aa',
          itemTitles: ['Lámpara Crema', 'Silla Estudio'],
        },
        discord: {
          subline: 'App de Discord',
          userPrompt: '/menu hamburguesa y malteada',
          botIntro: 'BotVex · Pedido Cocina',
          inputPlaceholder: 'Mensaje #crave-order',
          itemTitles: ['Brioche Melt', 'Malteada Cacao'],
        },
      },
    },
    cloud: {
      title: 'Comprimido en la nube, listo para cada bot.',
      desc: 'Cada imagen del catálogo se comprime a WebP, se guarda en almacenamiento edge global y se envía en tiempo real a tus endpoints API.',
    },
    urlExtraction: {
      title: 'Busca cualquier tienda. Extrae cada producto con limpieza.',
      desc: 'Pega cualquier enlace de Shopify, WooCommerce o tienda propia y observa cómo BotVex API localiza, aísla y organiza fotografías de producto en alta resolución automáticamente.',
      badge: 'URL de tienda',
      statusTyping: 'Ingresando dirección de la tienda...',
      statusSearching: 'Escaneando productos de la tienda...',
      statusHiding: 'Preparando el siguiente escaneo...',
      statusIsolated: (count) => `${count} imágenes de productos aisladas`,
    },
    multiAgent: {
      title: 'Fotos crudas convertidas en esquemas de catálogo limpios.',
      desc: 'Tres agentes de visión con IA analizan imágenes aisladas, normalizan títulos, categorías y descripciones, y publican JSON de producción sin etiquetado manual.',
      stages: [
        {
          index: '01.',
          title: 'Líder Visual Principal',
          body: 'Inspecciona silueta, textura, acabado y contexto comercial del producto a partir de píxeles limpios.',
        },
        {
          index: '02.',
          title: 'Verificación Cruzada',
          body: 'Valida la jerarquía de categorías, normaliza etiquetas multilingües y elimina descripciones con ruido.',
        },
        {
          index: '03.',
          title: 'Esquema Estricto y Sync',
          body: 'Bloquea registros JSON validados y actualiza tus endpoints REST en vivo al instante.',
        },
      ],
      structuredBy: 'Estructurado por 3 Agentes IA',
      schemaValidated: 'Esquema Validado',
      samples: {
        camera: {
          title: 'Cámara Rangefinder M3',
          category: 'Óptica y Audio',
          subcategory: 'Cámaras 35mm',
          description:
            'Placa superior plateada cepillada con agarre negro texturizado y lente 35mm.',
        },
        lamp: {
          title: 'Lámpara Escultórica Cerámica',
          category: 'Hogar e Iluminación',
          subcategory: 'Lámparas de Mesa',
          description:
            'Pantalla cúpula en cerámica crema mate que difunde una luz ambiental cálida.',
        },
        matcha: {
          title: 'Set Matcha Ceremonial',
          category: 'Alimentos y Bebidas',
          subcategory: 'Té e Infusiones',
          description:
            'Cuenco de gres verde salvia esmaltado a mano con batidor de bambú y lata hermética.',
        },
        watch: {
          title: 'Reloj Automático Australis',
          category: 'Accesorios',
          subcategory: 'Relojería Mecánica',
          description:
            'Caja dorada cepillada de 40mm con números romanos, fechador y correa de cuero.',
        },
      },
    },
    studio: {
      title: 'Convierte fotos comunes en piezas de estudio.',
      desc: 'Armoniza iluminación natural de estudio, reemplaza fondos desordenados y sincroniza imágenes WebP más ligeras directo en tus endpoints en vivo.',
      highlights: [
        {
          index: '01.',
          title: 'Cola Prioritaria Express',
          body: 'Los retoques individuales corren en un carril rápido para no esperar importaciones masivas.',
        },
        {
          index: '02.',
          title: 'Recompresión WebP Automática',
          body: 'Las imágenes mejoradas se mantienen ligeras en Cloudflare R2 conservando cada detalle.',
        },
        {
          index: '03.',
          title: 'Cero Enlaces Rotos',
          body: 'Tus endpoints REST y bots existentes reciben las fotos mejoradas automáticamente.',
        },
      ],
      prompts: {
        vase: 'Pedestal cálido de piedra caliza, sombras de mañana, tono estudio',
        sneaker:
          'Piso de travertino limpio, luz difusa natural, contraste nítido',
        turntable:
          'Iluminación arquitectónica, sin desorden de fondo, balance cálido',
        'olive-oil':
          'Encimera editorial, reflejos dorados de tarde, vidrio limpio',
      },
    },
    faq: {
      title: 'Respuestas claras antes de publicar.',
      desc: 'Todo lo que preguntan los creadores de automatizaciones sobre n8n, Make, bots de mensajería, velocidad WebP, límites de tráfico y modo agencia.',
      guideLink: 'Leer guía de implementación',
    },
    footer: {
      tagline:
        'APIs REST de catálogo visual, indexación multi-agente y entrega WebP edge para comercio conversacional y automatización.',
      subTagline:
        'Endpoints visuales estructurados para motores de chat y flujos modernos.',
      legalHeading: 'Legal y Contenido',
      docsHeading: 'Documentación',
      subscriptionsHeading: 'Suscripciones y Planes',
      comparePlans: 'Comparar Planes y Cuotas',
      subscriptionLabels: {
        subscriptions: 'Documentación de Suscripciones',
        'plan-free': 'Plan Gratis',
        'plan-plus': 'Plan Plus',
        'plan-plus-max': 'Plan Plus+',
        'plan-pro': 'Plan Pro',
        'plan-pro-max': 'Plan Pro+',
      },
    },
  },
  pt: {
    nav: {
      guides: 'Guias',
      pricing: 'Preços',
      quotas: 'Cotas',
      privacy: 'Privacidade',
      terms: 'Termos',
      contact: 'Contato',
      getStarted: 'Começar',
      openWorkspace: 'Abrir Painel',
    },
    hero: {
      title: 'Uma API de catálogo visual para cada canal de mensagens.',
      desc: 'Transforme qualquer link de loja em uma API JSON de catálogo WebP rápida, além de uma Cloud API para compressão em tempo real, armazenamento R2, transcrição de áudio, visão IA e respostas em texto—pronta para n8n, Make, WhatsApp, Instagram, Telegram, Messenger e Discord.',
      signIn: 'Entrar',
      openWorkspaceLower: 'Abrir painel',
      metaLine:
        'REST JSON & OpenAPI 3.1 · Cloud API (WebP, Áudio, Texto e Visão) · Grátis (US$ 0/mês)',
      fanCards: {
        whatsapp: {
          subline: 'Catálogo WhatsApp',
          userPrompt: 'Cafés especiais e canecas?',
          botIntro: 'Torra fresca em estoque:',
          inputPlaceholder: 'Mensagem',
          itemTitles: ['Etiópia Guji', 'Caneca Cerâmica'],
        },
        instagram: {
          subline: 'Instagram DM',
          userPrompt: 'Sugestões de presentes?',
          botIntro: 'Favoritos prontos hoje:',
          inputPlaceholder: 'Mensagem...',
          itemTitles: ['Sérum Reparador', 'Vela Sândalo'],
        },
        telegram: {
          subline: 'Bot do Telegram',
          userPrompt: 'Itens para viagem?',
          botIntro: 'Edições selecionadas:',
          inputPlaceholder: 'Escreva uma mensagem...',
          itemTitles: ['Bolsa Conhaque', 'Câmera M3'],
        },
        messenger: {
          subline: 'Messenger',
          userPrompt: 'Luminária e cadeira?',
          botIntro: 'Pronto para envio rápido:',
          inputPlaceholder: 'Aa',
          itemTitles: ['Luminária Creme', 'Cadeira Estúdio'],
        },
        discord: {
          subline: 'App Discord',
          userPrompt: '/menu burger e shake',
          botIntro: 'BotVex · Pedido Cozinha',
          inputPlaceholder: 'Mensagem #crave-order',
          itemTitles: ['Brioche Melt', 'Shake Cacau'],
        },
      },
    },
    cloud: {
      title: 'Comprimido na nuvem, pronto para cada bot.',
      desc: 'Cada imagem do catálogo é comprimida em WebP, salva no armazenamento edge global e transmitida em tempo real para seus endpoints API.',
    },
    urlExtraction: {
      title: 'Pesquise qualquer loja. Extraia cada produto com limpeza.',
      desc: 'Cole qualquer URL da Shopify, WooCommerce ou loja própria e veja a BotVex API localizar, isolar e organizar fotos em alta resolução automaticamente.',
      badge: 'URL da loja',
      statusTyping: 'Digitando endereço da loja...',
      statusSearching: 'Escaneando produtos da loja...',
      statusHiding: 'Preparando próximo escaneamento...',
      statusIsolated: (count) => `${count} imagens de produtos isoladas`,
    },
    multiAgent: {
      title: 'Fotos brutas transformadas em esquemas de catálogo limpos.',
      desc: 'Três agentes de visão com IA analisam imagens isoladas, padronizam títulos, categorias e descrições e publicam JSON de produção sem marcação manual.',
      stages: [
        {
          index: '01.',
          title: 'Líder Visual Principal',
          body: 'Analisa silhueta, textura, acabamento e contexto comercial a partir de pixels limpos.',
        },
        {
          index: '02.',
          title: 'Verificação Cruzada',
          body: 'Valida hierarquia de categorias, normaliza rótulos multilíngues e remove ruídos.',
        },
        {
          index: '03.',
          title: 'Esquema Estrito e Sync',
          body: 'Trava registros JSON validados e atualiza seus endpoints REST ao vivo imediatamente.',
        },
      ],
      structuredBy: 'Estruturado por 3 Agentes IA',
      schemaValidated: 'Esquema Validado',
      samples: {
        camera: {
          title: 'Câmera Rangefinder M3',
          category: 'Óptica e Áudio',
          subcategory: 'Câmeras 35mm',
          description:
            'Topo prateado escovado com empunhadura preta texturizada e lente 35mm.',
        },
        lamp: {
          title: 'Luminária Escultural Cerâmica',
          category: 'Casa e Iluminação',
          subcategory: 'Abajures',
          description:
            'Cúpula em cerâmica creme fosca difundindo luz ambiente suave e quente.',
        },
        matcha: {
          title: 'Kit Matcha Cerimonial',
          category: 'Alimentos e Bebidas',
          subcategory: 'Chás e Infusões',
          description:
            'Tigela artesanal verde sálvia com batedor de bambu e lata hermética.',
        },
        watch: {
          title: 'Relógio Automático Australis',
          category: 'Acessórios',
          subcategory: 'Relógios Mecânicos',
          description:
            'Caixa dourada escovada de 40mm com algarismos romanos, data e pulseira de couro.',
        },
      },
    },
    studio: {
      title: 'Transforme fotos comuns em imagens de estúdio.',
      desc: 'Harmonize iluminação natural de estúdio, substitua fundos poluídos e sincronize arquivos WebP leves diretamente nos seus endpoints ativos.',
      highlights: [
        {
          index: '01.',
          title: 'Fila Prioritária Express',
          body: 'Ajustes individuais rodam em fila expressa sem esperar importações em massa.',
        },
        {
          index: '02.',
          title: 'Recompressão WebP Automática',
          body: 'Visuais atualizados permanecem leves no Cloudflare R2 preservando detalhes nítidos.',
        },
        {
          index: '03.',
          title: 'Zero Links Quebrados',
          body: 'Endpoints REST e bots existentes recebem as fotos aprimoradas automaticamente.',
        },
      ],
      prompts: {
        vase: 'Pedestal de calcário quente, sombras da manhã, tom de estúdio',
        sneaker:
          'Piso de travertino limpo, luz natural difusa, contraste nítido',
        turntable:
          'Iluminação arquitetônica, fundo limpo sem ruído, equilíbrio quente',
        'olive-oil':
          'Bancada editorial, brilho dourado de fim de tarde, reflexo limpo',
      },
    },
    faq: {
      title: 'Respostas claras antes de publicar.',
      desc: 'Tudo o que criadores de automação perguntam sobre n8n, Make, bots de mensagens, velocidade WebP, limites de tráfego e modo agência.',
      guideLink: 'Ler guia de implementação',
    },
    footer: {
      tagline:
        'APIs REST de catálogo visual, indexação multi-agente e entrega WebP edge para comércio conversacional e automação.',
      subTagline:
        'Endpoints visuais estruturados para engines modernos de chat e fluxo.',
      legalHeading: 'Legal e Conteúdo',
      docsHeading: 'Documentação',
      subscriptionsHeading: 'Assinaturas e Planos',
      comparePlans: 'Comparar Planos e Cotas',
      subscriptionLabels: {
        subscriptions: 'Documentação de Assinaturas',
        'plan-free': 'Plano Grátis',
        'plan-plus': 'Plano Plus',
        'plan-plus-max': 'Plano Plus+',
        'plan-pro': 'Plano Pro',
        'plan-pro-max': 'Plano Pro+',
      },
    },
  },
};
