import type { SupportedLocale } from './i18n';
import type { LegalDocId } from '../components/LegalDocumentPage';
import { HOME_FAQ_ENTRIES, type HomeFaqEntry } from '../../lib/homeFaq';

export interface MobilePresentationCopy {
  getStarted: string;
  openWorkspace: string;
  heroTitle: string;
  heroDesc: string;
  cardVoiceLabel: string;
  cardImageLabel: string;
  cardTextLabel: string;
  cardTextQuestion: string;
  cardTextReply: string;
  howBotReplies: string;
  chatVoiceReplyBefore: string;
  chatVoiceReplyHighlight: string;
  chatVoiceReplyAfter: string;
  chatImageQuestion: string;
  chatImageReplyHighlight: string;
  chatImageReplyAfter: string;
  chatTextQuestion: string;
  chatTextReplyBefore: string;
  chatTextReplyHighlight: string;
  chatTextReplyAfter: string;
  pipelineTitle: string;
  pipelineDesc: string;
  pipelineSteps: Array<{ num: string; label: string; sub: string }>;
  pipelineAiSample: string;
  pipelineCompressStat: string;
  faqTitle: string;
  faqDesc: string;
  faqItems: HomeFaqEntry[];
  footerLegalHeading: string;
  footerContentHeading: string;
  footerBuiltBy: string;
  footerAllRights: string;
  footerLegalLabels: Record<LegalDocId, string>;
  footerDocLabels: Record<LegalDocId, string>;
}

const EN_LEGAL_LABELS: Partial<Record<LegalDocId, string>> = {
  contact: 'Contact Us & Support',
  privacy: 'Privacy & Usage Policy',
  terms: 'Terms & Conditions',
  content: 'Content Policy',
  cookies: 'Cookie Policy',
  refund: 'Refund Policy',
  liability: 'Intellectual Property & Liability',
  'agency-liability': 'Agency Mode Liability',
  company: 'Search Link Core (Company)',
};

const EN_DOC_LABELS: Partial<Record<LegalDocId, string>> = {
  'cloud-api-doc': 'Cloud API Documentation',
  'implementation-guide': 'Implementation Manual (No-Code & API)',
  'catalog-extraction': 'Catalog Extraction & URLs',
  'image-edit': 'AI Image Editing Docs',
  traffic: 'Traffic & Security Controls',
  agency: 'Agency & Developer Mode',
  'agency-guide': 'Agency Mode Practical Guide',
  'customer-payments': 'Customer & Payments Documentation',
};

