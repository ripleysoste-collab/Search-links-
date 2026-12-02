import type { SupportedLocale } from '../lib/i18n';
import type { PrivacyPolicyDocument } from './privacyPolicyContent';

export type PlanDocId =
  | 'plan-free'
  | 'plan-plus'
  | 'plan-plus-max'
  | 'plan-pro'
  | 'plan-pro-max';

interface PlanSpec {
  id: PlanDocId;
  title: Record<SupportedLocale, string>;
  tierName: Record<SupportedLocale, string>;
  price: string;
  images: number;
  services: number;
  monthlyCoreReq: string;
  perMin: number;
  perHour: number;
  perDay: number;
  burstPerSec: number;
  burst3Sec: number;
  editsMonth: number;
  editsDay: number | null;
  ownServer: boolean;
  agencyAndHmac: boolean;
  bankRate: Record<SupportedLocale, string>;
  aiGenDaily: number;
  searchIaDaily: number;
  idealProfile: Record<SupportedLocale, string>;
  whenStayVsMove: Record<SupportedLocale, string[]>;
  comparisonBullets: Record<SupportedLocale, string[]>;
  dailyOperationBullets: Record<SupportedLocale, string[]>;
}

const PLAN_SPECS: Record<PlanDocId, PlanSpec> = {
  'plan-free': {
    id: 'plan-free',
    title: {
      es: 'Documentación de plan gratuito',
      en: 'Free plan documentation',
      pt: 'Documentação do plano gratuito',
    },
    tierName: { es: 'Gratuito', en: 'Free', pt: 'Gratuito' },
    price: '$0 USD/mes',
    images: 20,
    services: 3,
    monthlyCoreReq: '1,000',
    perMin: 20,
    perHour: 150,
    perDay: 400,
    burstPerSec: 8,
    burst3Sec: 12,
    editsMonth: 2,
    editsDay: null,
    ownServer: false,
    agencyAndHmac: false,
    bankRate: {
      es: '1 búsqueda cada 3 minutos',
      en: '1 search every 3 minutes',
      pt: '1 busca a cada 3 minutos',
    },
    aiGenDaily: 0,
    searchIaDaily: 5,
    idealProfile: {
      es: 'Estudiantes, pruebas técnicas iniciales, validaciones personales o un primer catálogo pequeño de demostración de hasta 20 productos sin tráfico comercial continuo.',
      en: 'Students, early technical prototypes, personal demos, or a small starter catalog under 20 products without continuous live traffic.',
      pt: 'Estudantes, testes técnicos iniciais, demos pessoais ou primeiro catálogo de até 20 produtos sem tráfego comercial contínuo.',
    },
    dailyOperationBullets: {
      es: [
        'Almacenamiento exacto de 20 imágenes acumuladas en tu cuenta repartibles en hasta 3 servicios activos; si eliminas archivos en modo gratuito, el registro histórico antifraude protege el límite real de prueba.',
        'Search Link Core responde hasta 1,000 peticiones válidas al mes (promedio de ~33 consultas/día), con techo máximo de 20 peticiones/minuto, 150/hora y 400/día.',
        'Freno anti-ráfagas calibrado en 8 peticiones por segundo y 12 en 3 segundos para evitar que un bot o bucle agote tu bolsa gratuita en minutos.',
        '2 ediciones de imagen de prueba al mes para comprobar el reemplazo atómico en un producto sin borrar tu servicio.',
        'Banco público limitado a 1 consulta cada 3 minutos y Search IA limitado a 5 preguntas diarias; la generación de imágenes con IA y Conecta tu servidor no están incluidos en este nivel.',
      ],
      en: [
        'Hard cap of 20 total images across up to 3 active services; free-tier anti-abuse ledger keeps historical usage accounting accurate.',
        'Search Link Core serves up to 1,000 monthly requests (~33/day average), capped at 20/min, 150/hr, and 400/day.',
        'Anti-burst protects up to 8 req/s (12 per 3s) so runaway loops cannot drain your free quota.',
        '2 trial image edits per month to test live atomic product swaps.',
        'Public bank capped at 1 search every 3 minutes and Search IA at 5 queries/day; AI image generation and Connect your server require Plus or higher.',
      ],
      pt: [
        'Limite de 20 imagens acumuladas distribuídas em até 3 serviços ativos, com registro antifraude para uso gratuito.',
        'Search Link Core atende até 1.000 requisições/mês (~33/dia), com teto de 20/min, 150/h e 400/dia.',
        'Anti-rajadas em 8 req/s (12 em 3s) e 2 edições de imagem de teste/mês.',
        'Banco público a cada 3 minutos e Search IA até 5 consultas/dia; geração de imagens com IA e Conecte seu servidor não estão incluídos.',
      ],
    },
    comparisonBullets: {
      es: [
        'Diferencia directa frente a Plan Plus ($9): Gratuito no incluye generación de imágenes con IA (0 vs 3/día), no permite Conecta tu servidor ni Modo Agencia ni Seguridad rápida HMAC ni exportación PDF de tráfico.',
        'En volumen puro, Plus multiplica por 4 las imágenes (80 vs 20), por 8 las peticiones Core (8,000 vs 1,000), por 6 las ediciones (12 vs 2) y por 4 el uso diario de Search IA (20 vs 5).',
        'El banco público pasa de esperar 3 minutos por consulta en Gratuito a ejecutar 8 búsquedas por minuto desde Plus.',
      ],
      en: [
        'Direct gap vs Plus ($9): Free excludes AI image generation (0 vs 3/day), Connect your server, Agency Mode, HMAC fast security, and PDF traffic reports.',
        'Plus gives 4x images (80 vs 20), 8x Core traffic (8,000 vs 1,000), 6x edits (12 vs 2), and 4x Search IA queries (20 vs 5).',
        'Public bank jumps from 1 search every 3 minutes to 8 searches per minute.',
      ],
      pt: [
        'Diferença direta para o Plus ($9): Gratuito não inclui geração IA (0 vs 3/dia), Conecte seu servidor, Modo Agência, HMAC nem PDF de tráfego.',
        'Plus oferece 4x imagens, 8x requisições Core, 6x edições e 4x Search IA diário.',
      ],
    },
    whenStayVsMove: {
      es: [
        'Quédate en Gratuito si aún estás probando cómo se extrae un catálogo, cómo luce Mi tienda y cómo responde tu endpoint de prueba.',
        'Te conviene subir a Plus ($9) en cuanto quieras publicar una tienda real de más de 20 artículos, usar tu propio servidor, generar fotos con IA o quitar la espera de 3 minutos del banco público.',
        'Si ya sabes que tendrás bots o tráfico diario superior a 250 consultas diarias, pasa directamente a Plus+ ($15).',
      ],
      en: [
        'Stay on Free while evaluating catalog extraction, My store layout, and initial API responses.',
        'Move to Plus ($9) as soon as you publish >20 items, connect your own server, need AI image creation, or operate a real customer channel.',
        'Jump straight to Plus+ ($15) if your storefront or bot already receives steady daily traffic above ~250 calls/day.',
      ],
      pt: [
        'Fique no Gratuito para testar extração, Minha loja e seu primeiro endpoint.',
        'Suba para o Plus ($9) ao precisar de mais de 20 produtos, servidor próprio, imagens com IA ou operação real.',
      ],
    },
  },
  'plan-plus': {
    id: 'plan-plus',
    title: {
      es: 'Documentación de plan Plus',
      en: 'Plus plan documentation',
      pt: 'Documentação do plano Plus',
    },
    tierName: { es: 'Plus', en: 'Plus', pt: 'Plus' },
    price: '$9 USD/mes',
    images: 80,
    services: 5,
    monthlyCoreReq: '8,000',
    perMin: 60,
    perHour: 600,
    perDay: 2000,
    burstPerSec: 15,
    burst3Sec: 25,
    editsMonth: 12,
    editsDay: 2,
    ownServer: true,
    agencyAndHmac: true,
    bankRate: {
      es: '8 búsquedas por minuto',
      en: '8 searches per minute',
      pt: '8 buscas por minuto',
    },
    aiGenDaily: 3,
    searchIaDaily: 20,
    idealProfile: {
      es: 'Emprendedores, tiendas pequeñas en producción, vendedores de WhatsApp/Instagram con catálogo de hasta 80 artículos o desarrolladores que quieren conectar su propio servidor a bajo costo.',
      en: 'Small live stores, social-commerce sellers up to 80 products, or solo developers who want Connect your server + AI generation at an affordable monthly rate.',
      pt: 'Lojas pequenas em produção de até 80 produtos ou desenvolvedores que querem servidor próprio e criação com IA pagando pouco.',
    },
    dailyOperationBullets: {
      es: [
        'Capacidad para 80 imágenes totales distribuidas en hasta 5 servicios/APIs independientes (por ejemplo, 5 categorías de negocio o 5 clientes iniciales).',
        '8,000 peticiones/mes en Search Link Core (~266 consultas/día de promedio), con topes de 60/min, 600/hora y 2,000/día, además de tolerancia anti-ráfagas de 15 req/s (25 en 3s).',
        '12 ediciones de imagen mensuales (hasta 2 por día), ideales para actualizar precios visuales o fotos puntuales todas las semanas.',
        'Acceso completo a Conecta tu servidor con peticiones ilimitadas sobre tu infraestructura propia, Modo Agencia, Seguridad rápida HMAC-SHA256, Suspender (503), Filtrar y reporte PDF de tráfico.',
        'Banco público ágil de 8 búsquedas/min, generación de 3 imágenes con IA al día y 20 consultas diarias en Search IA.',
      ],
      en: [
        'Holds 80 total images across up to 5 active services/APIs.',
        '8,000 monthly Search Link Core requests (~266/day average), up to 60/min · 600/hr · 2,000/day, with 15 req/s burst headroom (25 per 3s).',
        '12 monthly image edits (max 2/day) for weekly product updates.',
        'Full access to unlimited Connect your server, Agency Mode, HMAC fast security, Suspend (503), Filtering, and PDF traffic reports.',
        '8 public bank searches/min, 3 AI-generated images/day, and 20 Search IA queries/day.',
      ],
      pt: [
        'Até 80 imagens distribuídas em 5 serviços/APIs ativos.',
        '8.000 requisições/mês no Search Link Core (60/min · 600/h · 2.000/dia) e anti-rajadas de 15 req/s (25 em 3s).',
        '12 edições de imagem/mês (2/dia), servidor próprio ilimitado, Modo Agência, HMAC e PDF.',
        'Banco público de 8 buscas/min, 3 imagens IA/dia e 20 consultas Search IA/dia.',
      ],
    },
    comparisonBullets: {
      es: [
        'Frente a Gratuito ($0): Plus desbloquea todas las herramientas de pago (Conecta tu servidor, Modo Agencia, HMAC, PDF), habilita 3 imágenes IA/día y multiplica 4x imágenes y 8x peticiones Core.',
        'Frente a Plus+ ($15): Plus+ duplica tu almacenamiento (160 vs 80) y servicios (10 vs 5), más que triplica peticiones Core (25,000 vs 8,000), duplica topes por minuto/hora (120/min vs 60/min), sube ediciones a 30/mes (vs 12), imágenes IA a 8/día (vs 3) y Search IA a 50/día (vs 20).',
      ],
      en: [
        'Vs Free ($0): unlocks all paid architecture (Connect your server, Agency Mode, HMAC, PDF), enables 3 AI images/day, 4x images, and 8x Core volume.',
        'Vs Plus+ ($15): Plus+ doubles images (160 vs 80) and services (10 vs 5), >3x Core traffic (25k vs 8k), doubles rate windows, and boosts edits (30 vs 12), AI images (8 vs 3/day), and Search IA (50 vs 20/day).',
      ],
      pt: [
        'Frente ao Gratuito ($0): libera servidor próprio, Modo Agência, HMAC, PDF, 3 imagens IA/dia, 4x imagens e 8x chamadas Core.',
        'Frente ao Plus+ ($15): o Plus+ dobra imagens (160) e serviços (10), triplica chamadas Core (25 mil) e amplia edições, geração IA e Search IA.',
      ],
    },
    whenStayVsMove: {
      es: [
        'Elige Plus ($9) si tienes entre 21 y 80 productos, atiendes tráfico moderado o ya cuentas con tu propio servidor conectado.',
        'Te conviene subir a Plus+ ($15) si tu catálogo supera las 80 fotos, necesitas editar más de 12 fotos/mes o superas los 250–300 accesos diarios en nuestros servidores.',
        'Si solo buscas probar la interfaz sin costo o tienes menos de 20 imágenes sin IA ni servidor propio, comienza mejor en Gratuito.',
      ],
      en: [
        'Choose Plus ($9) for 21–80 images, moderate storefront traffic, or self-hosted deployments using Connect your server.',
        'Upgrade to Plus+ ($15) once you cross 80 images, need >12 edits/mo, or sustain >300 daily requests on Core.',
        'If you are only testing <20 images with no server or AI creation needed, Free is enough.',
      ],
      pt: [
        'Escolha Plus ($9) para 21–80 imagens ou operação com servidor próprio.',
        'Suba para Plus+ ($15) ao passar de 80 imagens ou precisar de mais edições e IA diária.',
      ],
    },
  },
  'plan-plus-max': {
    id: 'plan-plus-max',
    title: {
      es: 'Documentación de plan Plus+',
      en: 'Plus+ plan documentation',
      pt: 'Documentação do plano Plus+',
    },
    tierName: { es: 'Plus+', en: 'Plus+', pt: 'Plus+' },
    price: '$15 USD/mes',
    images: 160,
    services: 10,
    monthlyCoreReq: '25,000',
    perMin: 120,
    perHour: 1500,
    perDay: 5000,
    burstPerSec: 25,
    burst3Sec: 40,
    editsMonth: 30,
    editsDay: 5,
    ownServer: true,
    agencyAndHmac: true,
    bankRate: {
      es: '15 búsquedas por minuto',
      en: '15 searches per minute',
      pt: '15 buscas por minuto',
    },
    aiGenDaily: 8,
    searchIaDaily: 50,
    idealProfile: {
      es: 'Tiendas activas en crecimiento, chatbots de atención comercial diarios y estudios pequeños que administran hasta 10 marcas o sucursales con rotación constante de catálogo.',
      en: 'Active growing e-commerce stores, daily customer-support chatbots, and small teams managing up to 10 catalogs with regular updates.',
      pt: 'Lojas ativas em crescimento, chatbots comerciais diários e pequenas equipes gerenciando até 10 marcas ou filiais.',
    },
    dailyOperationBullets: {
      es: [
        '160 imágenes totales organizables en hasta 10 servicios/APIs activos con endpoints, tiendas y llaves independientes.',
        '25,000 peticiones/mes en Search Link Core (~830 consultas diarias sostenidas), con ventanas de 120/min, 1,500/hora y 5,000/día.',
        'Protección anti-ráfagas de hasta 25 req/s (40 en 3 segundos), suficiente para evitar cortes cuando varios compradores consultan al mismo tiempo.',
        '30 ediciones de imagen al mes (hasta 5 por día), permitiéndote renovar una fotografía distinta cada día del mes.',
        '8 imágenes generadas con IA/día, 15 búsquedas/min en banco público, 50 consultas diarias en Search IA, más Conecta tu servidor, Modo Agencia y Seguridad rápida HMAC.',
      ],
      en: [
        '160 total images organized across up to 10 active services/APIs.',
        '25,000 monthly Core requests (~830/day average), up to 120/min · 1,500/hr · 5,000/day.',
        'Burst resilience up to 25 req/s (40 per 3s) for concurrent buyer traffic.',
        '30 monthly image edits (up to 5/day), 8 AI-generated images/day, 15 bank searches/min, and 50 Search IA queries/day.',
        'Includes unlimited Connect your server, Agency Mode, HMAC fast security, and full PDF/JSON/ZIP exports.',
      ],
      pt: [
        '160 imagens totais distribuídas em até 10 serviços/APIs ativos.',
        '25.000 requisições/mês no Search Link Core (120/min · 1.500/h · 5.000/dia) e anti-rajadas de 25 req/s.',
        '30 edições/mês (5/dia), 8 imagens IA/dia, banco público 15/min e 50 Search IA/dia + servidor próprio.',
      ],
    },
    comparisonBullets: {
      es: [
        'Frente a Plus ($9): por $6 adicionales obtienes el doble de imágenes (160 vs 80), el doble de servicios (10 vs 5), más del triple de peticiones Core (25,000 vs 8,000), 2.5x ediciones (30 vs 12) y casi el triple en generación IA (8 vs 3/día) y Search IA (50 vs 20/día).',
        'Frente a Pro ($29): Pro da un salto importante hacia volumen alto: 350 imágenes (vs 160), 20 servicios (vs 10), triple de tráfico mensual (75,000 vs 25,000), 40 req/s anti-ráfagas (vs 25), 75 ediciones/mes (vs 30), 15 imágenes IA/día (vs 8) y 120 Search IA/día (vs 50).',
      ],
      en: [
        'Vs Plus ($9): doubles images (160) & services (10), >3x Core traffic (25k), 2.5x edits (30/mo), 8 AI images/day, and 50 Search IA/day.',
        'Vs Pro ($29): Pro steps up to 350 images, 20 services, 3x Core monthly traffic (75k), 40 req/s bursts, 75 edits/mo, 15 AI images/day, and 120 Search IA/day.',
      ],
      pt: [
        'Frente ao Plus ($9): dobra imagens (160) e serviços (10), mais que triplica Core (25 mil), 2,5x edições e mais IA diária.',
        'Frente ao Pro ($29): o Pro escala para 350 imagens, 20 serviços, 75 mil chamadas Core e 15 imagens IA/dia.',
      ],
    },
    whenStayVsMove: {
      es: [
        'Plus+ ($15) es el punto óptimo precio/rendimiento si tienes una tienda en crecimiento con actualizaciones frecuentes y tráfico diario en la nube.',
        'Si manejas menos de 80 imágenes y bajo tráfico o todo pasa por tu servidor propio sin usar mucha IA, Plus ($9) te ahorra presupuesto.',
        'Si superas las 25,000 peticiones/mes, manejas más de 10 servicios o recibes ráfagas fuertes por campañas, sube a Pro ($29).',
      ],
      en: [
        'Plus+ ($15) is the best price-performance sweet spot for growing active shops updating catalogs daily.',
        'Drop to Plus ($9) if you stay under 80 images with light Core traffic or host everything on your own server.',
        'Step up to Pro ($29) once you pass 25,000 req/mo, 10 services, or heavy campaign traffic.',
      ],
      pt: [
        'Plus+ ($15) é o melhor custo-benefício para lojas em crescimento com atualizações frequentes.',
        'Suba para Pro ($29) ao passar de 25 mil chamadas/mês ou 10 serviços.',
      ],
    },
  },
  'plan-pro': {
    id: 'plan-pro',
    title: {
      es: 'Documentación de plan Pro',
      en: 'Pro plan documentation',
      pt: 'Documentação do plano Pro',
    },
    tierName: { es: 'Pro', en: 'Pro', pt: 'Pro' },
    price: '$29 USD/mes',
    images: 350,
    services: 20,
    monthlyCoreReq: '75,000',
    perMin: 200,
    perHour: 3000,
    perDay: 12000,
    burstPerSec: 40,
    burst3Sec: 65,
    editsMonth: 75,
    editsDay: 10,
    ownServer: true,
    agencyAndHmac: true,
    bankRate: {
      es: '20 búsquedas por minuto',
      en: '20 searches per minute',
      pt: '20 buscas por minuto',
    },
    aiGenDaily: 15,
    searchIaDaily: 120,
    idealProfile: {
      es: 'Comercios consolidados, agencias medianas con múltiples clientes, integradores de bots con picos constantes y catálogos extensos entre 160 y 350 productos.',
      en: 'Established stores, mid-sized agencies managing multiple clients, high-traffic bots, and extensive catalogs of 160–350 products.',
      pt: 'Comércios consolidados, agências médias com vários clientes e catálogos amplos entre 160 e 350 produtos.',
    },
    dailyOperationBullets: {
      es: [
        '350 imágenes totales repartibles en hasta 20 servicios/APIs independientes, cada uno con reglas propias de Tráfico, Seguridad rápida y Mi tienda.',
        '75,000 peticiones/mes en Search Link Core (~2,500 consultas/día sostenidas), con ventanas de 200/min, 3,000/hora y 12,000/día.',
        'Anti-ráfagas de alta tolerancia hasta 40 req/s (65 peticiones cada 3 segundos), pensado para campañas publicitarias o bots paralelos sin falsos bloqueos.',
        '75 ediciones de imagen al mes (hasta 10 diarias) para renovar líneas completas de temporada sin rehacer endpoints.',
        '15 imágenes generadas con IA al día, 20 búsquedas/minuto en banco público, 120 consultas diarias en Search IA y toda la suite de Conecta tu servidor y Modo Agencia.',
      ],
      en: [
        '350 total images across up to 20 active services/APIs.',
        '75,000 monthly Core requests (~2,500/day average), up to 200/min · 3,000/hr · 12,000/day.',
        'High-concurrency burst protection up to 40 req/s (65 per 3s) for ad campaigns and busy bots.',
        '75 image edits/mo (up to 10/day), 15 AI-generated images/day, 20 bank searches/min, and 120 Search IA queries/day.',
        'Full Connect your server, Agency Mode, HMAC security, and PDF/JSON/ZIP exports included.',
      ],
      pt: [
        '350 imagens distribuídas em até 20 serviços/APIs ativos.',
        '75.000 requisições/mês no Search Link Core (200/min · 3.000/h · 12.000/dia) e 40 req/s anti-rajadas.',
        '75 edições/mês (10/dia), 15 imagens IA/dia, banco público 20/min e 120 Search IA/dia + servidor próprio.',
      ],
    },
    comparisonBullets: {
      es: [
        'Frente a Plus+ ($15): más que duplica imágenes (350 vs 160), duplica servicios (20 vs 10), triplica el cupo mensual Core (75,000 vs 25,000), amplía ráfagas de 25 a 40 req/s y más que duplica ediciones (75 vs 30), IA visual (15 vs 8/día) y Search IA (120 vs 50/día).',
        'Frente a Pro+ ($49): Pro+ prácticamente duplica de nuevo la infraestructura de Pro: 600 imágenes (vs 350), 50 servicios (vs 20), 150,000 req/mes (vs 75,000), 60 req/s anti-ráfagas (vs 40), 150 ediciones/mes (vs 75), 30 imágenes IA/día (vs 15) y 250 Search IA/día (vs 120).',
      ],
      en: [
        'Vs Plus+ ($15): >2x images (350), 2x services (20), 3x Core monthly calls (75k), 40 req/s bursts, 75 edits/mo, 15 AI images/day, and 120 Search IA/day.',
        'Vs Pro+ ($49): Pro+ doubles capacity again to 600 images, 50 services, 150k Core calls, 60 req/s bursts, 150 edits/mo, 30 AI images/day, and 250 Search IA/day.',
      ],
      pt: [
        'Frente ao Plus+ ($15): mais que dobra imagens (350), dobra serviços (20) e triplica chamadas Core (75 mil).',
        'Frente ao Pro+ ($49): Pro+ dobra novamente para 600 imagens, 50 serviços e 150 mil chamadas Core.',
      ],
    },
    whenStayVsMove: {
      es: [
        'Quédate en Pro ($29) si tu operación ya supera las 25,000 consultas/mes o las 160 imágenes, pero todavía se mantiene cómoda debajo de 350 fotos y 20 servicios.',
        'Si aún estás debajo de 160 fotos y 25,000 peticiones/mes, Plus+ ($15) te dará mejor rentabilidad sin pagar capacidad ociosa.',
        'Si trabajas como agencia grande arriba de 20 clientes/servicios, necesitas ráfagas de hasta 60 req/s o rebasas las 75,000 consultas/mes, pasa a Pro+ ($49).',
      ],
      en: [
        'Choose Pro ($29) when you have outgrown 160 images or 25,000 req/mo while staying comfortably inside 350 images and 20 services.',
        'Choose Plus+ ($15) if you remain under 160 images and 25,000 req/mo.',
        'Upgrade to Pro+ ($49) for >20 client services, 60 req/s burst ceilings, or >75,000 Core req/mo.',
      ],
      pt: [
        'Escolha Pro ($29) quando passar de 160 imagens ou 25 mil chamadas/mês até 350 imagens e 20 serviços.',
        'Suba para Pro+ ($49) para mais de 20 clientes/serviços ou acima de 75 mil chamadas/mês.',
      ],
    },
  },
  'plan-pro-max': {
    id: 'plan-pro-max',
    title: {
      es: 'Documentación de plan Pro+',
      en: 'Pro+ plan documentation',
      pt: 'Documentação do plano Pro+',
    },
    tierName: { es: 'Pro+', en: 'Pro+', pt: 'Pro+' },
    price: '$49 USD/mes',
    images: 600,
    services: 50,
    monthlyCoreReq: '150,000',
    perMin: 300,
    perHour: 6000,
    perDay: 25000,
    burstPerSec: 60,
    burst3Sec: 100,
    editsMonth: 150,
    editsDay: 20,
    ownServer: true,
    agencyAndHmac: true,
    bankRate: {
      es: '30 búsquedas por minuto',
      en: '30 searches per minute',
      pt: '30 buscas por minuto',
    },
    aiGenDaily: 30,
    searchIaDaily: 250,
    idealProfile: {
      es: 'Agencias digitales, redes de tiendas, integraciones SaaS de alto tráfico continuo, grandes inventarios de hasta 600 fotografías y equipos de diseño o catalogación intensiva.',
      en: 'Digital agencies, multi-store retail groups, continuous high-throughput SaaS integrations, large catalogs up to 600 assets, and heavy AI/editing teams.',
      pt: 'Agências digitais, redes de lojas, integrações SaaS contínuas e grandes catálogos de até 600 imagens.',
    },
    dailyOperationBullets: {
      es: [
        'Techo máximo de 600 imágenes totales y hasta 50 servicios/APIs activos independientes dentro de tu Organización.',
        '150,000 peticiones/mes en Search Link Core (~5,000 consultas/día de promedio), con ventanas máximas de 300/min, 6,000/hora y 25,000/día.',
        'Protección anti-ráfagas de grado comercial de hasta 60 peticiones por segundo y 100 cada 3 segundos para absorber picos masivos de usuarios simultáneos.',
        '150 ediciones de imagen/mes (hasta 20 diarias) para mantener catálogos vivos en múltiples tiendas al mismo tiempo.',
        '30 imágenes generadas con IA/día, 30 búsquedas/min en banco público, 250 consultas diarias en Search IA, más Conecta tu servidor ilimitado, Modo Agencia y Seguridad rápida HMAC.',
      ],
      en: [
        'Top allowance of 600 total images and up to 50 independent active services/APIs.',
        '150,000 monthly Core requests (~5,000/day average), up to 300/min · 6,000/hr · 25,000/day.',
        'Commercial-grade anti-burst up to 60 req/s (100 per 3s) for heavy concurrent peaks.',
        '150 monthly image edits (up to 20/day), 30 AI-generated images/day, 30 public bank searches/min, and 250 Search IA queries/day.',
        'Includes unlimited Connect your server, Agency Mode, HMAC fast security, and full PDF/JSON/ZIP exports.',
      ],
      pt: [
        'Teto máximo de 600 imagens totais e até 50 serviços/APIs ativos.',
        '150.000 requisições/mês no Search Link Core (300/min · 6.000/h · 25.000/dia) e 60 req/s anti-rajadas.',
        '150 edições/mês (20/dia), 30 imagens IA/dia, banco público 30/min e 250 Search IA/dia + servidor próprio.',
      ],
    },
    comparisonBullets: {
      es: [
        'Frente a Pro ($29): duplica el techo mensual Core (150,000 vs 75,000), multiplica por 2.5 los servicios máximos (50 vs 20), eleva un 71% la capacidad de imágenes (600 vs 350), sube anti-ráfagas a 60 req/s (vs 40), y duplica ediciones (150 vs 75), generación IA (30 vs 15/día) y Search IA (250 vs 120/día).',
        'Es el único nivel de la plataforma preparado para hasta 50 APIs paralelas y hasta 25,000 peticiones Core en un solo día sin saturación.',
      ],
      en: [
        'Vs Pro ($29): doubles monthly Core calls (150k vs 75k), multiplies services 2.5x (50 vs 20), adds 71% more images (600 vs 350), lifts bursts to 60 req/s, and doubles edits (150), AI generation (30/day), and Search IA (250/day).',
        'Only tier built to support up to 50 parallel APIs and 25,000 Core calls within a single day.',
      ],
      pt: [
        'Frente ao Pro ($29): dobra requisições Core (150 mil), multiplica serviços por 2,5x (50) e dobra edições, imagens IA e Search IA.',
      ],
    },
    whenStayVsMove: {
      es: [
        'Elige Pro+ ($49) si gestionas entre 21 y 50 tiendas/clientes, necesitas los márgenes máximos de concurrencia (60 req/s) o produces contenido visual con IA todos los días.',
        'Si administras menos de 20 servicios, menos de 350 fotos y debajo de 75,000 peticiones/mes, Pro ($29) te ofrece prácticamente las mismas herramientas ahorrándote $20 al mes.',
      ],
      en: [
        'Choose Pro+ ($49) if you operate 21–50 client services, need 60 req/s peak concurrency, or create heavy daily visual AI content.',
        'Step down to Pro ($29) to save $20/mo whenever you stay within 20 services, 350 images, and 75,000 req/mo.',
      ],
      pt: [
        'Escolha Pro+ ($49) se gerencia 21–50 clientes/lojas ou precisa de até 60 req/s.',
        'Se fica abaixo de 20 serviços, 350 imagens e 75 mil chamadas/mês, o Pro ($29) já atende com folga.',
      ],
    },
  },
};

