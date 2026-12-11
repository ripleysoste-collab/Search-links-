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
      'Yes. BotVex API includes a Free Plan ($0/month, no credit card required) with up to 20 WebP images, 3 active services, 1,000 monthly API requests, and 5 daily BotVex AI queries. Paid plans scale transparently from Plus ($9/mo), Plus+ ($15/mo), and Pro ($29/mo) up to Pro+ ($49/mo) with 150,000 monthly requests and 600 catalog images.',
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
      'Yes. Every account can export an official OpenAPI 3.1.0 JSON schema and downloadable implementation ZIP bundle ready to import into Custom GPT Actions, Botpress, Voiceflow, n8n AI Agents, and custom LLM tool-calling pipelines using x-api-key or Bearer authentication.',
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