const ES_FAQ_ENTRIES: HomeFaqEntry[] = [
  {
    id: 'n8n-make-zapier',
    question: '¿BotVex API funciona con n8n, Make y Zapier?',
    answer:
      'Sí. Pega tu endpoint GET /api/v1/services/{slug} directamente en un nodo HTTP Request de n8n, módulo HTTP de Make o webhook de Zapier con tu clave Bearer o token. Recibirás JSON limpio con URLs de imágenes WebP listas para tus flujos.',
  },
  {
    id: 'messaging-channels',
    question:
      '¿Los bots pueden enviar productos reales en WhatsApp, Instagram, Telegram, Messenger y Discord?',
    answer:
      'Sí. Cada producto indexado entrega título, categoría, descripción y enlace WebP global optimizado para bots de WhatsApp Business, Instagram DMs, Telegram, Messenger y Discord.',
  },
  {
    id: 'pricing-free-plan',
    question: '¿Hay plan gratis y cuánto cuesta BotVex API?',
    answer:
      'Sí. Incluye Plan Gratis ($0/mes, sin tarjeta) con 20 imágenes WebP, 3 servicios activos, 1.000 peticiones/mes, 5 consultas diarias de IA y cuotas iniciales de Cloud API (5 MB R2, 20 compresiones WebP, 5 min de audio, 100K tokens y 20 análisis de visión/mes). Los planes pagos van desde Plus ($9/mes) hasta Pro+ ($49/mes).',
  },
  {
    id: 'cloud-api-five-capabilities',
    question: '¿Qué hace BotVex Cloud API además de extraer catálogos?',
    answer:
      'Reúne cinco endpoints en tiempo real bajo una sola clave: compresión WebP al instante, almacenamiento en Cloudflare R2, transcripción de notas de voz de WhatsApp/Telegram, chat de texto inteligente y análisis de imágenes con IA (binario, base64 o URL pública).',
  },
  {
    id: 'cloud-api-voice-vision-instructions',
    question: '¿Cómo funcionan Voz, Visión, Texto y las instrucciones guardadas?',
    answer:
      'Envía audios OGG/MP3/WAV/M4A para obtener el texto transcrito exacto, o envía fotos y comprobantes a Visión para extraer detalles clave. Además puedes guardar instrucciones fijas de Texto y Visión (hasta 1.000 caracteres) que se aplican solas en cada petición.',
  },
  {
    id: 'url-extraction',
    question: '¿Cómo crea una API automáticamente al pegar la URL de una tienda?',
    answer:
      'Pega cualquier enlace público de Shopify, WooCommerce o tienda propia. El sistema recorre los productos, descarta miniaturas rotas, normaliza las fotos a WebP cuadrado y publica todo en un endpoint REST JSON listo para usar.',
  },
  {
    id: 'supported-platforms-uploads',
    question: '¿Qué tiendas y formatos de imagen puedo importar?',
    answer:
      'Puedes importar desde Shopify, WooCommerce, Tiendanube, tiendas personalizadas o subir archivos JPG, PNG y WebP desde tu teléfono o PC. Todo se convierte automáticamente a WebP ligero de 1024 px.',
  },
  {
    id: 'multi-agent-ai',
    question: '¿Qué hacen los tres agentes de visión con IA?',
    answer:
      'El primero analiza el producto y el contexto visual; el segundo valida categorías, limpia ruido y estandariza campos en varios idiomas; el tercero asegura un esquema JSON estricto y actualiza tus endpoints en vivo.',
  },
  {
    id: 'openapi-chatgpt-actions',
    question: '¿Ofrece esquema OpenAPI 3.1.0 para ChatGPT Actions y agentes IA?',
    answer:
      'Sí. Puedes exportar esquemas OpenAPI 3.1.0 y paquetes ZIP No-Code tanto para tus catálogos como para cada función de Cloud API en Custom GPTs, Dify, Botpress, Voiceflow, n8n y Make.',
  },
  {
    id: 'studio-editing',
    question: '¿Puedo mejorar fotos oscuras o desordenadas dentro de la plataforma?',
    answer:
      'Sí. Express AI Image Studio mejora iluminación, fondo limpio y sombras, vuelve a comprimir en WebP ligero y mantiene intactas todas las URLs que ya usan tus bots.',
  },
  {
    id: 'webp-speed',
    question: '¿Qué tan rápido cargan las fotos para los clientes en el chat?',
    answer:
      'Cada imagen se convierte a WebP de 1024 px (normalmente 30–50 KB) servida desde CDN global, por lo que abre casi al instante incluso con datos móviles lentos.',
  },
  {
    id: 'rate-limits-security',
    question: '¿Cómo protejo mi endpoint de spam o picos de tráfico?',
    answer:
      'Cada servicio permite límites por minuto, hora, día y volumen total, filtros por IP o token, pausa instantánea y validación de claves respaldada en base de datos.',
  },
  {
    id: 'api-auth-webhooks',
    question: '¿Cómo se autentica la API y cómo sincronizo con mi propio servidor?',
    answer:
      'Cada endpoint valida mediante x-api-key, Bearer token o firma HMAC-SHA256. Con Modo Agencia y Connect Server también envía webhooks firmados a tu backend cada vez que cambia tu catálogo.',
  },
  {
    id: 'multilingual-responses',
    question: '¿Cómo maneja varios idiomas en las respuestas?',
    answer:
      'Detecta automáticamente el idioma por IP/país y permite cambio manual, respondiendo de forma natural en español, inglés y portugués.',
  },
  {
    id: 'quota-exceeded',
    question: '¿Qué pasa si alcanzo el límite mensual de peticiones?',
    answer:
      'Las peticiones extra devuelven un HTTP 429 limpio sin cargos sorpresa. Tus datos y URLs permanecen intactos y se reactivan al reiniciar el mes o mejorar de plan.',
  },
  {
    id: 'agency-mode',
    question: '¿Existe Modo Agencia para manejar tiendas de varios clientes?',
    answer:
      'Sí. Permite endpoints aislados por cliente, esquemas JSON personalizados, control de tráfico dedicado y documentación lista para producción.',
  },
];

