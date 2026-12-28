export interface HomeFaqEntry {
  id: string;
  question: string;
  answer: string;
}

export const HOME_FAQ_ENTRIES: HomeFaqEntry[] = [
  {
    id: 'n8n-make-zapier',
    question: 'Does BotVex API work with n8n, Make, and Zapier?',
    answer:
      'Yes. Drop your live GET /api/v1/services/{slug} endpoint URL directly into an n8n HTTP Request node, Make HTTP module, or Zapier Webhook with your Bearer key or query token. You immediately receive clean JSON arrays with compressed WebP image URLs ready for automated chat flows—no custom SDK required.',
  },
  {
    id: 'messaging-channels',
    question:
      'Can bots send real product cards inside WhatsApp, Instagram, Telegram, Messenger, and Discord?',
    answer:
      'Yes. Every indexed catalog record outputs standardized titles, categories, descriptions, and global CDN WebP image links built for messaging bots across WhatsApp Business, Instagram DMs, Telegram, Facebook Messenger, and Discord embeds.',
  },
  {
    id: 'pricing-free-plan',
    question: 'Is there a free plan and how much does BotVex API cost?',
    answer:
      'Yes. BotVex API includes a Free Plan ($0/month, no credit card required) with 20 catalog WebP images, 3 active services, 1,000 monthly API requests, 5 daily BotVex AI queries, plus starter Cloud API quotas (5 MB R2, 20 WebP compressions, 5 min audio transcription, 100K text tokens, and 20 vision analyses/mo). Paid plans scale transparently from Plus ($9/mo) up to Pro+ ($49/mo) with 150,000 monthly catalog requests, 1 GB Cloud API R2 storage, 50h audio, 50M text tokens, and 7,500 vision images/mo.',
  },
  {
    id: 'cloud-api-five-capabilities',
    question: 'What does BotVex Cloud API do beyond store catalog extraction?',
    answer:
      'BotVex Cloud API puts five real-time endpoints behind a single sl_cloud_ key: on-the-fly WebP compression (mode: "binary"), permanent Cloudflare R2 CDN hosting (mode: "r2"), WhatsApp/Telegram voice note transcription (POST /api/v1/audio/transcribe), conversational text chat (POST /api/v1/text/chat), and AI vision analysis (POST /api/v1/vision/analyze) supporting binary, base64, public imageUrl, or >4 MB upload tickets.',
  },
  {
    id: 'cloud-api-voice-vision-instructions',
    question: 'How do Cloud API Voice, Vision, Text, and saved bot instructions work?',
    answer:
      'Forward OGG/MP3/WAV/M4A voice clips to receive exact transcribed text, or pass receipts, screenshots, and product photos to Vision for a compact summary plus key visible details. In Account → Cloud API → Instructions you can save separate Text Instructions and Vision Instructions (up to 1,000 chars each) that are injected automatically into every request—no need to repeat long system prompts inside n8n, Make, or ManyChat.',
  },
  {
    id: 'url-extraction',
    question: 'How does pasting a store URL build an API automatically?',
    answer:
      'Paste any public storefront, Shopify, WooCommerce, or custom catalog URL into BotVex API. Our automated crawler inspects product pages, discards broken or blank thumbnails, normalizes visuals to square WebP frames, and publishes structured JSON behind a single REST endpoint.',
  },
  {
    id: 'supported-platforms-uploads',
    question: 'Which store platforms and image formats can I import into BotVex API?',
    answer:
      'You can extract products directly from Shopify, WooCommerce, Tiendanube, custom e-commerce websites, or public storefront URLs, or upload local JPG, PNG, and WebP batches from your phone or computer. All assets are automatically converted to clean 1024 px WebP files.',
  },
  {
    id: 'multi-agent-ai',
    question: 'What do the three AI vision agents actually handle?',
    answer:
      'The first agent analyzes pixel texture, product shape, and visual context; the second validates category hierarchies, strips noisy storefront clutter, and standardizes multilingual fields; the third locks the strict JSON schema and syncs updates straight to your live API endpoints.',
  },
  {
    id: 'openapi-chatgpt-actions',
    question:
      'Does BotVex API provide an OpenAPI 3.1.0 schema for ChatGPT Actions and AI agents?',
    answer:
      'Yes. You can export official OpenAPI 3.1.0 JSON schemas and downloadable No-Code ZIP bundles for your catalog endpoints as well as scoped Cloud API mini-schemas (Compression, R2 Upload, Audio, Text, Vision, or All Services) to keep LLM context lean in Custom GPT Actions, Dify, Botpress, Voiceflow, n8n, and Make.',
  },
  {
    id: 'studio-editing',
    question: 'Can I upgrade low-light or messy product photos right on the platform?',
    answer:
      'Yes. Express AI Image Studio processes single-product studio lighting, clean stone or minimal backdrops, and sharp shadow balance in a priority lane, re-compresses the result to lightweight WebP, and keeps every existing bot endpoint URL intact.',
  },
  {
    id: 'webp-speed',
    question: 'How fast do product photos load for customers chatting with my bot?',
    answer:
      'Every visual uploaded or extracted is converted to 1024 px WebP assets typically weighing 30–50 KB and served over edge CDN storage, so product carousels open near-instantly even on congested mobile data connections.',
  },
  {
    id: 'rate-limits-security',
    question: 'How do I protect my endpoint from bot spam or unexpected traffic spikes?',
    answer:
      'Each service includes configurable traffic rules by minute, hour, day, and total request volume, IP/token filtering, instant service suspension toggles, and database-backed key verification so runaway bots cannot drain your quota.',
  },
  {
    id: 'api-auth-webhooks',
    question: 'How is the API authenticated and can I sync updates to my own backend server?',
    answer:
      'Every catalog endpoint authenticates requests via your private x-api-key header, Authorization Bearer token, or HMAC-SHA256 Quick Security signature. With Agency Mode and Connect Server, BotVex API also pushes HMAC-signed webhooks directly to your own external backend whenever your catalog changes.',
  },
  {
    id: 'multilingual-responses',
    question: 'What happens with multiple customer languages inside AI search responses?',
    answer:
      'Your catalog endpoints and AI search engine support automatic IP/locale language detection alongside manual language switching, returning structured descriptions and answers naturally in English, Spanish, Portuguese, and international storefronts.',
  },
  {
    id: 'quota-exceeded',
    question: 'What happens if a service reaches its monthly request limit?',
    answer:
      'Requests above your plan ceiling return a clean HTTP 429 JSON response without unexpected overage charges. Your saved catalog data and endpoint URLs stay intact and resume serving immediately on window reset or plan upgrade.',
  },
  {
    id: 'agency-mode',
    question: 'Is there an Agency Mode for managing separate client stores?',
    answer:
      'Yes. Agency Mode gives developers and automation agencies isolated per-client endpoints, custom JSON field schemas, dedicated traffic monitoring, and published SLA & liability documentation for production client deployments.',
  },
];
