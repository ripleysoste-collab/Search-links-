import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../lib/i18n';

interface MobilePlatformSketchTourProps {
  visible: boolean;
  paused?: boolean;
}

type TourSceneId =
  | 'power-on'
  | 'welcome'
  | 'paste-url'
  | 'upload-photos'
  | 'image-bank'
  | 'compress-webp'
  | 'r2-clean-urls'
  | 'ai-mapping'
  | 'exports-pdf-json'
  | 'api-endpoint'
  | 'store-search-ai'
  | 'image-edit'
  | 'account-menu'
  | 'notifications'
  | 'google-account-settings'
  | 'services-org'
  | 'connect-server'
  | 'language-switch'
  | 'traffic-analytics'
  | 'traffic-security'
  | 'docs-traffic-edit'
  | 'docs-policies'
  | 'docs-agency-ip'
  | 'ready-cycle';

interface TourSceneConfig {
  id: TourSceneId;
  durationMs: number;
  tag: { es: string; en: string; pt: string };
  caption: { es: string; en: string; pt: string };
}

// 24 choreographed chapters totaling 255,000 ms (~4 min 15 sec) per cycle
const TOUR_SCENES: readonly TourSceneConfig[] = [
  {
    id: 'power-on',
    durationMs: 7000,
    tag: { es: 'Inicio', en: 'Start', pt: 'Início' },
    caption: {
      es: 'Un toque enciende todo el flujo',
      en: 'One tap powers on the whole flow',
      pt: 'Um toque ativa todo o fluxo',
    },
  },
  {
    id: 'welcome',
    durationMs: 9500,
    tag: { es: 'Bienvenida', en: 'Welcome', pt: 'Boas-vindas' },
    caption: {
      es: 'Convierte URLs y fotos en catálogos vivos',
      en: 'Turn URLs and photos into live catalogs',
      pt: 'Transforme URLs e fotos em catálogos vivos',
    },
  },
  {
    id: 'paste-url',
    durationMs: 11000,
    tag: { es: 'Extraer URL', en: 'Extract URL', pt: 'Extrair URL' },
    caption: {
      es: 'Pega cualquier tienda y extrae productos al vuelo',
      en: 'Paste any store link and extract items on the fly',
      pt: 'Cole qualquer loja e extraia produtos na hora',
    },
  },
  {
    id: 'upload-photos',
    durationMs: 10500,
    tag: { es: 'Subir fotos', en: 'Upload photos', pt: 'Enviar fotos' },
    caption: {
      es: 'Selecciona fotos de tu galería y súbelas juntas',
      en: 'Pick photos from your gallery and upload together',
      pt: 'Escolha fotos da galeria e envie juntas',
    },
  },
  {
    id: 'image-bank',
    durationMs: 11000,
    tag: { es: 'Banco público', en: 'Public bank', pt: 'Banco público' },
    caption: {
      es: 'Busca en Pexels y Pixabay y guarda tus favoritas',
      en: 'Search Pexels & Pixabay and bookmark favorites',
      pt: 'Busque no Pexels e Pixabay e salve favoritas',
    },
  },
  {
    id: 'compress-webp',
    durationMs: 11000,
    tag: { es: 'Compresión WebP', en: 'WebP compression', pt: 'Compressão WebP' },
    caption: {
      es: 'Comprime cada imagen en el navegador antes de subir',
      en: 'Compresses every image in-browser before upload',
      pt: 'Comprime cada imagem no navegador antes do envio',
    },
  },
  {
    id: 'r2-clean-urls',
    durationMs: 11000,
    tag: { es: 'Nube R2', en: 'R2 Storage', pt: 'Nuvem R2' },
    caption: {
      es: 'Sube a R2 y genera URLs limpias e inmutables',
      en: 'Uploads to R2 and serves clean, immutable URLs',
      pt: 'Envia ao R2 e gera URLs limpas e imutáveis',
    },
  },
  {
    id: 'ai-mapping',
    durationMs: 11000,
    tag: { es: 'Mapeo IA', en: 'AI Mapping', pt: 'Mapeamento IA' },
    caption: {
      es: 'Escanea cada foto para extraer nombre y detalles',
      en: 'Scans every photo to extract title and details',
      pt: 'Analisa cada foto para extrair nome e detalhes',
    },
  },
  {
    id: 'exports-pdf-json',
    durationMs: 10500,
    tag: { es: 'Productividad', en: 'Productivity', pt: 'Produtividade' },
    caption: {
      es: 'Descarga catálogos en PDF, JSON o no-code ZIP',
      en: 'Export catalogs in PDF, JSON, or no-code ZIP',
      pt: 'Baixe catálogos em PDF, JSON ou no-code ZIP',
    },
  },
  {
    id: 'api-endpoint',
    durationMs: 11000,
    tag: { es: 'API y Endpoint', en: 'API & Endpoint', pt: 'API e Endpoint' },
    caption: {
      es: 'Copia tu clave y prueba peticiones reales en vivo',
      en: 'Copy your key and fire live endpoint checks',
      pt: 'Copie sua chave e teste requisições ao vivo',
    },
  },
  {
    id: 'store-search-ai',
    durationMs: 11000,
    tag: { es: 'Mi Tienda · BotVex Asistente', en: 'My Store · BotVex AI', pt: 'Minha Loja · BotVex Asistente' },
    caption: {
      es: 'Pregunta en lenguaje natural y encuentra el producto',
      en: 'Ask naturally and match products right away',
      pt: 'Pergunte naturalmente e encontre o produto na hora',
    },
  },
  {
    id: 'image-edit',
    durationMs: 11500,
    tag: { es: 'Edición de imágenes', en: 'Image editing', pt: 'Edição de imagens' },
    caption: {
      es: 'Toca un producto, reemplaza su foto y sigue cada etapa',
      en: 'Tap an item, swap its photo, and track each stage',
      pt: 'Toque no item, troque a foto e acompanhe cada etapa',
    },
  },
  {
    id: 'account-menu',
    durationMs: 10500,
    tag: { es: 'Menú principal', en: 'Main menu', pt: 'Menu principal' },
    caption: {
      es: 'Navega por notificaciones, servicios y ajustes',
      en: 'Move smoothly across alerts, services, and settings',
      pt: 'Navegue por notificações, serviços e ajustes',
    },
  },
  {
    id: 'notifications',
    durationMs: 10500,
    tag: { es: 'Notificaciones', en: 'Notifications', pt: 'Notificações' },
    caption: {
      es: 'Abre avisos nuevos, léelos o fíjalos como no leídos',
      en: 'Open new alerts, read details, or pin back unread',
      pt: 'Abra avisos novos, leia ou fixe como não lido',
    },
  },
  {
    id: 'google-account-settings',
    durationMs: 10500,
    tag: { es: 'Cuenta y Ajustes', en: 'Account & Settings', pt: 'Conta e Ajustes' },
    caption: {
      es: 'Activa el modo agencia o limpia tu espacio R2',
      en: 'Toggle agency mode or clean up your R2 storage',
      pt: 'Ative o modo agência ou limpe seu espaço R2',
    },
  },
  {
    id: 'services-org',
    durationMs: 10500,
    tag: { es: 'Servicios', en: 'Services', pt: 'Serviços' },
    caption: {
      es: 'Edita nombres, abre menús y administra cada tienda',
      en: 'Rename services, open menus, and manage stores',
      pt: 'Renomeie serviços, abra menus e gerencie lojas',
    },
  },
  {
    id: 'connect-server',
    durationMs: 11000,
    tag: { es: 'Conectar servidor', en: 'Connect server', pt: 'Conectar servidor' },
    caption: {
      es: 'Sincronización automática en doble vía con tu servidor',
      en: 'Two-way automatic sync with your own server',
      pt: 'Sincronização automática em duas vias com seu servidor',
    },
  },
  {
    id: 'language-switch',
    durationMs: 9500,
    tag: { es: 'Idioma', en: 'Language', pt: 'Idioma' },
    caption: {
      es: 'Cambia al instante entre español, inglés y portugués',
      en: 'Switch seamlessly across Spanish, English & Portuguese',
      pt: 'Alterne na hora entre espanhol, inglês e português',
    },
  },
  {
    id: 'traffic-analytics',
    durationMs: 11000,
    tag: { es: 'Tráfico y Filtros', en: 'Traffic & Filters', pt: 'Tráfego e Filtros' },
    caption: {
      es: 'Cambia de minuto a hora o día y observa la curva viva',
      en: 'Switch minute, hour, or day to watch live curves',
      pt: 'Alterne minuto, hora ou dia e veja a curva ao vivo',
    },
  },
  {
    id: 'traffic-security',
    durationMs: 11500,
    tag: { es: 'Seguridad y Límites', en: 'Security & Limits', pt: 'Segurança e Limites' },
    caption: {
      es: 'Escudo HMAC y freno anti-ráfagas ante ataques masivos',
      en: 'HMAC shield and anti-burst defense stop floods',
      pt: 'Escudo HMAC e defesa antirrajadas contra picos',
    },
  },
  {
    id: 'docs-traffic-edit',
    durationMs: 11000,
    tag: { es: 'Guías técnicas', en: 'Technical docs', pt: 'Guias técnicos' },
    caption: {
      es: 'Consulta flujos visuales de tráfico y edición',
      en: 'Browse visual workflows for traffic and editing',
      pt: 'Consulte fluxos visuais de tráfego e edição',
    },
  },
  {
    id: 'docs-policies',
    durationMs: 10500,
    tag: { es: 'Privacidad y Uso', en: 'Privacy & Terms', pt: 'Privacidade e Uso' },
    caption: {
      es: 'Políticas de contenido, privacidad, términos y cookies',
      en: 'Content rules, privacy, terms, and cookies docs',
      pt: 'Políticas de conteúdo, privacidade, termos e cookies',
    },
  },
  {
    id: 'docs-agency-ip',
    durationMs: 10500,
    tag: { es: 'Agencia y Propiedad', en: 'Agency & IP', pt: 'Agência e PI' },
    caption: {
      es: 'Guía de modo agencia y propiedad intelectual',
      en: 'Agency mode guidelines and intellectual property',
      pt: 'Guia do modo agência e propriedade intelectual',
    },
  },
  {
    id: 'ready-cycle',
    durationMs: 11000,
    tag: { es: 'Todo listo', en: 'All ready', pt: 'Tudo pronto' },
    caption: {
      es: 'Todo conectado en movimiento continuo',
      en: 'Everything connected in continuous motion',
      pt: 'Tudo conectado em movimento contínuo',
    },
  },
];