const PT_FAQ_ENTRIES: HomeFaqEntry[] = [
  {
    id: 'n8n-make-zapier',
    question: 'A BotVex API funciona com n8n, Make e Zapier?',
    answer:
      'Sim. Cole seu endpoint GET /api/v1/services/{slug} diretamente em um nó HTTP Request do n8n, módulo HTTP do Make ou webhook do Zapier com sua chave Bearer ou token. Você recebe JSON limpo com URLs WebP prontas para automações.',
  },
  {
    id: 'messaging-channels',
    question:
      'Os bots conseguem enviar produtos reais no WhatsApp, Instagram, Telegram, Messenger e Discord?',
    answer:
      'Sim. Cada produto indexado retorna título, categoria, descrição e link WebP global otimizado para WhatsApp Business, Instagram DMs, Telegram, Messenger e Discord.',
  },
  {
    id: 'pricing-free-plan',
    question: 'Existe plano grátis e quanto custa a BotVex API?',
    answer:
      'Sim. Há Plano Grátis (US$ 0/mês, sem cartão) com 20 imagens WebP, 3 serviços ativos, 1.000 requisições/mês, 5 consultas diárias de IA e cotas iniciais de Cloud API (5 MB R2, 20 compressões WebP, 5 min de áudio, 100K tokens e 20 análises de visão/mês). Planos pagos vão de Plus (US$ 9/mês) a Pro+ (US$ 49/mês).',
  },
  {
    id: 'cloud-api-five-capabilities',
    question: 'O que a BotVex Cloud API faz além de extrair catálogos?',
    answer:
      'Reúne cinco endpoints em tempo real com uma única chave: compressão WebP instantânea, hospedagem no Cloudflare R2, transcrição de áudios do WhatsApp/Telegram, chat de texto inteligente e análise de imagens com IA (binário, base64 ou URL pública).',
  },
  {
    id: 'cloud-api-voice-vision-instructions',
    question: 'Como funcionam Voz, Visão, Texto e instruções salvas?',
    answer:
      'Envie áudios OGG/MP3/WAV/M4A para receber a transcrição exata, ou envie fotos e comprovantes para a Visão extrair os detalhes principais. Você também pode salvar instruções fixas de Texto e Visão aplicadas automaticamente em cada requisição.',
  },
  {
    id: 'url-extraction',
    question: 'Como colar a URL de uma loja cria uma API automaticamente?',
    answer:
      'Cole qualquer link público da Shopify, WooCommerce ou loja própria. O sistema analisa os produtos, descarta miniaturas quebradas, converte para WebP quadrado e publica em um endpoint REST JSON pronto.',
  },
  {
    id: 'supported-platforms-uploads',
    question: 'Quais plataformas de loja e formatos de imagem posso importar?',
    answer:
      'Importe direto da Shopify, WooCommerce, Nuvemshop, lojas próprias ou envie arquivos JPG, PNG e WebP do celular ou PC. Tudo é convertido para WebP leve de 1024 px.',
  },
  {
    id: 'multi-agent-ai',
    question: 'O que os três agentes de visão com IA fazem?',
    answer:
      'O primeiro analisa forma e contexto visual do produto; o segundo valida categorias, remove ruídos e padroniza campos em vários idiomas; o terceiro garante JSON estrito e sincroniza seus endpoints ao vivo.',
  },
  {
    id: 'openapi-chatgpt-actions',
    question: 'Oferece esquema OpenAPI 3.1.0 para ChatGPT Actions e agentes IA?',
    answer:
      'Sim. Exporte esquemas OpenAPI 3.1.0 e pacotes ZIP No-Code para catálogos e cada recurso da Cloud API em Custom GPTs, Dify, Botpress, Voiceflow, n8n e Make.',
  },
  {
    id: 'studio-editing',
    question: 'Posso melhorar fotos escuras ou bagunçadas direto na plataforma?',
    answer:
      'Sim. O Express AI Image Studio melhora iluminação, fundo e sombras, recomprime em WebP leve e mantém todas as URLs dos seus bots intactas.',
  },
  {
    id: 'webp-speed',
    question: 'Quão rápido as fotos carregam para os clientes no chat?',
    answer:
      'Cada imagem é convertida para WebP 1024 px (cerca de 30–50 KB) entregue via CDN global, abrindo quase instantaneamente mesmo em redes móveis lentas.',
  },
  {
    id: 'rate-limits-security',
    question: 'Como protejo meu endpoint contra spam ou picos de tráfego?',
    answer:
      'Configure limites por minuto, hora, dia e volume total, filtros por IP ou token, pausa instantânea e verificação de chave no banco de dados.',
  },
  {
    id: 'api-auth-webhooks',
    question: 'Como funciona a autenticação e a sincronização com meu servidor?',
    answer:
      'Cada endpoint valida via x-api-key, Bearer token ou assinatura HMAC-SHA256. Com Modo Agência e Connect Server, webhooks assinados notificam seu backend a cada atualização.',
  },
  {
    id: 'multilingual-responses',
    question: 'Como funcionam vários idiomas nas respostas?',
    answer:
      'Detecta automaticamente o idioma por IP/país e aceita troca manual, respondendo naturalmente em português, espanhol e inglês.',
  },
  {
    id: 'quota-exceeded',
    question: 'O que acontece se atingir o limite mensal de requisições?',
    answer:
      'Requisições extras retornam HTTP 429 limpo sem cobranças surpresa. Seus dados e URLs continuam intactos e voltam no próximo ciclo ou upgrade.',
  },
  {
    id: 'agency-mode',
    question: 'Existe Modo Agência para gerenciar lojas de vários clientes?',
    answer:
      'Sim. Oferece endpoints isolados por cliente, esquemas JSON customizados, monitoramento de tráfego dedicado e documentação pronta para produção.',
  },
];