function buildPlanDocumentForLocale(
  spec: PlanSpec,
  locale: SupportedLocale,
): PrivacyPolicyDocument {
  const tier = spec.tierName[locale];
  const isFree = spec.id === 'plan-free';

  if (locale === 'en') {
    return {
      documentTitle: spec.title.en,
      documentCategory: `Internal plan guide · ${tier} (${spec.price})`,
      effectiveLabel: 'Last updated',
      effectiveDate: 'December 2, 2026',
      versionLabel: 'Version',
      version: '1.0',
      appliesToLabel: 'Tier scope',
      appliesTo: `Search Link ${tier} Plan · ${spec.price}`,
      backLabel: 'Close',
      tocHeading: 'Table of contents',
      mobileTocToggleLabel: 'Section index',
      leadSummary: `Millimetric technical guide for Search Link ${tier} (${spec.price}): exact quotas across every platform module, day-to-day operational behavior, direct differences vs adjacent tiers, and when this plan is your best fit.`,
      sections: [
        {
          id: 'exact-quotas-table',
          number: '01',
          title: `Millimetric specifications of ${tier} (${spec.price})`,
          paragraphs: [
            `Every resource allocated to an account on the ${tier} tier follows strict, transparent quotas across storage, Search Link Core traffic, visual tools, and AI capabilities:`,
          ],
          table: {
            headers: ['Resource', 'Exact quota', 'Behavior', 'Scope'],
            rows: [
              {
                category: 'Total images & services',
                collectedData: `${spec.images} images · ${spec.services} active services`,
                processor: 'Shared image pool across active APIs',
                retention: 'Account-wide cap',
              },
              {
                category: 'Search Link Core traffic',
                collectedData: `${spec.monthlyCoreReq} req/mo · ${spec.perMin}/min · ${spec.perHour}/hr · ${spec.perDay}/day`,
                processor: `Anti-burst up to ${spec.burstPerSec} req/s (${spec.burst3Sec} per 3s)`,
                retention: 'Only valid Core hits count',
              },
              {
                category: 'Image edits & AI generation',
                collectedData: spec.editsDay
                  ? `${spec.editsMonth} edits/mo (${spec.editsDay}/day) · ${spec.aiGenDaily} AI images/day`
                  : `${spec.editsMonth} trial edits/mo · AI generation not included`,
                processor: 'Atomic swap & Flux AI image generation',
                retention: 'UTC daily / monthly reset',
              },
              {
                category: 'Bank, Search IA & Server',
                collectedData: `Bank: ${spec.bankRate.en} · Search IA: ${spec.searchIaDaily}/day`,
                processor: spec.ownServer
                  ? 'Unlimited Connect your server + Agency + HMAC + PDF'
                  : 'My store, API Key & JSON/ZIP (no own server)',
                retention: isFree ? 'Evaluation tier' : 'Paid commercial tier',
              },
            ],
          },
        },
        {
          id: 'daily-mechanics',
          number: '02',
          title: `How ${tier} works day to day`,
          paragraphs: [
            `Here is exactly how each ${tier} quota behaves in real storefront, chatbot, and catalog workflows:`,
          ],
          bullets: spec.dailyOperationBullets.en,
        },
        {
          id: 'tier-differences',
          number: '03',
          title: `What separates ${tier} from neighboring plans`,
          paragraphs: [
            'Compare these exact technical jumps before upgrading or stepping down:',
          ],
          bullets: spec.comparisonBullets.en,
        },
        {
          id: 'best-fit-guidance',
          number: '04',
          title: 'Ideal profile and whether this plan fits your goals best',
          paragraphs: [spec.idealProfile.en],
          bullets: spec.whenStayVsMove.en,
        },
        {
          id: 'transitions-and-rules',
          number: '05',
          title: 'Transitions, resets, and linked policies',
          paragraphs: [
            'Daily quotas reset at 00:00 UTC and monthly allowances follow your billing cycle. Requests blocked by Fast Security (HTTP 403), Suspend (HTTP 503), or Anti-Burst (HTTP 429) never deduct from monthly Core usage. Upgrades apply immediately while downgrades preserve your paid period until renewal.',
          ],
        },
      ],
      footerNote:
        'Internal plan specification inside Search Link Plans. Complemented by Subscriptions documentation, Traffic documentation, and Terms and Conditions.',
    };
  }

  if (locale === 'pt') {
    return {
      documentTitle: spec.title.pt,
      documentCategory: `Guia interno de plano · ${tier} (${spec.price})`,
      effectiveLabel: 'Última atualização',
      effectiveDate: '2 de dezembro de 2026',
      versionLabel: 'Versão',
      version: '1.0',
      appliesToLabel: 'Escopo',
      appliesTo: `Plano Search Link ${tier} · ${spec.price}`,
      backLabel: 'Fechar',
      tocHeading: 'Conteúdo do documento',
      mobileTocToggleLabel: 'Índice de seções',
      leadSummary: `Guia técnico detalhado do plano ${tier} (${spec.price}): limites exatos de armazenamento, tráfego, edições, IA, diferenças frente aos planos vizinhos e quando ele é a melhor escolha para você.`,
      sections: [
        {
          id: 'ficha-milimetrica',
          number: '01',
          title: `Especificações milimétricas do plano ${tier} (${spec.price})`,
          paragraphs: [
            `Cada recurso alocado no plano ${tier} segue limites exatos e transparentes:`,
          ],
          table: {
            headers: ['Recurso', 'Limite exato', 'Funcionamento', 'Escopo'],
            rows: [
              {
                category: 'Imagens e serviços',
                collectedData: `${spec.images} imagens · ${spec.services} serviços ativos`,
                processor: 'Cota compartilhada entre serviços',
                retention: 'Limite da conta',
              },
              {
                category: 'Tráfego Search Link Core',
                collectedData: `${spec.monthlyCoreReq} req/mês · ${spec.perMin}/min · ${spec.perHour}/h · ${spec.perDay}/dia`,
                processor: `Anti-rajadas até ${spec.burstPerSec} req/s (${spec.burst3Sec} em 3s)`,
                retention: 'Somente chamadas válidas',
              },
              {
                category: 'Edições e geração com IA',
                collectedData: spec.editsDay
                  ? `${spec.editsMonth} edições/mês (${spec.editsDay}/dia) · ${spec.aiGenDaily} img IA/dia`
                  : `${spec.editsMonth} edições de teste/mês · Sem geração IA`,
                processor: 'Troca atômica e geração IA',
                retention: 'Reinício UTC',
              },
              {
                category: 'Banco, Search IA e Servidor',
                collectedData: `Banco: ${spec.bankRate.pt} · Search IA: ${spec.searchIaDaily}/dia`,
                processor: spec.ownServer
                  ? 'Conecte seu servidor ilimitado + Agência + HMAC + PDF'
                  : 'Minha loja, API Key e JSON/ZIP',
                retention: isFree ? 'Nível gratuito' : 'Nível pago',
              },
            ],
          },
        },
        {
          id: 'operacao-diaria',
          number: '02',
          title: `Como o plano ${tier} opera no dia a dia`,
          paragraphs: [`Detalhes práticos de cada limite no ${tier}:`],
          bullets: spec.dailyOperationBullets.pt,
        },
        {
          id: 'diferencas-entre-niveis',
          number: '03',
          title: `O que diferencia o ${tier} dos planos vizinhos`,
          paragraphs: ['Comparação direta antes de subir ou descer de plano:'],
          bullets: spec.comparisonBullets.pt,
        },
        {
          id: 'perfil-ideal-e-escolha',
          number: '04',
          title: 'Para quem é ideal e qual plano vale mais a pena',
          paragraphs: [spec.idealProfile.pt],
          bullets: spec.whenStayVsMove.pt,
        },
        {
          id: 'transicoes-e-regras',
          number: '05',
          title: 'Reinício de cotas e regras de mudança',
          paragraphs: [
            'Contadores diários reiniciam às 00:00 UTC e chamadas bloqueadas por segurança (403/429/503) não consomem sua cota. Upgrades valem na hora; downgrades preservam o ciclo já pago até o encerramento.',
          ],
        },
      ],
      footerNote:
        'Documentação interna da interface de Planos Search Link. Complementada por Documentação de assinaturas e Termos e condições.',
    };
  }

  return {
    documentTitle: spec.title.es,
    documentCategory: `Guía interna detallada de suscripción · Plan ${tier} (${spec.price})`,
    effectiveLabel: 'Última actualización',
    effectiveDate: '2 de diciembre de 2026',
    versionLabel: 'Versión',
    version: '1.0',
    appliesToLabel: 'Ámbito',
    appliesTo: `Plan ${tier} de Search Link · ${spec.price}`,
    backLabel: 'Cerrar',
    tocHeading: 'Contenido del documento',
    mobileTocToggleLabel: 'Índice de secciones',
    leadSummary: `Esta guía explica milimétricamente cada cifra, límite técnico, ventaja y diferencia del Plan ${tier} (${spec.price}), comparándolo directamente con los planes adyacentes para que sepas exactamente si este nivel —o uno superior o inferior— se adapta mejor a tus intereses reales.`,
    sections: [
      {
        id: 'ficha-milimetrica',
        number: '01',
        title: `Especificaciones milimétricas del Plan ${tier} (${spec.price})`,
        paragraphs: [
          `Cada recurso asignado a una cuenta en el Plan ${tier} responde a topes medibles en almacenamiento, tráfico de Search Link Core, edición visual, inteligencia artificial y conectividad:`,
        ],
        table: {
          headers: ['Recurso', 'Límite exacto', 'Comportamiento', 'Alcance'],
          rows: [
            {
              category: 'Imágenes y servicios',
              collectedData: `${spec.images} imágenes · ${spec.services} servicios activos`,
              processor: 'Bolsa compartida entre tus servicios',
              retention: 'Tope total de cuenta',
            },
            {
              category: 'Tráfico Search Link Core',
              collectedData: `${spec.monthlyCoreReq} req/mes · ${spec.perMin}/min · ${spec.perHour}/h · ${spec.perDay}/día`,
              processor: `Anti-ráfagas hasta ${spec.burstPerSec} req/s (${spec.burst3Sec} en 3s)`,
              retention: 'Solo cuentan consultas válidas',
            },
            {
              category: 'Ediciones y Generar con IA',
              collectedData: spec.editsDay
                ? `${spec.editsMonth} ediciones/mes (${spec.editsDay}/día) · ${spec.aiGenDaily} imágenes IA/día`
                : `${spec.editsMonth} ediciones de prueba/mes · Generación IA no incluida`,
              processor: 'Intercambio atómico y creación Flux IA',
              retention: 'Reinicio diario UTC / mensual',
            },
            {
              category: 'Banco, Search IA y Servidor',
              collectedData: `Banco: ${spec.bankRate.es} · Search IA: ${spec.searchIaDaily}/día`,
              processor: spec.ownServer
                ? 'Conecta tu servidor ilimitado + Agencia + HMAC + PDF'
                : 'Mi tienda, API Key y JSON/ZIP (sin servidor propio)',
              retention: isFree ? 'Nivel de evaluación' : 'Nivel comercial de pago',
            },
          ],
        },
      },
      {
        id: 'funcionamiento-milimetrico-diario',
        number: '02',
        title: `Cómo funciona cada límite del Plan ${tier} en el día a día`,
        paragraphs: [
          `Más allá del número aislado, así impacta exactamente cada capacidad del Plan ${tier} sobre tus tiendas, bots e integraciones:`,
        ],
        bullets: spec.dailyOperationBullets.es,
      },
      {
        id: 'que-lo-diferencia-de-otros',
        number: '03',
        title: `Qué diferencia exactamente al Plan ${tier} de los demás planes`,
        paragraphs: [
          'Estas son las diferencias concretas frente a los niveles inmediatos:',
        ],
        bullets: spec.comparisonBullets.es,
      },
      {
        id: 'para-quien-es-y-cual-conviene',
        number: '04',
        title: 'Para quién es ideal y cuál te conviene según tus intereses',
        paragraphs: [spec.idealProfile.es],
        bullets: spec.whenStayVsMove.es,
      },
      {
        id: 'reinicios-y-transiciones',
        number: '05',
        title: 'Reinicios de cuota, cambios de plan y políticas aplicables',
        paragraphs: [
          'Todos los límites diarios reinician a las 00:00 UTC y los cupos mensuales se renuevan con tu ciclo. Las peticiones bloqueadas por Seguridad rápida (HTTP 403), Suspender (HTTP 503) o Anti-ráfagas (HTTP 429) nunca consumen tu cuota mensual. Si subes de plan obtienes el nuevo límite al instante; si bajas o cancelas mantienes lo abonado hasta el cierre del periodo.',
        ],
      },
    ],
    footerNote:
      'Documentación interna exclusiva de la interfaz de Planes Search Link. Complementada con Documentación de suscripciones, Documentación de tráfico, Documentación de ediciones de imágenes y Términos y condiciones.',
  };
}