/** Multi-waypoint animated cursor with click squeeze and expanding blue ripple */
function ChoreographedPointer({
  waypoints,
  clickAt = [],
  duration = 5.5,
  paused = false,
}: {
  waypoints: Array<{ x: number; y: number }>;
  clickAt?: number[];
  duration?: number;
  paused?: boolean;
}) {
  const first = waypoints[0] ?? { x: 140, y: 60 };
  const xs = waypoints.map((w) => w.x);
  const ys = waypoints.map((w) => w.y);

  const scaleFrames = waypoints.map((_, idx) =>
    clickAt.includes(idx) ? 0.78 : 1,
  );

  return (
    <motion.g
      initial={{ x: first.x + 24, y: first.y + 20, opacity: 0 }}
      animate={
        paused
          ? { x: first.x, y: first.y, opacity: 1, scale: 1 }
          : {
              x: xs,
              y: ys,
              opacity: 1,
              scale: scaleFrames,
            }
      }
      transition={{
        duration: paused ? 0 : duration,
        ease: 'easeInOut',
      }}
      style={{ transformOrigin: '3px 3px' }}
    >
      {!paused &&
        clickAt.map((stepIdx) => {
          const triggerRatio =
            waypoints.length > 1 ? stepIdx / (waypoints.length - 1) : 0.35;
          return (
            <motion.circle
              key={`click-ripple-${stepIdx}`}
              cx={3}
              cy={3}
              r={5}
              fill="none"
              stroke="#2563eb"
              strokeWidth={1.35}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 2.8], opacity: [0, 0.85, 0] }}
              transition={{
                delay: Math.max(0.1, triggerRatio * duration - 0.08),
                duration: 0.85,
                ease: 'easeOut',
              }}
            />
          );
        })}
      <path
        d="M2 2 L15 9.8 L9.5 11.4 L7.4 17 Z"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth={1.45}
        strokeLinejoin="round"
      />
    </motion.g>
  );
}