export const MOBILE_PRESENTATION_COPY: Record<SupportedLocale, MobilePresentationCopy> = {
  en: {
    getStarted: 'Get Started',
    openWorkspace: 'Open',
    heroTitle: 'One API for catalog, voice, vision & text.',
    heroDesc:
      'Turn any store into a fast WebP catalog API, and use Cloud API for image compression, voice transcription, AI vision, and smart text replies from one key.',
    cardVoiceLabel: 'Reads voice',
    cardImageLabel: 'Reads images',
    cardTextLabel: 'Reads text',
    cardTextQuestion: 'Size 42?',
    cardTextReply: 'In stock · $89',
    howBotReplies: 'How your bot replies',
    chatVoiceReplyBefore: 'Got your voice note — sending',
    chatVoiceReplyHighlight: 'white sneakers, size 42',
    chatVoiceReplyAfter: '($89).',
    chatImageQuestion: 'Is this available?',
    chatImageReplyHighlight: 'Court Sneaker · White',
    chatImageReplyAfter: '— in stock ($89). Want size 42?',
    chatTextQuestion: 'Do you have size 42 in stock?',
    chatTextReplyBefore: 'Yes!',
    chatTextReplyHighlight: '3 pairs left',
    chatTextReplyAfter: 'at $89 with free shipping. Reserve one?',
    pipelineTitle: 'From raw photos to one API URL.',
    pipelineDesc:
      'Every image climbs step by step through WebP compression, AI mapping, and cloud links until your bot gets one fast endpoint.',
    pipelineSteps: [
      { num: '01', label: 'Images', sub: '1.8 MB raw' },
      { num: '02', label: 'Compress', sub: '42 KB WebP' },
      { num: '03', label: 'AI map', sub: 'title · price · size' },
      { num: '04', label: 'Cloud URLs', sub: 'cdn.botvex.io' },
      { num: '05', label: 'API + URL', sub: '200 OK · JSON' },
    ],
    pipelineAiSample: 'White Sneaker',
    pipelineCompressStat: '1.8 MB → 42 KB · WebP',
    faqTitle: 'Questions & answers',
    faqDesc: 'Everything you need to know before connecting your bot.',
    faqItems: HOME_FAQ_ENTRIES,
    footerLegalHeading: 'Legal',
    footerContentHeading: 'Content',
    footerBuiltBy: 'Built by',
    footerAllRights: 'All rights reserved.',
    footerLegalLabels: EN_LEGAL_LABELS as Record<LegalDocId, string>,
    footerDocLabels: EN_DOC_LABELS as Record<LegalDocId, string>,
  },
  es: {
    getStarted: 'Empezar',
    openWorkspace: 'Abrir',
    heroTitle: 'Una API para catálogo, voz, visión y texto.',
    heroDesc:
      'Convierte cualquier tienda en un catálogo API WebP rápido y usa Cloud API para compresión de imágenes, notas de voz, visión IA y respuestas de texto con una sola clave.',
    cardVoiceLabel: 'Lee voz',
    cardImageLabel: 'Lee imágenes',
    cardTextLabel: 'Lee texto',
    cardTextQuestion: '¿Talla 42?',
    cardTextReply: 'En stock · $89',
    howBotReplies: 'Así responde tu bot',
    chatVoiceReplyBefore: 'Escuché tu nota de voz — envío',
    chatVoiceReplyHighlight: 'tenis blancos, talla 42',
    chatVoiceReplyAfter: '($89).',
    chatImageQuestion: '¿Está disponible?',
    chatImageReplyHighlight: 'Court Sneaker · Blanco',
    chatImageReplyAfter: '— en stock ($89). ¿Quieres talla 42?',
    chatTextQuestion: '¿Tienes talla 42 disponible?',
    chatTextReplyBefore: '¡Sí!',
    chatTextReplyHighlight: 'Quedan 3 pares',
    chatTextReplyAfter: 'a $89 con envío gratis. ¿Reservo uno?',
    pipelineTitle: 'De fotos crudas a una sola URL API.',
    pipelineDesc:
      'Cada imagen sube paso a paso por compresión WebP, mapeo con IA y enlaces en la nube hasta entregar un endpoint rápido a tu bot.',
    pipelineSteps: [
      { num: '01', label: 'Imágenes', sub: '1.8 MB original' },
      { num: '02', label: 'Compresión', sub: '42 KB WebP' },
      { num: '03', label: 'Mapeo IA', sub: 'título · precio · talla' },
      { num: '04', label: 'URLs nube', sub: 'cdn.botvex.io' },
      { num: '05', label: 'API + URL', sub: '200 OK · JSON' },
    ],
    pipelineAiSample: 'Tenis Blanco',
    pipelineCompressStat: '1.8 MB → 42 KB · WebP',
    faqTitle: 'Preguntas frecuentes',
    faqDesc: 'Todo lo que necesitas saber antes de conectar tu bot.',
    faqItems: ES_FAQ_ENTRIES,
    footerLegalHeading: 'Legal',
    footerContentHeading: 'Contenido',
    footerBuiltBy: 'Hecho por',
    footerAllRights: 'Todos los derechos reservados.',
    footerLegalLabels: {
      contact: 'Contacto y Soporte',
      privacy: 'Privacidad y Uso',
      terms: 'Términos y Condiciones',
      content: 'Política de Contenido',
      cookies: 'Política de Cookies',
      refund: 'Política de Reembolsos',
      liability: 'Propiedad Intelectual',
      'agency-liability': 'Responsabilidad Agencia',
      company: 'Search Link Core (Empresa)',
    } as Record<LegalDocId, string>,
    footerDocLabels: {
      'cloud-api-doc': 'Documentación Cloud API',
      'implementation-guide': 'Manual de Implementación',
      'catalog-extraction': 'Extracción de Catálogo y URLs',
      'image-edit': 'Edición de Imágenes IA',
      traffic: 'Control de Tráfico y Seguridad',
      agency: 'Modo Agencia y Desarrollador',
      'agency-guide': 'Guía Práctica de Agencia',
      'customer-payments': 'Clientes y Pagos',
    } as Record<LegalDocId, string>,
  },
  pt: {
    getStarted: 'Começar',
    openWorkspace: 'Abrir',
    heroTitle: 'Uma API para catálogo, voz, visão e texto.',
    heroDesc:
      'Transforme qualquer loja em uma API de catálogo WebP rápida e use a Cloud API para compressão de imagens, voz, visão IA e texto com uma única chave.',
    cardVoiceLabel: 'Lê voz',
    cardImageLabel: 'Lê imagens',
    cardTextLabel: 'Lê texto',
    cardTextQuestion: 'Tam. 42?',
    cardTextReply: 'Em estoque · $89',
    howBotReplies: 'Como seu bot responde',
    chatVoiceReplyBefore: 'Ouvi seu áudio — enviando',
    chatVoiceReplyHighlight: 'tênis branco, tam. 42',
    chatVoiceReplyAfter: '($89).',
    chatImageQuestion: 'Tem disponível?',
    chatImageReplyHighlight: 'Court Sneaker · Branco',
    chatImageReplyAfter: '— em estoque ($89). Quer tam. 42?',
    chatTextQuestion: 'Tem tamanho 42 em estoque?',
    chatTextReplyBefore: 'Sim!',
    chatTextReplyHighlight: 'Restam 3 pares',
    chatTextReplyAfter: 'por $89 com frete grátis. Reservo um?',
    pipelineTitle: 'De fotos brutas a uma única URL de API.',
    pipelineDesc:
      'Cada imagem sobe etapa por etapa por compressão WebP, mapeamento IA e links na nuvem até entregar um endpoint rápido ao seu bot.',
    pipelineSteps: [
      { num: '01', label: 'Imagens', sub: '1.8 MB bruto' },
      { num: '02', label: 'Compressão', sub: '42 KB WebP' },
      { num: '03', label: 'Mapa IA', sub: 'título · preço · tam.' },
      { num: '04', label: 'URLs nuvem', sub: 'cdn.botvex.io' },
      { num: '05', label: 'API + URL', sub: '200 OK · JSON' },
    ],
    pipelineAiSample: 'Tênis Branco',
    pipelineCompressStat: '1.8 MB → 42 KB · WebP',
    faqTitle: 'Perguntas frequentes',
    faqDesc: 'Tudo o que você precisa saber antes de conectar seu bot.',
    faqItems: PT_FAQ_ENTRIES,
    footerLegalHeading: 'Legal',
    footerContentHeading: 'Conteúdo',
    footerBuiltBy: 'Criado por',
    footerAllRights: 'Todos os direitos reservados.',
    footerLegalLabels: {
      contact: 'Contato e Suporte',
      privacy: 'Privacidade e Uso',
      terms: 'Termos e Condições',
      content: 'Política de Conteúdo',
      cookies: 'Política de Cookies',
      refund: 'Política de Reembolso',
      liability: 'Propriedade Intelectual',
      'agency-liability': 'Responsabilidade Agência',
      company: 'Search Link Core (Empresa)',
    } as Record<LegalDocId, string>,
    footerDocLabels: {
      'cloud-api-doc': 'Documentação Cloud API',
      'implementation-guide': 'Manual de Implementação',
      'catalog-extraction': 'Extração de Catálogo e URLs',
      'image-edit': 'Edição de Imagens IA',
      traffic: 'Controle de Tráfego e Segurança',
      agency: 'Modo Agência e Dev',
      'agency-guide': 'Guia Prático de Agência',
      'customer-payments': 'Clientes e Pagamentos',
    } as Record<LegalDocId, string>,
  },
};