export const PLAN_DOCS_CONTENT: Record<
  PlanDocId,
  Record<SupportedLocale, PrivacyPolicyDocument>
> = {
  'plan-free': {
    es: buildPlanDocumentForLocale(PLAN_SPECS['plan-free'], 'es'),
    en: buildPlanDocumentForLocale(PLAN_SPECS['plan-free'], 'en'),
    pt: buildPlanDocumentForLocale(PLAN_SPECS['plan-free'], 'pt'),
  },
  'plan-plus': {
    es: buildPlanDocumentForLocale(PLAN_SPECS['plan-plus'], 'es'),
    en: buildPlanDocumentForLocale(PLAN_SPECS['plan-plus'], 'en'),
    pt: buildPlanDocumentForLocale(PLAN_SPECS['plan-plus'], 'pt'),
  },
  'plan-plus-max': {
    es: buildPlanDocumentForLocale(PLAN_SPECS['plan-plus-max'], 'es'),
    en: buildPlanDocumentForLocale(PLAN_SPECS['plan-plus-max'], 'en'),
    pt: buildPlanDocumentForLocale(PLAN_SPECS['plan-plus-max'], 'pt'),
  },
  'plan-pro': {
    es: buildPlanDocumentForLocale(PLAN_SPECS['plan-pro'], 'es'),
    en: buildPlanDocumentForLocale(PLAN_SPECS['plan-pro'], 'en'),
    pt: buildPlanDocumentForLocale(PLAN_SPECS['plan-pro'], 'pt'),
  },
  'plan-pro-max': {
    es: buildPlanDocumentForLocale(PLAN_SPECS['plan-pro-max'], 'es'),
    en: buildPlanDocumentForLocale(PLAN_SPECS['plan-pro-max'], 'en'),
    pt: buildPlanDocumentForLocale(PLAN_SPECS['plan-pro-max'], 'pt'),
  },
};