/** Crisp minimalist wireframe icon shapes (sneaker, camera, headphones, cup) */
function LineProductGlyph({
  kind,
  cx,
  cy,
  stroke = '#0f172a',
}: {
  kind: 'sneaker' | 'camera' | 'headphones' | 'cup';
  cx: number;
  cy: number;
  stroke?: string;
}) {
  if (kind === 'sneaker') {
    return (
      <path
        d={`M${cx - 10} ${cy + 5} H${cx + 10} C${cx + 11} ${cy + 5} ${cx + 11} ${cy + 1} ${cx + 6} ${cy + 1} L${cx + 1} ${cy - 4} L${cx - 4} ${cy - 2} L${cx - 8} ${cy - 4} L${cx - 10} ${cy + 5} Z`}
        fill="none"
        stroke={stroke}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
    );
  }
  if (kind === 'camera') {
    return (
      <g>
        <rect
          x={cx - 9}
          y={cy - 5}
          width={18}
          height={12}
          rx={3}
          fill="none"
          stroke={stroke}
          strokeWidth={1.3}
        />
        <circle
          cx={cx}
          cy={cy + 1}
          r={3.5}
          fill="none"
          stroke={stroke}
          strokeWidth={1.25}
        />
        <line
          x1={cx - 3}
          y1={cy - 7}
          x2={cx + 3}
          y2={cy - 7}
          stroke={stroke}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (kind === 'headphones') {
    return (
      <g>
        <path
          d={`M${cx - 8} ${cy + 2} V${cy - 1} C${cx - 8} ${cy - 6} ${cx - 4} ${cy - 9} ${cx} ${cy - 9} C${cx + 4} ${cy - 9} ${cx + 8} ${cy - 6} ${cx + 8} ${cy - 1} V${cy + 2}`}
          fill="none"
          stroke={stroke}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
        <rect
          x={cx - 10}
          y={cy + 1}
          width={4}
          height={7}
          rx={2}
          fill="none"
          stroke={stroke}
          strokeWidth={1.25}
        />
        <rect
          x={cx + 6}
          y={cy + 1}
          width={4}
          height={7}
          rx={2}
          fill="none"
          stroke={stroke}
          strokeWidth={1.25}
        />
      </g>
    );
  }
  return (
    <g>
      <path
        d={`M${cx - 6} ${cy - 5} H${cx + 5} V${cy + 3} C${cx + 5} ${cy + 6} ${cx + 2.5} ${cy + 8} ${cx - 0.5} ${cy + 8} C${cx - 3.5} ${cy + 8} ${cx - 6} ${cy + 6} ${cx - 6} ${cy + 3} Z`}
        fill="none"
        stroke={stroke}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      <path
        d={`M${cx + 5} ${cy - 3} H${cx + 7.5} C${cx + 9} ${cy - 3} ${cx + 9} ${cy + 2} ${cx + 7.5} ${cy + 2} H${cx + 5}`}
        fill="none"
        stroke={stroke}
        strokeWidth={1.25}
      />
    </g>
  );
}

export function MobilePlatformSketchTour({
  visible,
  paused = false,
}: MobilePlatformSketchTourProps) {
  const shouldReduceMotion = useReducedMotion();
  const { locale } = useI18n();
  const containerRef = useRef<HTMLElement>(null);

  const [sceneIndex, setSceneIndex] = useState(0);
  const [poweredOn, setPoweredOn] = useState(Boolean(shouldReduceMotion));
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true,
  );
  const [isInViewport, setIsInViewport] = useState(true);

  const isActivelyPaused = Boolean(
    paused || !visible || !isTabVisible || !isInViewport || shouldReduceMotion,
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (!visible || typeof IntersectionObserver === 'undefined') return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInViewport(entry.isIntersecting);
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setSceneIndex(0);
      setPoweredOn(Boolean(shouldReduceMotion));
    }
  }, [visible, shouldReduceMotion]);

  useEffect(() => {
    if (isActivelyPaused) {
      if (shouldReduceMotion) {
        setPoweredOn(true);
      }
      return;
    }

    if (sceneIndex === 0 && !poweredOn) {
      const powerTimer = window.setTimeout(() => {
        setPoweredOn(true);
      }, 1500);
      return () => window.clearTimeout(powerTimer);
    }

    if (sceneIndex > 0 && !poweredOn) {
      setPoweredOn(true);
    }
  }, [sceneIndex, poweredOn, isActivelyPaused, shouldReduceMotion]);

  useEffect(() => {
    if (isActivelyPaused) return;

    const current = TOUR_SCENES[sceneIndex] ?? TOUR_SCENES[0];
    const nextTimer = window.setTimeout(() => {
      setSceneIndex((prev) => {
        const next = (prev + 1) % TOUR_SCENES.length;
        if (next === 0) {
          setPoweredOn(false);
        }
        return next;
      });
    }, current.durationMs);

    return () => window.clearTimeout(nextTimer);
  }, [sceneIndex, isActivelyPaused]);

  if (!visible) return null;

  const activeScene = TOUR_SCENES[sceneIndex] ?? TOUR_SCENES[0];
  const langKey: 'es' | 'en' | 'pt' =
    locale === 'en' ? 'en' : locale === 'pt' ? 'pt' : 'es';

  const ariaLabel =
    langKey === 'en'
      ? 'Animated visual tour of how BotVex API works'
      : langKey === 'pt'
        ? 'Animação visual explicando como a BotVex API funciona'
        : 'Animación visual explicando cómo funciona BotVex API';

  const d = (seconds: number) => (isActivelyPaused ? 0 : seconds);

  return (
    <motion.section
      ref={containerRef}
      aria-label={ariaLabel}
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-10 lg:hidden w-full mt-3 mb-2 pointer-events-none select-none"
    >
      {/* Pure borderless stage floating directly over the mobile light ambient background */}
      <div className="relative w-full h-[min(33dvh,236px)] min-h-[196px] flex flex-col justify-between py-1">
        {/* Subtle floating chapter label top-right (no watermark, no box) */}
        <div className="relative z-10 flex items-center justify-end px-1 min-h-[16px]">
          <AnimatePresence mode="wait">
            <motion.span
              key={`tour-tag-${activeScene.id}`}
              initial={isActivelyPaused ? { opacity: 1 } : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isActivelyPaused ? { opacity: 0 } : { opacity: 0, y: 3 }}
              transition={{ duration: d(0.25) }}
              className="text-[10.5px] font-semibold tracking-tight text-slate-500/85"
            >
              {activeScene.tag[langKey]}
            </motion.span>
          </AnimatePresence>
        </div>

        {/* Center kinetic Google-wireframe stage directly on backdrop */}
        <div
          aria-hidden="true"
          className="relative z-10 flex-1 min-h-0 flex items-center justify-center"
        >
          <AnimatePresence mode="wait">
            {/* 01. POWER-ON: Cursor swoops in, taps center, concentric ripple wakes screen & nodes spring up */}
            {activeScene.id === 'power-on' && (
              <motion.svg
                key="scene-power-on"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: d(0.35) }}
              >
                <motion.rect
                  x={42}
                  y={14}
                  width={216}
                  height={104}
                  rx={20}
                  fill="none"
                  stroke={poweredOn ? '#2563eb' : '#94a3b8'}
                  strokeWidth={1.35}
                  initial={{ pathLength: 0.25, opacity: 0.55 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: d(1.4), ease: [0.22, 1, 0.36, 1] }}
                />

                {/* Wireframe header pill waking up */}
                <motion.rect
                  x={64}
                  y={28}
                  width={172}
                  height={16}
                  rx={8}
                  fill="none"
                  stroke={poweredOn ? '#3b82f6' : '#cbd5e1'}
                  strokeWidth={1.25}
                  animate={
                    poweredOn && !isActivelyPaused
                      ? { scale: [0.95, 1.03, 1], opacity: [0.4, 1, 1] }
                      : { opacity: poweredOn ? 1 : 0.4 }
                  }
                  transition={{ duration: d(0.75) }}
                />

                {/* Twin showcase wireframes springing up once powered on */}
                {[64, 156].map((xPos, i) => (
                  <motion.g
                    key={xPos}
                    initial={{ opacity: 0.25, y: 8 }}
                    animate={{
                      opacity: poweredOn ? 1 : 0.25,
                      y: poweredOn ? [8, -2, 0] : 8,
                    }}
                    transition={{
                      delay: d(poweredOn ? 0.15 + i * 0.16 : 0),
                      duration: d(0.65),
                    }}
                  >
                    <rect
                      x={xPos}
                      y={54}
                      width={80}
                      height={50}
                      rx={12}
                      fill="none"
                      stroke={poweredOn ? '#0f172a' : '#cbd5e1'}
                      strokeWidth={1.25}
                    />
                    <LineProductGlyph
                      kind={i === 0 ? 'sneaker' : 'camera'}
                      cx={xPos + 40}
                      cy={79}
                      stroke={poweredOn ? '#2563eb' : '#cbd5e1'}
                    />
                  </motion.g>
                ))}

                {/* Expanding ripple rings on tap */}
                {poweredOn && !isActivelyPaused && (
                  <>
                    <motion.circle
                      cx={150}
                      cy={66}
                      r={10}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth={1.5}
                      initial={{ scale: 0.3, opacity: 0.9 }}
                      animate={{ scale: 5.5, opacity: 0 }}
                      transition={{ duration: 1.35, ease: 'easeOut' }}
                    />
                    <motion.circle
                      cx={150}
                      cy={66}
                      r={10}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth={1.1}
                      initial={{ scale: 0.3, opacity: 0.7 }}
                      animate={{ scale: 4.2, opacity: 0 }}
                      transition={{ delay: 0.2, duration: 1.25, ease: 'easeOut' }}
                    />
                  </>
                )}

                <ChoreographedPointer
                  waypoints={[
                    { x: 235, y: 112 },
                    { x: 150, y: 66 },
                    { x: 150, y: 66 },
                    { x: 196, y: 78 },
                  ]}
                  clickAt={[1]}
                  duration={4.2}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 02. WELCOME: Interlocking link loops draw, pulse, and send sparks to orbiting pillars */}
            {activeScene.id === 'welcome' && (
              <motion.svg
                key="scene-welcome"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: d(0.35) }}
              >
                {/* Connecting curved energy arcs from center mark down to 3 pillars */}
                {[68, 150, 232].map((targetX, i) => (
                  <motion.path
                    key={`arc-${targetX}`}
                    d={`M150 56 Q${(150 + targetX) / 2} 72 ${targetX} 86`}
                    fill="none"
                    stroke="#93c5fd"
                    strokeWidth={1.3}
                    strokeDasharray="3 3"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ delay: d(1.3 + i * 0.3), duration: d(0.9) }}
                  />
                ))}

                {/* Twin interlocking rings sliding together & breathing */}
                <motion.g
                  animate={
                    isActivelyPaused
                      ? undefined
                      : { y: [0, -3, 0], scale: [1, 1.03, 1] }
                  }
                  transition={{
                    duration: 3.4,
                    repeat: isActivelyPaused ? 0 : Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <motion.path
                    d="M120 26 C110 26 104 33 104 41 C104 49 110 56 120 56 L138 56 C148 56 154 49 154 41 C154 33 148 26 138 26 Z"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={1.65}
                    initial={{ pathLength: 0, x: -16 }}
                    animate={{ pathLength: 1, x: 0 }}
                    transition={{ duration: d(1.1), ease: [0.22, 1, 0.36, 1] }}
                  />
                  <motion.path
                    d="M162 26 C152 26 146 33 146 41 C146 49 152 56 162 56 L180 56 C190 56 196 49 196 41 C196 33 190 26 180 26 Z"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth={1.65}
                    initial={{ pathLength: 0, x: 16 }}
                    animate={{ pathLength: 1, x: 0 }}
                    transition={{ delay: d(0.25), duration: d(1.1), ease: [0.22, 1, 0.36, 1] }}
                  />
                </motion.g>

                {/* Traveling signal spark down to each pillar */}
                {!isActivelyPaused &&
                  [68, 150, 232].map((targetX, i) => (
                    <motion.circle
                      key={`spark-${targetX}`}
                      r={3}
                      fill="#2563eb"
                      initial={{ cx: 150, cy: 56, opacity: 0 }}
                      animate={{
                        cx: [150, targetX],
                        cy: [56, 86],
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        delay: 2.2 + i * 0.45,
                        duration: 1.1,
                        repeat: Infinity,
                        repeatDelay: 2.0,
                      }}
                    />
                  ))}

                {/* 3 bobbing pillar bubbles */}
                {[
                  { cx: 68, glyph: 'camera' as const, delay: 1.8 },
                  { cx: 150, glyph: 'sneaker' as const, delay: 2.1 },
                  { cx: 232, glyph: 'headphones' as const, delay: 2.4 },
                ].map((item, i) => (
                  <motion.g
                    key={item.cx}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={
                      isActivelyPaused
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 1, scale: 1, y: [0, -3.5, 0] }
                    }
                    transition={{
                      opacity: { delay: d(item.delay), duration: d(0.45) },
                      scale: { delay: d(item.delay), duration: d(0.45) },
                      y: {
                        delay: d(item.delay + 0.4 + i * 0.25),
                        duration: 2.4,
                        repeat: isActivelyPaused ? 0 : Infinity,
                        ease: 'easeInOut',
                      },
                    }}
                  >
                    <circle
                      cx={item.cx}
                      cy={102}
                      r={18}
                      fill="none"
                      stroke="#64748b"
                      strokeWidth={1.3}
                    />
                    <LineProductGlyph kind={item.glyph} cx={item.cx} cy={102} />
                  </motion.g>
                ))}
              </motion.svg>
            )}

            {/* 03. PASTE URL: Cursor clicks bar, typing sweep runs, laser scans bar, products arc out */}
            {activeScene.id === 'paste-url' && (
              <motion.svg
                key="scene-paste-url"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect
                  x={44}
                  y={16}
                  width={212}
                  height={28}
                  rx={14}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.4}
                />
                {/* Typing path */}
                <motion.line
                  x1={62}
                  y1={30}
                  x2={198}
                  y2={30}
                  stroke="#0f172a"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(1.1), duration: d(1.8), ease: 'easeInOut' }}
                />
                {/* Blinking caret */}
                {!isActivelyPaused && (
                  <motion.line
                    x1={202}
                    y1={24}
                    x2={202}
                    y2={36}
                    stroke="#2563eb"
                    strokeWidth={1.4}
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ delay: 1.0, duration: 0.75, repeat: Infinity }}
                  />
                )}
                {/* Laser sweep extracting items */}
                {!isActivelyPaused && (
                  <motion.line
                    x1={56}
                    y1={19}
                    x2={56}
                    y2={41}
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeLinecap="round"
                    initial={{ x: 0, opacity: 0 }}
                    animate={{ x: [0, 186], opacity: [0, 1, 1, 0] }}
                    transition={{ delay: 2.9, duration: 1.4, ease: 'easeInOut' }}
                  />
                )}

                {/* 4 product silhouettes arcing cleanly out of the URL bar */}
                {(
                  [
                    { x: 56, glyph: 'sneaker' as const },
                    { x: 112, glyph: 'camera' as const },
                    { x: 168, glyph: 'headphones' as const },
                    { x: 224, glyph: 'cup' as const },
                  ] as const
                ).map((item, i) => (
                  <motion.g
                    key={item.glyph}
                    initial={{ x: 150 - item.x, y: -48, scale: 0.2, opacity: 0 }}
                    animate={
                      isActivelyPaused
                        ? { x: 0, y: 0, scale: 1, opacity: 1 }
                        : {
                            x: 0,
                            y: [0, -4, 0],
                            scale: 1,
                            opacity: 1,
                          }
                    }
                    transition={{
                      x: { delay: d(3.2 + i * 0.45), duration: d(0.85), ease: [0.22, 1, 0.36, 1] },
                      scale: { delay: d(3.2 + i * 0.45), duration: d(0.85), ease: [0.22, 1, 0.36, 1] },
                      opacity: { delay: d(3.2 + i * 0.45), duration: d(0.45) },
                      y: {
                        delay: d(4.2 + i * 0.2),
                        duration: 2.6,
                        repeat: isActivelyPaused ? 0 : Infinity,
                        ease: 'easeInOut',
                      },
                    }}
                  >
                    <rect
                      x={item.x - 20}
                      y={64}
                      width={44}
                      height={50}
                      rx={12}
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth={1.3}
                    />
                    <LineProductGlyph kind={item.glyph} cx={item.x + 2} cy={88} />
                  </motion.g>
                ))}

                <ChoreographedPointer
                  waypoints={[
                    { x: 230, y: 90 },
                    { x: 110, y: 30 },
                    { x: 238, y: 30 },
                    { x: 170, y: 86 },
                  ]}
                  clickAt={[1, 2]}
                  duration={5.8}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 04. UPLOAD PHOTOS: Cursor taps upload button, gallery drawer slides up, picks items -> cards fly up */}
            {activeScene.id === 'upload-photos' && (
              <motion.svg
                key="scene-upload-photos"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <circle cx={48} cy={30} r={16} fill="none" stroke="#2563eb" strokeWidth={1.45} />
                <motion.path
                  d="M48 37 V23 M43 28 L48 23 L53 28"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  animate={isActivelyPaused ? undefined : { y: [0, -3, 0] }}
                  transition={{ duration: 1.4, repeat: isActivelyPaused ? 0 : Infinity }}
                />

                {/* Selected photos flying upward along curve into floating grid */}
                {(
                  [
                    { x: 108, y: 20, glyph: 'cup' as const, delay: 2.2 },
                    { x: 164, y: 20, glyph: 'sneaker' as const, delay: 2.8 },
                    { x: 220, y: 20, glyph: 'camera' as const, delay: 3.4 },
                    { x: 108, y: 74, glyph: 'headphones' as const, delay: 4.0 },
                    { x: 164, y: 74, glyph: 'cup' as const, delay: 4.5 },
                    { x: 220, y: 74, glyph: 'sneaker' as const, delay: 5.0 },
                  ] as const
                ).map((tile, idx) => (
                  <motion.g
                    key={`up-tile-${idx}`}
                    initial={{ y: 42, scale: 0.65, opacity: 0 }}
                    animate={{ y: 0, scale: 1, opacity: 1 }}
                    transition={{
                      delay: d(tile.delay),
                      duration: d(0.75),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <rect
                      x={tile.x}
                      y={tile.y}
                      width={44}
                      height={44}
                      rx={11}
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth={1.3}
                    />
                    <LineProductGlyph
                      kind={tile.glyph}
                      cx={tile.x + 22}
                      cy={tile.y + 22}
                    />
                    {/* Emerald check dot pops onto uploaded card */}
                    <motion.circle
                      cx={tile.x + 36}
                      cy={tile.y + 8}
                      r={4.5}
                      fill="#10b981"
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1.3, 1] }}
                      transition={{ delay: d(tile.delay + 0.55), duration: d(0.4) }}
                    />
                  </motion.g>
                ))}

                <ChoreographedPointer
                  waypoints={[
                    { x: 90, y: 98 },
                    { x: 48, y: 30 },
                    { x: 130, y: 42 },
                    { x: 186, y: 42 },
                    { x: 242, y: 42 },
                  ]}
                  clickAt={[1, 2, 3, 4]}
                  duration={6.0}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 05. IMAGE BANK: Pen bar expands, searches Pexels/Pixabay, cursor saves bookmark -> badge hops */}
            {activeScene.id === 'image-bank' && (
              <motion.svg
                key="scene-image-bank"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect
                  x={42}
                  y={14}
                  width={174}
                  height={26}
                  rx={13}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.35}
                />
                <motion.line
                  x1={58}
                  y1={27}
                  x2={166}
                  y2={27}
                  stroke="#0f172a"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.7), duration: d(1.3) }}
                />

                {/* Bookmark counter top-right bouncing when card is saved */}
                <motion.g
                  animate={
                    isActivelyPaused
                      ? undefined
                      : { scale: [1, 1, 1.24, 1] }
                  }
                  transition={{ delay: d(4.6), duration: d(0.55) }}
                >
                  <circle cx={238} cy={27} r={13} fill="none" stroke="#0f172a" strokeWidth={1.35} />
                  <motion.path
                    d="M234 21 H242 V33 L238 29.5 L234 33 Z"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth={1.35}
                  />
                  <motion.circle
                    cx={248}
                    cy={17}
                    r={5.5}
                    fill="#2563eb"
                    initial={{ scale: 0 }}
                    animate={{ scale: [0, 1.35, 1] }}
                    transition={{ delay: d(4.7), duration: d(0.45) }}
                  />
                </motion.g>

                {/* 3 photo cards sliding cleanly up; bookmark ribbon drops into top-right */}
                {(
                  [
                    { x: 46, glyph: 'camera' as const },
                    { x: 118, glyph: 'sneaker' as const },
                    { x: 190, glyph: 'cup' as const },
                  ] as const
                ).map((card, i) => (
                  <motion.g
                    key={card.x}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: d(1.9 + i * 0.35), duration: d(0.5) }}
                  >
                    <rect
                      x={card.x}
                      y={54}
                      width={60}
                      height={64}
                      rx={12}
                      fill="none"
                      stroke={i === 1 ? '#2563eb' : '#64748b'}
                      strokeWidth={1.3}
                    />
                    <LineProductGlyph kind={card.glyph} cx={card.x + 30} cy={88} />
                    <motion.path
                      d={`M${card.x + 42} 62 H${card.x + 50} V73 L${card.x + 46} 70 L${card.x + 42} 73 Z`}
                      fill={i === 1 ? '#2563eb' : 'none'}
                      stroke="#2563eb"
                      strokeWidth={1.2}
                      initial={{ opacity: 0.35 }}
                      animate={i === 1 ? { opacity: 1, scale: [1, 1.3, 1] } : { opacity: 0.6 }}
                      transition={{ delay: d(4.0), duration: d(0.45) }}
                    />
                  </motion.g>
                ))}

                {/* Bookmark flying from card 2 up to bookmark tray */}
                {!isActivelyPaused && (
                  <motion.circle
                    r={4}
                    fill="#2563eb"
                    initial={{ cx: 164, cy: 66, opacity: 0 }}
                    animate={{
                      cx: [164, 204, 238],
                      cy: [66, 36, 27],
                      opacity: [0, 1, 0],
                    }}
                    transition={{ delay: 4.1, duration: 0.75, ease: 'easeInOut' }}
                  />
                )}

                <ChoreographedPointer
                  waypoints={[
                    { x: 96, y: 27 },
                    { x: 164, y: 66 },
                    { x: 238, y: 27 },
                  ]}
                  clickAt={[0, 1]}
                  duration={5.8}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 06. COMPRESS WEBP: Dual compressor pistons press raw frame -> shrinks lightweight into WebP */}
            {activeScene.id === 'compress-webp' && (
              <motion.svg
                key="scene-compress-webp"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {/* Raw heavy item sliding into press zone */}
                <motion.g
                  initial={{ x: -50, opacity: 0 }}
                  animate={
                    isActivelyPaused
                      ? { x: 105, opacity: 1 }
                      : {
                          x: [-30, 54, 54, 148],
                          scaleX: [1, 1, 0.78, 0.78],
                          scaleY: [1, 1, 0.78, 0.78],
                          opacity: [0, 1, 1, 1],
                        }
                  }
                  transition={{
                    duration: d(5.8),
                    times: [0, 0.3, 0.6, 1],
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <rect
                    x={58}
                    y={30}
                    width={72}
                    height={72}
                    rx={14}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth={1.45}
                  />
                  <LineProductGlyph kind="sneaker" cx={94} cy={66} />
                </motion.g>

                {/* Upper & lower gentle compressor brackets */}
                <motion.path
                  d="M126 14 H174 M150 14 V26"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  animate={isActivelyPaused ? undefined : { y: [0, 10, 0] }}
                  transition={{ delay: 1.9, duration: 1.5, repeat: isActivelyPaused ? 0 : 1 }}
                />
                <motion.path
                  d="M126 118 H174 M150 118 V106"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  animate={isActivelyPaused ? undefined : { y: [0, -10, 0] }}
                  transition={{ delay: 1.9, duration: 1.5, repeat: isActivelyPaused ? 0 : 1 }}
                />

                {/* Emerald WebP check popping at exit */}
                <motion.g
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: [0, 1.2, 1], opacity: 1 }}
                  transition={{ delay: d(5.2), duration: d(0.55) }}
                >
                  <circle cx={242} cy={40} r={9} fill="#10b981" />
                  <path
                    d="M238 40 L241 43 L246 37"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.g>
              </motion.svg>
            )}

            {/* 07. R2 CLEAN URLS: Packets arc into R2 cloud -> cloud pulses -> 3 clean URL beams fire rightward */}
            {activeScene.id === 'r2-clean-urls' && (
              <motion.svg
                key="scene-r2-clean-urls"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {/* R2 cloud center-left breathing */}
                <motion.path
                  d="M52 72 H108 C117 72 124 65 124 56 C124 49 119 43 111 41 C107 32 98 27 88 27 C77 27 67 34 64 45 C54 45 47 53 47 62 C47 68 49 72 52 72 Z"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.55}
                  initial={{ pathLength: 0 }}
                  animate={
                    isActivelyPaused
                      ? { pathLength: 1 }
                      : { pathLength: 1, scale: [1, 1.05, 1] }
                  }
                  transition={{
                    pathLength: { duration: d(1.1) },
                    scale: { delay: 1.5, duration: 1.8, repeat: isActivelyPaused ? 0 : Infinity },
                  }}
                />

                {/* Incoming upload packet */}
                {!isActivelyPaused && (
                  <motion.circle
                    r={3.8}
                    fill="#eab308"
                    initial={{ cx: 24, cy: 108, opacity: 0 }}
                    animate={{ cx: [24, 56, 84], cy: [108, 92, 60], opacity: [0, 1, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, repeatDelay: 1.4 }}
                  />
                )}

                {/* 3 URL beams streaming out right of R2 */}
                {[34, 62, 90].map((yPos, i) => (
                  <motion.g
                    key={yPos}
                    initial={{ opacity: 0, x: -26 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: d(1.4 + i * 0.55), duration: d(0.65), ease: [0.22, 1, 0.36, 1] }}
                  >
                    <path
                      d={`M124 56 Q142 56 ${152} ${yPos + 7}`}
                      fill="none"
                      stroke="#93c5fd"
                      strokeWidth={1.2}
                      strokeDasharray="3 3"
                    />
                    <rect
                      x={152}
                      y={yPos}
                      width={114}
                      height={14}
                      rx={7}
                      fill="none"
                      stroke="#0f172a"
                      strokeWidth={1.25}
                    />
                    <circle cx={161} cy={yPos + 7} r={2.5} fill="#10b981" />
                    <motion.line
                      x1={169}
                      y1={yPos + 7}
                      x2={248 - i * 16}
                      y2={yPos + 7}
                      stroke="#2563eb"
                      strokeWidth={1.4}
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ delay: d(1.7 + i * 0.55), duration: d(0.65) }}
                    />
                  </motion.g>
                ))}
              </motion.svg>
            )}

            {/* 08. AI MAPPING: Scanner beam sweeps vertically across camera silhouette -> JSON tokens fly out */}
            {activeScene.id === 'ai-mapping' && (
              <motion.svg
                key="scene-ai-mapping"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect x={36} y={24} width={76} height={82} rx={14} fill="none" stroke="#64748b" strokeWidth={1.35} />
                <LineProductGlyph kind="camera" cx={74} cy={65} stroke="#0f172a" />

                {/* Sweeping vision laser over product */}
                {!isActivelyPaused && (
                  <motion.line
                    x1={42}
                    y1={32}
                    x2={106}
                    y2={32}
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeLinecap="round"
                    animate={{ y: [0, 66, 0], opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}

                {/* Rotating AI sparkle */}
                <motion.path
                  d="M134 52 L138 62 L148 66 L138 70 L134 80 L130 70 L120 66 L130 62 Z"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.45}
                  animate={isActivelyPaused ? undefined : { rotate: [0, 90, 180], scale: [1, 1.15, 1] }}
                  transition={{ duration: 3.6, repeat: isActivelyPaused ? 0 : Infinity, ease: 'easeInOut' }}
                  style={{ transformOrigin: '134px 66px' }}
                />

                {/* Structured fields assembling */}
                <rect x={160} y={24} width={108} height={82} rx={14} fill="none" stroke="#0f172a" strokeWidth={1.3} />
                {[
                  { y: 42, w: 68, color: '#2563eb' },
                  { y: 58, w: 82, color: '#10b981' },
                  { y: 74, w: 74, color: '#64748b' },
                  { y: 90, w: 56, color: '#94a3b8' },
                ].map((line, i) => (
                  <motion.line
                    key={line.y}
                    x1={174}
                    y1={line.y}
                    x2={174 + line.w}
                    y2={line.y}
                    stroke={line.color}
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    initial={{ pathLength: 0, x: -8 }}
                    animate={{ pathLength: 1, x: 0 }}
                    transition={{ delay: d(1.1 + i * 0.55), duration: d(0.65) }}
                  />
                ))}
              </motion.svg>
            )}

            {/* 09. EXPORTS PDF/JSON/ZIP: Cards lift smoothly when clicked; JSON code types live */}
            {activeScene.id === 'exports-pdf-json' && (
              <motion.svg
                key="scene-exports-pdf-json"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {[
                  { x: 46, color: '#2563eb', delay: 0.4, bounceAt: 1.8 },
                  { x: 122, color: '#0f172a', delay: 0.7, bounceAt: 3.4 },
                  { x: 198, color: '#10b981', delay: 1.0, bounceAt: 5.0 },
                ].map((doc, idx) => (
                  <motion.g
                    key={doc.x}
                    initial={{ opacity: 0, y: 12 }}
                    animate={
                      isActivelyPaused
                        ? { opacity: 1, y: 0 }
                        : { opacity: 1, y: [0, -7, 0] }
                    }
                    transition={{
                      opacity: { delay: d(doc.delay), duration: d(0.45) },
                      y: { delay: d(doc.bounceAt), duration: d(0.95), ease: 'easeInOut' },
                    }}
                  >
                    <rect
                      x={doc.x}
                      y={24}
                      width={56}
                      height={78}
                      rx={12}
                      fill="none"
                      stroke={doc.color}
                      strokeWidth={1.4}
                    />
                    {[42, 56, 70].map((lineY, lineIdx) => (
                      <motion.line
                        key={lineY}
                        x1={doc.x + 12}
                        y1={lineY}
                        x2={doc.x + (lineIdx === 1 ? 42 : 34)}
                        y2={lineY}
                        stroke={lineIdx === 0 ? doc.color : '#94a3b8'}
                        strokeWidth={1.45}
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: d(0.8 + idx * 0.4 + lineIdx * 0.25), duration: d(0.45) }}
                      />
                    ))}
                    <motion.path
                      d={`M${doc.x + 28} 80 V93 M${doc.x + 23} 88 L${doc.x + 28} 93 L${doc.x + 33} 88`}
                      fill="none"
                      stroke={doc.color}
                      strokeWidth={1.45}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      animate={isActivelyPaused ? undefined : { y: [0, 3, 0] }}
                      transition={{ delay: doc.bounceAt, duration: 0.7 }}
                    />
                  </motion.g>
                ))}
                <ChoreographedPointer
                  waypoints={[
                    { x: 24, y: 100 },
                    { x: 74, y: 60 },
                    { x: 150, y: 60 },
                    { x: 226, y: 60 },
                  ]}
                  clickAt={[1, 2, 3]}
                  duration={6.2}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 10. API & ENDPOINT: Cursor copies key, triggers request -> packet shoots & 200 OK blooms */}
            {activeScene.id === 'api-endpoint' && (
              <motion.svg
                key="scene-api-endpoint"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect x={36} y={18} width={228} height={96} rx={16} fill="none" stroke="#64748b" strokeWidth={1.3} />
                <rect x={50} y={32} width={152} height={22} rx={9} fill="none" stroke="#cbd5e1" strokeWidth={1.2} />
                <line x1={62} y1={43} x2={176} y2={43} stroke="#0f172a" strokeWidth={1.45} strokeLinecap="round" />

                {/* Run endpoint pill */}
                <rect x={210} y={32} width={40} height={22} rx={11} fill="none" stroke="#2563eb" strokeWidth={1.4} />

                {/* Packet traveling from button down into response box */}
                {!isActivelyPaused && (
                  <motion.circle
                    r={4}
                    fill="#2563eb"
                    initial={{ cx: 230, cy: 54, opacity: 0 }}
                    animate={{ cx: [230, 230, 74], cy: [54, 72, 72], opacity: [0, 1, 0] }}
                    transition={{ delay: 2.3, duration: 1.2, repeat: Infinity, repeatDelay: 1.8 }}
                  />
                )}

                <rect x={50} y={64} width={200} height={38} rx={10} fill="none" stroke="#10b981" strokeWidth={1.3} />
                <motion.circle
                  cx={66}
                  cy={83}
                  r={5}
                  fill="#10b981"
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.35, 1] }}
                  transition={{ delay: d(2.7), duration: d(0.45) }}
                />
                {[76, 89].map((y, idx) => (
                  <motion.line
                    key={y}
                    x1={80}
                    y1={y}
                    x2={idx === 0 ? 196 : 226}
                    y2={y}
                    stroke={idx === 0 ? '#0f172a' : '#64748b'}
                    strokeWidth={1.45}
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: d(2.9 + idx * 0.45), duration: d(0.65) }}
                  />
                ))}

                <ChoreographedPointer
                  waypoints={[
                    { x: 100, y: 110 },
                    { x: 186, y: 43 },
                    { x: 230, y: 43 },
                  ]}
                  clickAt={[1, 2]}
                  duration={4.2}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 11. STORE & SEARCH IA: Chat prompt animates -> bouncing dots -> matching card pops out */}
            {activeScene.id === 'store-search-ai' && (
              <motion.svg
                key="scene-store-search-ai"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {/* User chat prompt bubble sliding from right */}
                <motion.g
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: d(0.4), duration: d(0.55) }}
                >
                  <rect x={110} y={14} width={144} height={24} rx={12} fill="none" stroke="#2563eb" strokeWidth={1.35} />
                  <motion.line
                    x1={126}
                    y1={26}
                    x2={236}
                    y2={26}
                    stroke="#0f172a"
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ delay: d(0.8), duration: d(1.1) }}
                  />
                </motion.g>

                {/* Thinking dots pulsing */}
                {!isActivelyPaused &&
                  [56, 66, 76].map((dotX, idx) => (
                    <motion.circle
                      key={dotX}
                      cx={dotX}
                      cy={48}
                      r={2.5}
                      fill="#2563eb"
                      animate={{ y: [0, -4, 0], opacity: [0.35, 1, 0.35] }}
                      transition={{
                        delay: 1.9 + idx * 0.16,
                        duration: 0.75,
                        repeat: 2,
                      }}
                    />
                  ))}

                {/* Matched product card sliding up */}
                <motion.g
                  initial={{ opacity: 0, y: 18, scale: 0.92 }}
                  animate={
                    isActivelyPaused
                      ? { opacity: 1, y: 0, scale: 1 }
                      : { opacity: 1, y: [18, -3, 0], scale: 1 }
                  }
                  transition={{ delay: d(3.2), duration: d(0.75), ease: [0.22, 1, 0.36, 1] }}
                >
                  <rect x={46} y={62} width={208} height={54} rx={14} fill="none" stroke="#0f172a" strokeWidth={1.35} />
                  <rect x={58} y={71} width={36} height={36} rx={9} fill="none" stroke="#2563eb" strokeWidth={1.25} />
                  <LineProductGlyph kind="headphones" cx={76} cy={89} stroke="#2563eb" />
                  <line x1={106} y1={82} x2={212} y2={82} stroke="#0f172a" strokeWidth={1.55} strokeLinecap="round" />
                  <line x1={106} y1={96} x2={178} y2={96} stroke="#94a3b8" strokeWidth={1.35} strokeLinecap="round" />
                </motion.g>
              </motion.svg>
            )}

            {/* 12. IMAGE EDIT: Tap borderless product -> menu opens -> 5-color orb cycles -> glyph morphs! */}
            {activeScene.id === 'image-edit' && (
              <motion.svg
                key="scene-image-edit"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {(
                  [
                    { x: 56, y: 16, glyph: 'sneaker' as const },
                    { x: 108, y: 16, glyph: 'cup' as const },
                    { x: 56, y: 68, glyph: 'headphones' as const },
                    { x: 108, y: 68, glyph: 'camera' as const },
                  ] as const
                ).map((tile, idx) => (
                  <g key={idx}>
                    <rect
                      x={tile.x}
                      y={tile.y}
                      width={44}
                      height={44}
                      rx={11}
                      fill="none"
                      stroke={idx === 1 ? '#2563eb' : '#94a3b8'}
                      strokeWidth={idx === 1 ? 1.55 : 1.25}
                    />
                    {idx === 1 ? (
                      <>
                        {/* Old cup fades out once check completes; new camera fades in */}
                        <motion.g
                          initial={{ opacity: 1 }}
                          animate={{ opacity: isActivelyPaused ? 0 : 0 }}
                          transition={{ delay: d(6.4), duration: d(0.35) }}
                        >
                          <LineProductGlyph kind="cup" cx={tile.x + 22} cy={tile.y + 22} stroke="#64748b" />
                        </motion.g>
                        <motion.g
                          initial={{ opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: d(6.6), duration: d(0.45) }}
                        >
                          <LineProductGlyph kind="camera" cx={tile.x + 22} cy={tile.y + 22} stroke="#2563eb" />
                        </motion.g>
                      </>
                    ) : (
                      <LineProductGlyph kind={tile.glyph} cx={tile.x + 22} cy={tile.y + 22} stroke="#475569" />
                    )}
                  </g>
                ))}

                {/* Floating 2-option menu unfolding beside tile 2 */}
                <motion.g
                  initial={{ opacity: 0, scale: 0.85, x: -8 }}
                  animate={{
                    opacity: isActivelyPaused ? 0 : [0, 1, 1, 0],
                    scale: [0.85, 1, 1, 0.92],
                    x: 0,
                  }}
                  transition={{ delay: d(1.4), duration: d(2.6), times: [0, 0.2, 0.82, 1] }}
                >
                  <rect x={162} y={16} width={86} height={44} rx={12} fill="none" stroke="#0f172a" strokeWidth={1.3} />
                  <line x1={174} y1={31} x2={232} y2={31} stroke="#2563eb" strokeWidth={1.5} strokeLinecap="round" />
                  <line x1={174} y1={45} x2={220} y2={45} stroke="#64748b" strokeWidth={1.4} strokeLinecap="round" />
                </motion.g>

                {/* Live orbiting 5-color processing orb -> emerald check -> gentle vanish */}
                <motion.circle
                  cx={130}
                  cy={38}
                  r={7}
                  initial={{ fill: '#ef4444', scale: 0, opacity: 0 }}
                  animate={
                    isActivelyPaused
                      ? { fill: '#10b981', scale: 1, opacity: 1 }
                      : {
                          fill: [
                            '#ef4444',
                            '#eab308',
                            '#22c55e',
                            '#3b82f6',
                            '#f97316',
                            '#10b981',
                            '#10b981',
                          ],
                          scale: [0, 1.1, 1, 1, 1, 1.15, 0],
                          opacity: [0, 1, 1, 1, 1, 1, 0],
                        }
                  }
                  transition={{ delay: d(3.6), duration: d(4.2) }}
                />

                <ChoreographedPointer
                  waypoints={[
                    { x: 230, y: 100 },
                    { x: 130, y: 38 },
                    { x: 205, y: 31 },
                    { x: 130, y: 88 },
                  ]}
                  clickAt={[1, 2]}
                  duration={4.6}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 13. ACCOUNT MENU: Avatar tapped -> menu cascades open -> cursor sweeps options top to bottom */}
            {activeScene.id === 'account-menu' && (
              <motion.svg
                key="scene-account-menu"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <circle cx={238} cy={22} r={11} fill="none" stroke="#2563eb" strokeWidth={1.4} />
                <motion.rect
                  x={78}
                  y={14}
                  width={136}
                  height={104}
                  rx={16}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth={1.3}
                  initial={{ scaleY: 0.2, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ delay: d(1.1), duration: d(0.6), ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: '214px 14px' }}
                />
                {[0, 1, 2, 3, 4].map((row) => (
                  <motion.g
                    key={row}
                    initial={{ opacity: 0, x: 10 }}
                    animate={
                      isActivelyPaused
                        ? { opacity: 1, x: 0 }
                        : { opacity: 1, x: [10, 0, -2, 0] }
                    }
                    transition={{ delay: d(1.6 + row * 0.45), duration: d(0.5) }}
                  >
                    <circle
                      cx={96}
                      cy={32 + row * 17}
                      r={3.2}
                      fill={row === 0 ? '#2563eb' : '#94a3b8'}
                    />
                    <line
                      x1={108}
                      y1={32 + row * 17}
                      x2={192 - (row % 2) * 22}
                      y2={32 + row * 17}
                      stroke="#475569"
                      strokeWidth={1.45}
                      strokeLinecap="round"
                    />
                  </motion.g>
                ))}
                <ChoreographedPointer
                  waypoints={[
                    { x: 180, y: 95 },
                    { x: 238, y: 22 },
                    { x: 150, y: 32 },
                    { x: 150, y: 66 },
                    { x: 150, y: 100 },
                  ]}
                  clickAt={[1, 2]}
                  duration={6.0}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 14. NOTIFICATIONS: Unread blue dot -> tap item -> slides to detail -> ⋮ menu pins back unread */}
            {activeScene.id === 'notifications' && (
              <motion.svg
                key="scene-notifications"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect x={44} y={16} width={212} height={100} rx={16} fill="none" stroke="#64748b" strokeWidth={1.3} />
                {[36, 58, 80].map((y, idx) => (
                  <motion.g
                    key={y}
                    animate={
                      idx === 0 && !isActivelyPaused
                        ? { x: [0, 4, 0] }
                        : undefined
                    }
                    transition={{ delay: 2.2, duration: 0.6 }}
                  >
                    {idx === 0 && (
                      <motion.circle
                        cx={62}
                        cy={y}
                        r={4.5}
                        fill="#2563eb"
                        animate={
                          isActivelyPaused
                            ? { opacity: 1 }
                            : { scale: [1, 1.35, 1, 0, 1], opacity: [1, 1, 1, 0.25, 1] }
                        }
                        transition={{ delay: d(1.6), duration: d(4.2) }}
                      />
                    )}
                    <line
                      x1={76}
                      y1={y}
                      x2={212 - idx * 24}
                      y2={y}
                      stroke={idx === 0 ? '#0f172a' : '#94a3b8'}
                      strokeWidth={1.5}
                      strokeLinecap="round"
                    />
                    <circle cx={232} cy={y} r={1.5} fill="#64748b" />
                  </motion.g>
                ))}
                <ChoreographedPointer
                  waypoints={[
                    { x: 180, y: 110 },
                    { x: 130, y: 36 },
                    { x: 232, y: 36 },
                  ]}
                  clickAt={[1, 2]}
                  duration={5.2}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 15. GOOGLE ACCOUNT & ADVANCED SETTINGS: Profile glides left, 3 toggle switches animate sliding */}
            {activeScene.id === 'google-account-settings' && (
              <motion.svg
                key="scene-google-account-settings"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect x={32} y={18} width={104} height={96} rx={15} fill="none" stroke="#94a3b8" strokeWidth={1.3} />
                <circle cx={84} cy={46} r={15} fill="none" stroke="#2563eb" strokeWidth={1.4} />
                <line x1={54} y1={76} x2={114} y2={76} stroke="#0f172a" strokeWidth={1.5} strokeLinecap="round" />
                <line x1={62} y1={90} x2={106} y2={90} stroke="#cbd5e1" strokeWidth={1.35} strokeLinecap="round" />

                <rect x={150} y={18} width={118} height={96} rx={15} fill="none" stroke="#0f172a" strokeWidth={1.3} />
                {[40, 64, 88].map((y, idx) => (
                  <g key={y}>
                    <line x1={164} y1={y} x2={214} y2={y} stroke="#475569" strokeWidth={1.4} strokeLinecap="round" />
                    <rect x={224} y={y - 7} width={28} height={14} rx={7} fill="none" stroke="#94a3b8" strokeWidth={1.2} />
                    <motion.circle
                      cy={y}
                      r={4.5}
                      initial={{ cx: 231, fill: '#94a3b8' }}
                      animate={
                        isActivelyPaused
                          ? { cx: idx < 2 ? 245 : 231, fill: idx < 2 ? '#2563eb' : '#94a3b8' }
                          : { cx: [231, 245], fill: ['#94a3b8', '#2563eb'] }
                      }
                      transition={{ delay: d(1.6 + idx * 1.1), duration: d(0.5) }}
                    />
                  </g>
                ))}
                <ChoreographedPointer
                  waypoints={[
                    { x: 100, y: 110 },
                    { x: 238, y: 40 },
                    { x: 238, y: 64 },
                    { x: 238, y: 88 },
                  ]}
                  clickAt={[1, 2, 3]}
                  duration={5.2}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 16. SERVICES & ORG: Renames label, taps 3-dots on 2nd service, floating menu opens upward cleanly */}
            {activeScene.id === 'services-org' && (
              <motion.svg
                key="scene-services-org"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <circle cx={58} cy={24} r={11} fill="none" stroke="#0f172a" strokeWidth={1.35} />
                <motion.line
                  x1={76}
                  y1={24}
                  x2={158}
                  y2={24}
                  stroke="#0f172a"
                  strokeWidth={1.65}
                  strokeLinecap="round"
                  initial={{ pathLength: 0.45 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.5), duration: d(0.9) }}
                />
                {[44, 78].map((y, i) => (
                  <g key={y}>
                    <rect
                      x={46}
                      y={y}
                      width={208}
                      height={26}
                      rx={11}
                      fill="none"
                      stroke={i === 1 ? '#2563eb' : '#94a3b8'}
                      strokeWidth={1.3}
                    />
                    <line x1={60} y1={y + 13} x2={138} y2={y + 13} stroke="#0f172a" strokeWidth={1.4} strokeLinecap="round" />
                    <circle cx={232} cy={y + 13} r={1.6} fill="#64748b" />
                    <circle cx={238} cy={y + 13} r={1.6} fill="#64748b" />
                  </g>
                ))}
                {/* Floating menu opening cleanly upward above 2nd service without clipping */}
                <motion.g
                  initial={{ opacity: 0, scaleY: 0.3, y: 12 }}
                  animate={{ opacity: 1, scaleY: 1, y: 0 }}
                  transition={{ delay: d(2.6), duration: d(0.45), ease: [0.22, 1, 0.36, 1] }}
                >
                  <rect x={164} y={24} width={76} height={50} rx={11} fill="#ffffff" fillOpacity={0.9} stroke="#0f172a" strokeWidth={1.25} />
                  {[36, 48, 60].map((ly) => (
                    <line key={ly} x1={174} y1={ly} x2={224} y2={ly} stroke="#475569" strokeWidth={1.35} strokeLinecap="round" />
                  ))}
                </motion.g>
                <ChoreographedPointer
                  waypoints={[
                    { x: 110, y: 24 },
                    { x: 235, y: 91 },
                    { x: 198, y: 48 },
                  ]}
                  clickAt={[1, 2]}
                  duration={4.8}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 17. CONNECT SERVER: Bidirectional ping packets fly back & forth between local & own server */}
            {activeScene.id === 'connect-server' && (
              <motion.svg
                key="scene-connect-server"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect x={36} y={32} width={68} height={68} rx={14} fill="none" stroke="#0f172a" strokeWidth={1.35} />
                <line x1={50} y1={54} x2={90} y2={54} stroke="#64748b" strokeWidth={1.5} strokeLinecap="round" />
                <line x1={50} y1={72} x2={82} y2={72} stroke="#94a3b8" strokeWidth={1.5} strokeLinecap="round" />

                <motion.line
                  x1={112}
                  y1={56}
                  x2={188}
                  y2={56}
                  stroke="#93c5fd"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.5), duration: d(0.9) }}
                />
                <motion.line
                  x1={188}
                  y1={76}
                  x2={112}
                  y2={76}
                  stroke="#6ee7b7"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.9), duration: d(0.9) }}
                />

                {!isActivelyPaused && (
                  <>
                    <motion.circle
                      r={3.5}
                      fill="#2563eb"
                      animate={{ cx: [112, 188], opacity: [0, 1, 0] }}
                      cy={56}
                      transition={{ delay: 1.2, duration: 1.2, repeat: Infinity }}
                    />
                    <motion.circle
                      r={3.5}
                      fill="#10b981"
                      animate={{ cx: [188, 112], opacity: [0, 1, 0] }}
                      cy={76}
                      transition={{ delay: 1.8, duration: 1.2, repeat: Infinity }}
                    />
                  </>
                )}

                <rect x={196} y={32} width={68} height={68} rx={14} fill="none" stroke="#2563eb" strokeWidth={1.35} />
                <motion.path
                  d="M220 66 L227 73 L241 58"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(2.0), duration: d(0.6) }}
                />
              </motion.svg>
            )}

            {/* 18. LANGUAGE SWITCH: Rotating globe + cursor switches ES -> EN -> PT with bar morphs */}
            {activeScene.id === 'language-switch' && (
              <motion.svg
                key="scene-language-switch"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <circle cx={86} cy={66} r={32} fill="none" stroke="#2563eb" strokeWidth={1.4} />
                <motion.ellipse
                  cx={86}
                  cy={66}
                  ry={32}
                  fill="none"
                  stroke="#60a5fa"
                  strokeWidth={1.2}
                  animate={isActivelyPaused ? { rx: 14 } : { rx: [14, 24, 6, 14] }}
                  transition={{ duration: 4.0, repeat: isActivelyPaused ? 0 : Infinity, ease: 'easeInOut' }}
                />
                <line x1={54} y1={66} x2={118} y2={66} stroke="#60a5fa" strokeWidth={1.15} />

                {[
                  { y: 26, code: 'ES', activeAt: 0 },
                  { y: 55, code: 'EN', activeAt: 2.2 },
                  { y: 84, code: 'PT', activeAt: 4.4 },
                ].map((lang) => (
                  <motion.g key={lang.code}>
                    <motion.rect
                      x={146}
                      y={lang.y}
                      width={106}
                      height={22}
                      rx={11}
                      fill="none"
                      strokeWidth={1.4}
                      animate={
                        isActivelyPaused
                          ? { stroke: lang.code === 'ES' ? '#2563eb' : '#94a3b8' }
                          : {
                              stroke: ['#94a3b8', '#2563eb', '#94a3b8'],
                              scale: [1, 1.04, 1],
                            }
                      }
                      transition={{ delay: d(lang.activeAt), duration: d(2.0) }}
                    />
                    <text x={166} y={lang.y + 14.5} fontSize="10" fontWeight="600" fill="#0f172a">
                      {lang.code}
                    </text>
                    <line x1={194} y1={lang.y + 11} x2={236} y2={lang.y + 11} stroke="#cbd5e1" strokeWidth={1.5} strokeLinecap="round" />
                  </motion.g>
                ))}

                <ChoreographedPointer
                  waypoints={[
                    { x: 196, y: 37 },
                    { x: 196, y: 66 },
                    { x: 196, y: 95 },
                  ]}
                  clickAt={[0, 1, 2]}
                  duration={5.4}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 19. TRAFFIC ANALYTICS: Bars rise & curve draws dynamically as timeframe tabs switch */}
            {activeScene.id === 'traffic-analytics' && (
              <motion.svg
                key="scene-traffic-analytics"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {[56, 108, 160, 212].map((x, idx) => (
                  <rect
                    key={x}
                    x={x}
                    y={16}
                    width={40}
                    height={14}
                    rx={7}
                    fill="none"
                    stroke={idx === 1 ? '#2563eb' : '#94a3b8'}
                    strokeWidth={1.25}
                  />
                ))}

                {/* Animated rising telemetry bars */}
                {[
                  { x: 56, h: 24 },
                  { x: 86, h: 38 },
                  { x: 116, h: 30 },
                  { x: 146, h: 52 },
                  { x: 176, h: 44 },
                  { x: 206, h: 64 },
                  { x: 236, h: 58 },
                ].map((bar, idx) => (
                  <motion.rect
                    key={bar.x}
                    x={bar.x}
                    width={14}
                    rx={4}
                    fill="none"
                    stroke="#93c5fd"
                    strokeWidth={1.25}
                    initial={{ y: 112, height: 0 }}
                    animate={
                      isActivelyPaused
                        ? { y: 112 - bar.h, height: bar.h }
                        : {
                            y: [112, 112 - bar.h, 112 - bar.h * 0.72, 112 - bar.h],
                            height: [0, bar.h, bar.h * 0.72, bar.h],
                          }
                    }
                    transition={{ delay: d(0.4 + idx * 0.14), duration: d(4.5), ease: 'easeInOut' }}
                  />
                ))}

                {/* Smooth wave curve tracing over bars */}
                <motion.path
                  d="M52 96 Q90 88 122 68 T188 52 T248 36"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={2}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.8), duration: d(2.0), ease: [0.22, 1, 0.36, 1] }}
                />

                {!isActivelyPaused && (
                  <motion.circle
                    r={4.2}
                    fill="#2563eb"
                    animate={{
                      cx: [52, 122, 188, 248],
                      cy: [96, 68, 52, 36],
                      opacity: [0, 1, 1, 1],
                    }}
                    transition={{ delay: 0.9, duration: 2.2, repeat: Infinity, repeatDelay: 1.4 }}
                  />
                )}

                <ChoreographedPointer
                  waypoints={[
                    { x: 76, y: 23 },
                    { x: 128, y: 23 },
                    { x: 180, y: 23 },
                  ]}
                  clickAt={[1, 2]}
                  duration={4.6}
                  paused={isActivelyPaused}
                />
              </motion.svg>
            )}

            {/* 20. TRAFFIC SECURITY: Flood packets rush in from left -> shield locks -> bounces packets off! */}
            {activeScene.id === 'traffic-security' && (
              <motion.svg
                key="scene-traffic-security"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {/* Incoming burst packets deflected off shield wall */}
                {!isActivelyPaused &&
                  [46, 66, 86].map((py, idx) => (
                    <motion.circle
                      key={`atk-${py}`}
                      cy={py}
                      r={3.5}
                      fill="#f43f5e"
                      animate={{
                        cx: [28, 106, 82],
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        delay: idx * 0.35,
                        duration: 1.35,
                        repeat: Infinity,
                        repeatDelay: 0.5,
                      }}
                    />
                  ))}

                {/* Protective wave barrier pulsing */}
                {!isActivelyPaused && (
                  <motion.path
                    d="M112 30 Q100 66 112 102"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    animate={{ opacity: [0.25, 0.95, 0.25], x: [0, -5, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  />
                )}

                <motion.path
                  d="M156 26 L190 39 V64 C190 84 173 99 156 105 C139 99 122 84 122 64 V39 Z"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={1.65}
                  strokeLinejoin="round"
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: d(0.75) }}
                />
                <motion.path
                  d="M144 64 L153 73 L170 55"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.8), duration: d(0.55) }}
                />

                {/* Suspend / pause toggle indicator right */}
                <circle cx={236} cy={66} r={18} fill="none" stroke="#2563eb" strokeWidth={1.35} />
                <line x1={230} y1={58} x2={230} y2={74} stroke="#2563eb" strokeWidth={1.8} strokeLinecap="round" />
                <line x1={242} y1={58} x2={242} y2={74} stroke="#2563eb" strokeWidth={1.8} strokeLinecap="round" />
              </motion.svg>
            )}

            {/* 21. DOCS TRAFFIC & EDIT: Open book page flips & internal mini diagrams animate */}
            {activeScene.id === 'docs-traffic-edit' && (
              <motion.svg
                key="scene-docs-traffic-edit"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <rect x={46} y={20} width={96} height={92} rx={12} fill="none" stroke="#2563eb" strokeWidth={1.35} />
                <motion.path
                  d="M60 72 Q78 68 92 54 T128 42"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(0.5), duration: d(1.3) }}
                />
                <line x1={60} y1={90} x2={122} y2={90} stroke="#94a3b8" strokeWidth={1.4} strokeLinecap="round" />

                <rect x={158} y={20} width={96} height={92} rx={12} fill="none" stroke="#0f172a" strokeWidth={1.35} />
                <motion.circle
                  cx={206}
                  cy={56}
                  r={12}
                  fill="none"
                  strokeWidth={2}
                  animate={
                    isActivelyPaused
                      ? { stroke: '#10b981' }
                      : { stroke: ['#ef4444', '#eab308', '#22c55e', '#3b82f6', '#10b981'] }
                  }
                  transition={{ delay: d(1.4), duration: d(3.2), repeat: isActivelyPaused ? 0 : Infinity }}
                />
                <line x1={174} y1={88} x2={236} y2={88} stroke="#94a3b8" strokeWidth={1.4} strokeLinecap="round" />
              </motion.svg>
            )}

            {/* 22. DOCS POLICIES: Stacked doc sheets cascade cleanly while reading laser checks each */}
            {activeScene.id === 'docs-policies' && (
              <motion.svg
                key="scene-docs-policies"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <motion.g
                    key={i}
                    initial={{ opacity: 0, x: -24 }}
                    animate={
                      isActivelyPaused
                        ? { opacity: 1, x: 0 }
                        : { opacity: 1, x: [-24, 4, 0] }
                    }
                    transition={{ delay: d(0.45 + i * 0.65), duration: d(0.65) }}
                  >
                    <rect
                      x={60}
                      y={16 + i * 26}
                      width={180}
                      height={20}
                      rx={10}
                      fill="none"
                      stroke="#64748b"
                      strokeWidth={1.25}
                    />
                    <motion.circle
                      cx={75}
                      cy={26 + i * 26}
                      r={3.5}
                      fill="#10b981"
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1.35, 1] }}
                      transition={{ delay: d(1.1 + i * 0.7), duration: d(0.4) }}
                    />
                    <line
                      x1={88}
                      y1={26 + i * 26}
                      x2={212 - i * 16}
                      y2={26 + i * 26}
                      stroke="#0f172a"
                      strokeWidth={1.4}
                      strokeLinecap="round"
                    />
                  </motion.g>
                ))}
              </motion.svg>
            )}

            {/* 23. DOCS AGENCY & IP: Balanced scales oscillate gracefully while agency nodes link up */}
            {activeScene.id === 'docs-agency-ip' && (
              <motion.svg
                key="scene-docs-agency-ip"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: d(0.35) }}
              >
                <line x1={150} y1={22} x2={150} y2={98} stroke="#0f172a" strokeWidth={1.5} strokeLinecap="round" />
                <line x1={124} y1={98} x2={176} y2={98} stroke="#0f172a" strokeWidth={1.5} strokeLinecap="round" />
                <motion.g
                  animate={isActivelyPaused ? { rotate: 0 } : { rotate: [-9, 7, -3, 0] }}
                  transition={{ duration: d(3.6), ease: 'easeInOut' }}
                  style={{ transformOrigin: '150px 36px' }}
                >
                  <line x1={92} y1={36} x2={208} y2={36} stroke="#2563eb" strokeWidth={1.65} strokeLinecap="round" />
                  <path d="M92 36 L76 68 H108 Z" fill="none" stroke="#64748b" strokeWidth={1.3} strokeLinejoin="round" />
                  <path d="M208 36 L192 68 H224 Z" fill="none" stroke="#64748b" strokeWidth={1.3} strokeLinejoin="round" />
                </motion.g>
              </motion.svg>
            )}

            {/* 24. READY CYCLE: Orbiting workflow nodes spiral cleanly inward & bloom into luminous check */}
            {activeScene.id === 'ready-cycle' && (
              <motion.svg
                key="scene-ready-cycle"
                viewBox="0 0 300 132"
                className="w-full h-full max-w-[330px] overflow-visible"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: d(0.4) }}
              >
                {/* Converging glowing orbital dots */}
                {!isActivelyPaused &&
                  [0, 60, 120, 180, 240, 300].map((deg, idx) => {
                    const rad = (deg * Math.PI) / 180;
                    const startX = 150 + Math.cos(rad) * 58;
                    const startY = 66 + Math.sin(rad) * 44;
                    return (
                      <motion.circle
                        key={deg}
                        r={3}
                        fill={idx % 2 === 0 ? '#2563eb' : '#10b981'}
                        initial={{ cx: startX, cy: startY, opacity: 0 }}
                        animate={{ cx: 150, cy: 66, opacity: [0, 1, 0] }}
                        transition={{ delay: idx * 0.15, duration: 1.5, ease: 'easeIn' }}
                      />
                    );
                  })}

                <motion.circle
                  cx={150}
                  cy={66}
                  r={34}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth={1.55}
                  initial={{ pathLength: 0, scale: 0.7 }}
                  animate={{ pathLength: 1, scale: 1 }}
                  transition={{ delay: d(1.1), duration: d(1.0), ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.path
                  d="M135 66.5 L146 77 L166 54"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: d(1.7), duration: d(0.65) }}
                />
              </motion.svg>
            )}
          </AnimatePresence>
        </div>

        {/* Clean floating caption directly over background */}
        <div className="relative z-10 h-5 flex items-center justify-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={`tour-caption-${activeScene.id}`}
              initial={isActivelyPaused ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={isActivelyPaused ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: d(0.28) }}
              className="text-[12px] font-medium text-slate-700 text-center truncate px-2"
            >
              {activeScene.caption[langKey]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}
