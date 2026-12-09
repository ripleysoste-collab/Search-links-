import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  FileCode2,
  Layers,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import desktopDesertBg from '../assets/images/bg_desert_desktop_1794853953945.jpg';
import heroStudioImg from '../assets/images/dashboard_hero_studio_1796853240087.jpg';
import catalogFlatlayImg from '../assets/images/dashboard_catalog_flatlay_1796853240701.jpg';
import channelDeviceImg from '../assets/images/dashboard_channel_device_1796853241314.jpg';
import sampleSneakerImg from '../assets/images/white_court_sneaker_1795003832742.jpg';
import sampleSerumImg from '../assets/images/skincare_serum_glass_1795004874985.jpg';
import sampleChairImg from '../assets/images/office_ergonomic_chair_1795004874135.jpg';
import sampleSedanImg from '../assets/images/car_electric_sedan_1795004872845.jpg';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

interface DashboardPresentationPageProps {
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onOpenWorkspace: () => void;
  onOpenPlans: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
}

interface EditorialImageProps {
  src: string;
  alt: string;
  title: string;
  eager?: boolean;
  className?: string;
}

function EditorialImage({
  src,
  alt,
  title,
  eager = false,
  className = '',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-emerald-50/60 text-slate-600 p-6 text-center ${className}`}
      >
        <Layers className="w-7 h-7 text-slate-400 mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-800">{title}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding={eager ? 'sync' : 'async'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const CAPABILITIES_LIST = [
  {
    index: '01.',
    title: 'Direct Storefront & Batch Extraction',
    body: 'Paste any storefront URL or drop image batches. Search Link isolates product frames, filters duplicates, and queues clean assets in seconds.',
  },
  {
    index: '02.',
    title: 'Client-Side WebP Compression & R2 Delivery',
    body: 'Every image is compressed to lightweight WebP before upload and stored on Cloudflare R2 with permanent high-speed public URLs.',
  },
  {
    index: '03.',
    title: 'Multi-Agent Vision & Catalog Indexing',
    body: 'Three coordinated AI agents structure product titles, categories, subcategories, and descriptions into production JSON and OpenAPI specs.',
  },
  {
    index: '04.',
    title: 'Endpoint Governance & Traffic Protection',
    body: 'Control API keys, per-minute and daily request thresholds, anomaly filters, and instant endpoint suspension from one workspace.',
  },
] as const;

const CURATED_SAMPLES = [
  {
    id: 'sneaker',
    name: 'Minimalist Court Sneaker',
    taxonomy: 'Footwear · Low-Top',
    meta: 'WebP 42 KB · Indexed',
    image: sampleSneakerImg,
    alt: 'Studio photograph of a minimalist white court leather sneaker',
  },
  {
    id: 'serum',
    name: 'Botanical Repair Serum',
    taxonomy: 'Skincare · Treatments',
    meta: 'WebP 38 KB · Indexed',
    image: sampleSerumImg,
    alt: 'Amber glass dropper bottle of botanical skincare facial serum',
  },
  {
    id: 'chair',
    name: 'Ergonomic Studio Task Chair',
    taxonomy: 'Workspace · Seating',
    meta: 'WebP 51 KB · Indexed',
    image: sampleChairImg,
    alt: 'Modern ergonomic studio task chair in neutral gray upholstery',
  },
  {
    id: 'sedan',
    name: 'Electric Touring Sedan',
    taxonomy: 'Mobility · Electric Vehicles',
    meta: 'WebP 64 KB · Indexed',
    image: sampleSedanImg,
    alt: 'Sleek electric touring sedan in minimalist architectural light',
  },
] as const;

const TOP_DOCS_MENU: Array<{ id: LegalDocId; label: string; summary: string }> = [
  {
    id: 'implementation-guide',
    label: 'Implementation Guide',
    summary: 'Connect endpoints to n8n, Make, ManyChat, and custom bots.',
  },
  {
    id: 'catalog-extraction',
    label: 'Catalog Extraction & R2',
    summary: 'How URL extraction, WebP optimization, and storage operate.',
  },
  {
    id: 'traffic',
    label: 'Traffic & Rate Limits',
    summary: 'Configure per-minute caps, anomaly shields, and endpoint freeze.',
  },
  {
    id: 'image-edit',
    label: 'AI Image Editing',
    summary: 'Background replacement, studio lighting, and quota rules.',
  },
  {
    id: 'subscriptions',
    label: 'Plans & Quotas',
    summary: 'Free, Plus, Plus Max, Pro, and Pro Max service allocations.',
  },
  {
    id: 'company',
    label: 'About Search Link Core',
    summary: 'Platform architecture, governance, and official credits.',
  },
];

const FOOTER_DOC_GROUPS: Array<{
  heading: string;
  links: Array<{ id: LegalDocId; label: string }>;
}> = [
  {
    heading: 'Documentation',
    links: [
      { id: 'implementation-guide', label: 'Implementation Guide' },
      { id: 'catalog-extraction', label: 'Catalog Extraction & R2' },
      { id: 'traffic', label: 'Traffic & Security Docs' },
      { id: 'image-edit', label: 'AI Image Editing Docs' },
      { id: 'subscriptions', label: 'Subscriptions & Quotas' },
      { id: 'agency', label: 'Agency Mode' },
      { id: 'agency-guide', label: 'Agency Implementation Guide' },
    ],
  },
  {
    heading: 'Legal & Governance',
    links: [
      { id: 'company', label: 'Search Link Core' },
      { id: 'privacy', label: 'Privacy Policy' },
      { id: 'terms', label: 'Terms & Conditions' },
      { id: 'content', label: 'Content Policy' },
      { id: 'cookies', label: 'Cookie Policy' },
      { id: 'liability', label: 'Intellectual Property & Liability' },
      { id: 'agency-liability', label: 'Agency Mode Liability' },
    ],
  },
];

const SAMPLE_API_JSON = `{
  "service": "atelier-nord-catalog",
  "status": "active",
  "total": 4,
  "products": [
    {
      "id": "prd_01J9XK2M",
      "name": "Minimalist Court Sneaker",
      "category": "Footwear",
      "subcategory": "Low-Top",
      "image_url": "https://cdn.botvexapi.com/court-sneaker.webp"
    }
  ]
}`;

export function DashboardPresentationPage({
  isAuthenticated,
  onOpenAuth,
  onOpenWorkspace,
  onOpenPlans,
  onOpenDocumentation,
}: DashboardPresentationPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const [isDocsMenuOpen, setIsDocsMenuOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const docsDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        docsDropdownRef.current &&
        !docsDropdownRef.current.contains(event.target as Node)
      ) {
        setIsDocsMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDocsMenuOpen(false);
        setIsMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const revealInitial = shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 26 };
  const revealWhileInView = shouldReduceMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0 };
  const revealTransition = {
    duration: shouldReduceMotion ? 0 : 0.6,
    ease: [0.22, 1, 0.36, 1] as const,
  };
  const viewportConfig = { once: true, amount: 0.16 } as const;

  const scrollToSection = (id: string) => {
    setIsMobileNavOpen(false);
    setIsDocsMenuOpen(false);
    if (typeof document === 'undefined') return;
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  };

  const handlePrimaryStart = () => {
    setIsMobileNavOpen(false);
    setIsDocsMenuOpen(false);
    if (isAuthenticated) {
      onOpenWorkspace();
    } else {
      onOpenAuth();
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#f4fbf7] lg:bg-[#0e1013] text-slate-900">
      {/* Mobile-only unified mint ambient backdrop matching Home */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      {/* Desktop-only AI-generated daytime desert background matching Home */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 hidden lg:block overflow-hidden bg-[#0e1013]"
      >
        <img
          src={desktopDesertBg}
          alt=""
          decoding="sync"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/28" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/30 to-black/60" />
      </div>

      {/* Top Navigation Bar — 3-zone contract */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-white/80 lg:bg-black/35 border-b border-slate-900/[0.07] lg:border-white/15">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 lg:focus-visible:ring-white rounded-md"
            aria-label="Open BotVex API workspace"
          >
            <SearchLinkLogo onDarkBackground="desktop" size="md" />
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary sections"
            className="hidden lg:flex items-center gap-7 text-[13.5px] font-medium text-white/90"
          >
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('workflow')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Architecture
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('channels')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Channels
            </button>
            <button
              type="button"
              onClick={onOpenPlans}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Plans
            </button>

            <div className="relative" ref={docsDropdownRef}>
              <button
                type="button"
                onClick={() => setIsDocsMenuOpen((prev) => !prev)}
                aria-expanded={isDocsMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-1 hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
              >
                <span>Documentation</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isDocsMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {isDocsMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 mt-3 w-[340px] rounded-2xl bg-white border border-slate-200/90 shadow-[0_24px_56px_-16px_rgba(15,23,42,0.28)] p-2 text-slate-900"
                  >
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-[12px] font-semibold text-slate-900">
                        Platform Documentation
                      </p>
                      <p className="text-[11.5px] text-slate-500">
                        Implementation guides, API rules, and quotas.
                      </p>
                    </div>
                    <div className="py-1 space-y-0.5">
                      {TOP_DOCS_MENU.map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsDocsMenuOpen(false);
                            onOpenDocumentation(doc.id);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer flex items-start justify-between gap-2 group"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-slate-900 group-hover:text-blue-600 transition-colors">
                              {doc.label}
                            </p>
                            <p className="text-[11.5px] text-slate-500 leading-snug line-clamp-1">
                              {doc.summary}
                            </p>
                          </div>
                          <ArrowUpRight
                            className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="px-4 py-2 min-h-[38px] rounded-full text-[13px] font-semibold bg-slate-950 text-white hover:bg-slate-800 lg:bg-white lg:text-slate-950 lg:hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 lg:focus-visible:ring-white"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileNavOpen((prev) => !prev)}
              aria-expanded={isMobileNavOpen}
              aria-label="Toggle navigation menu"
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-900/5 transition-colors cursor-pointer"
            >
              {isMobileNavOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Clean collapsible mobile menu */}
        <AnimatePresence>
          {isMobileNavOpen && (
            <motion.div
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="lg:hidden border-t border-slate-900/[0.07] bg-white/95 backdrop-blur-xl px-4 py-3 space-y-1"
            >
              <button
                type="button"
                onClick={() => scrollToSection('capabilities')}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Capabilities
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('workflow')}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Architecture
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('channels')}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Channels
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileNavOpen(false);
                  onOpenPlans();
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Plans
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('documentation')}
                className="w-full text-left px-3 py-2.5 rounded-xl text-[14px] font-medium text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                Documentation & Credits
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 lg:pt-14 pb-16 space-y-16 lg:space-y-24">
        {/* 1. HERO SPLIT SECTION — Text + Studio Image side-by-side on desktop */}
        <section
          aria-labelledby="dashboard-hero-title"
          className="rounded-3xl bg-white/88 lg:bg-white/95 backdrop-blur-xl border border-slate-200/85 lg:border-white/90 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.16)] lg:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.48)] overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Hero Left Copy */}
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8"
            >
              <div className="space-y-5">
                <p className="text-[12.5px] font-medium text-slate-500 tracking-tight">
                  BotVex API by Search Link Core · Visual Catalog Engine
                </p>

                <h1
                  id="dashboard-hero-title"
                  className="text-[clamp(2.25rem,3.8vw,3.5rem)] font-semibold tracking-[-0.03em] leading-[1.06] text-slate-950 [text-wrap:balance]"
                >
                  Turn raw store URLs into visual product APIs.
                </h1>

                <p className="text-[15.5px] sm:text-[16px] leading-[1.65] text-slate-600 max-w-[54ch]">
                  Extract storefront catalogs, compress product photography into
                  lightweight WebP on Cloudflare R2, and index structured items with
                  three coordinated AI vision agents ready for live bots and
                  applications.
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handlePrimaryStart}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_28px_-10px_rgba(15,23,42,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
                  >
                    <span>
                      {isAuthenticated ? 'Go to Extractor' : 'Create Free Account'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-1.5 text-[14px] font-medium text-slate-700 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Try live URL extractor</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-[12.5px] text-slate-500">
                  Instant REST endpoints · OpenAPI 3.0 & PDF exports · Supabase & R2
                  backed
                </p>
              </div>
            </motion.div>

            {/* Hero Right Visual */}
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[500px] bg-slate-100"
            >
              <EditorialImage
                src={heroStudioImg}
                eager
                title="BotVex Studio Visual Indexing"
                alt="Architectural studio desk with laptop displaying a structured visual product grid against a sunlit desert backdrop"
                className="w-full h-full lg:h-full object-cover"
              />
            </motion.div>
          </div>
        </section>

        {/* Proof Metrics Row (placed outside hero split per layout rules) */}
        <motion.section
          aria-label="Platform capabilities overview"
          initial={revealInitial}
          whileInView={revealWhileInView}
          viewport={viewportConfig}
          transition={revealTransition}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5"
        >
          {[
            {
              value: 'Up to 74%',
              label: 'Lighter WebP product assets',
              detail: 'In-browser compression before R2 upload',
            },
            {
              value: '3 Agents',
              label: 'Coordinated vision & mapping',
              detail: 'Clean titles, categories & descriptions',
            },
            {
              value: '< 180 ms',
              label: 'Edge REST catalog delivery',
              detail: 'Scoped Bearer keys & JSON responses',
            },
            {
              value: '5 Tiers',
              label: 'Built-in traffic governance',
              detail: 'Rate limits, security filters & instant pause',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white/88 lg:bg-white/94 backdrop-blur-xl border border-slate-200/80 lg:border-white/85 px-5 py-4.5 shadow-[0_12px_30px_-14px_rgba(15,23,42,0.12)] lg:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)]"
            >
              <p className="text-[22px] sm:text-[26px] font-semibold tracking-tight text-slate-950 tabular-nums">
                {stat.value}
              </p>
              <p className="mt-1 text-[13.5px] font-medium text-slate-800">
                {stat.label}
              </p>
              <p className="mt-0.5 text-[12px] text-slate-500 leading-snug">
                {stat.detail}
              </p>
            </div>
          ))}
        </motion.section>

        {/* 2. CAPABILITIES SPLIT — Scroll-loaded flatlay image left + Editorial 01-04 list right */}
        <motion.section
          id="capabilities"
          aria-labelledby="capabilities-heading"
          initial={revealInitial}
          whileInView={revealWhileInView}
          viewport={viewportConfig}
          transition={revealTransition}
          className="rounded-3xl bg-white/88 lg:bg-white/95 backdrop-blur-xl border border-slate-200/85 lg:border-white/90 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.14)] lg:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Image Left on Desktop */}
            <div className="lg:col-span-5 relative min-h-[260px] sm:min-h-[340px] bg-stone-100 order-2 lg:order-1">
              <EditorialImage
                src={catalogFlatlayImg}
                title="Multi-category Retail Catalog"
                alt="Minimalist luxury sneaker, glass skincare dropper bottle, wireless headphones, and leather wallet arranged on pale limestone"
                className="w-full h-full lg:h-full object-cover"
              />
            </div>

            {/* Text Right on Desktop */}
            <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 space-y-8 order-1 lg:order-2">
              <div className="space-y-2.5">
                <p className="text-[12.5px] font-medium text-slate-500">
                  Core Pipeline · From Raw URL to Production Endpoint
                </p>
                <h2
                  id="capabilities-heading"
                  className="text-[clamp(1.65rem,2.8vw,2.35rem)] font-semibold tracking-tight leading-[1.15] text-slate-950 [text-wrap:balance]"
                >
                  Every step calibrated for speed, accuracy, and cost control.
                </h2>
              </div>

              <div className="divide-y divide-slate-200/80">
                {CAPABILITIES_LIST.map((item) => (
                  <div
                    key={item.index}
                    className="py-4 first:pt-0 last:pb-0 flex items-start gap-4"
                  >
                    <span className="text-[13px] font-semibold text-blue-600 tabular-nums shrink-0 pt-0.5">
                      {item.index}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <h3 className="text-[15.5px] font-semibold text-slate-950 tracking-tight">
                        {item.title}
                      </h3>
                      <p className="text-[14px] text-slate-600 leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* 3. ARCHITECTURE SPLIT — API JSON Left + Visual Curated Catalog Right */}
        <motion.section
          id="workflow"
          aria-labelledby="workflow-heading"
          initial={revealInitial}
          whileInView={revealWhileInView}
          viewport={viewportConfig}
          transition={revealTransition}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
        >
          {/* Left Side: Developer Output & OpenAPI */}
          <div className="lg:col-span-5 rounded-3xl bg-white/88 lg:bg-white/95 backdrop-blur-xl border border-slate-200/85 lg:border-white/90 p-6 sm:p-8 lg:p-10 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.14)] lg:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-[12.5px] font-medium text-slate-500">
                Structured Outputs · JSON & OpenAPI 3.0
              </p>
              <h2
                id="workflow-heading"
                className="text-[clamp(1.5rem,2.4vw,2rem)] font-semibold tracking-tight leading-[1.18] text-slate-950 [text-wrap:balance]"
              >
                Clean schemas ready for n8n, Make, and custom agents.
              </h2>
              <p className="text-[14px] text-slate-600 leading-relaxed">
                Every mapped service generates a scoped Bearer API key, clean public
                slug, downloadable OpenAPI ZIP bundle, and PDF catalog sheet.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950 text-slate-100 p-4 sm:p-5 overflow-x-auto border border-slate-800">
              <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-800/90 text-[11.5px] text-slate-400">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span>GET /api/v1/services/atelier-nord-catalog</span>
                </span>
                <span className="font-mono tabular-nums text-emerald-400">200 OK</span>
              </div>
              <pre className="text-[12px] leading-relaxed font-mono text-slate-200 tabular-nums whitespace-pre">
                {SAMPLE_API_JSON}
              </pre>
            </div>

            <div>
              <button
                type="button"
                onClick={() => onOpenDocumentation('implementation-guide')}
                className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Read Implementation Guide</span>
              </button>
            </div>
          </div>

          {/* Right Side: Lazy-loaded 2x2 Visual Product Showcase */}
          <div className="lg:col-span-7 rounded-3xl bg-white/88 lg:bg-white/95 backdrop-blur-xl border border-slate-200/85 lg:border-white/90 p-6 sm:p-8 lg:p-10 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.14)] lg:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[17px] font-semibold text-slate-950 tracking-tight">
                Indexed Visual Catalog Preview
              </h3>
              <span className="text-[12.5px] text-slate-500">
                Normalized categories · R2 hosted assets
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CURATED_SAMPLES.map((sample) => (
                <div
                  key={sample.id}
                  className="group rounded-2xl border border-slate-200/85 bg-white overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <EditorialImage
                      src={sample.image}
                      title={sample.name}
                      alt={sample.alt}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="text-[14px] font-semibold text-slate-950 truncate">
                      {sample.name}
                    </p>
                    <p className="text-[12px] text-slate-500 truncate">
                      {sample.taxonomy}
                    </p>
                    <p className="text-[11.5px] text-slate-400 tabular-nums">
                      {sample.meta}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* 4. CHANNELS & CONVERSION SPLIT — BotVex AI Live Web & Telegram + Next Channels */}
        <motion.section
          id="channels"
          aria-labelledby="channels-heading"
          initial={revealInitial}
          whileInView={revealWhileInView}
          viewport={viewportConfig}
          transition={revealTransition}
          className="rounded-3xl bg-white/88 lg:bg-white/95 backdrop-blur-xl border border-slate-200/85 lg:border-white/90 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.14)] lg:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)] overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-7">
              <div className="space-y-4">
                <p className="text-[12.5px] font-medium text-slate-500">
                  BotVex AI · Instant Multi-Channel Testing
                </p>
                <h2
                  id="channels-heading"
                  className="text-[clamp(1.65rem,2.8vw,2.35rem)] font-semibold tracking-tight leading-[1.15] text-slate-950 [text-wrap:balance]"
                >
                  Test your catalog live on Web and Telegram before shipping.
                </h2>
                <p className="text-[15px] text-slate-600 leading-relaxed max-w-[54ch]">
                  Every service includes an integrated BotVex AI playground that
                  automatically detects visitor language and returns real product
                  photos. Generate a secure deep-link to test your catalog straight inside
                  Telegram—with WhatsApp and Discord channels coming next.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200/80">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-950 font-semibold text-[14px]">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>IP-Aware AI Replies</span>
                  </div>
                  <p className="text-[13px] text-slate-600 leading-relaxed">
                    Keep your platform workspace in English while BotVex AI answers
                    end customers in their regional language.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-slate-950 font-semibold text-[14px]">
                    <Layers className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Persistent Cloud Sessions</span>
                  </div>
                  <p className="text-[13px] text-slate-600 leading-relaxed">
                    Scoped session links and atomic daily AI quotas backed by Supabase
                    row-level security.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handlePrimaryStart}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isAuthenticated ? 'Open Workspace' : 'Sign Up Free'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenPlans}
                  className="px-5 py-2.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Compare Plans
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[260px] sm:min-h-[340px] bg-stone-100">
              <EditorialImage
                src={channelDeviceImg}
                title="Mobile Catalog Delivery"
                alt="Titanium smartphone resting on a pale limestone block under soft daylight studio lighting"
                className="w-full h-full lg:h-full object-cover"
              />
            </div>
          </div>
        </motion.section>

        {/* 5. DOCUMENTATION DIRECTORY & ARCHITECTURAL CREDITS FOOTER */}
        <motion.footer
          id="documentation"
          aria-labelledby="footer-credits-heading"
          initial={revealInitial}
          whileInView={revealWhileInView}
          viewport={viewportConfig}
          transition={revealTransition}
          className="rounded-3xl bg-white/92 lg:bg-white/96 backdrop-blur-xl border border-slate-200/85 lg:border-white/90 p-6 sm:p-10 lg:p-12 shadow-[0_24px_60px_-22px_rgba(15,23,42,0.14)] lg:shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 pb-8 border-b border-slate-200/85">
            {/* Brand Summary */}
            <div className="md:col-span-4 space-y-3">
              <SearchLinkLogo monochrome={false} size="sm" />
              <h2
                id="footer-credits-heading"
                className="text-[14.5px] font-semibold text-slate-950"
              >
                BotVex API by Search Link Core
              </h2>
              <p className="text-[13px] text-slate-600 leading-relaxed max-w-[34ch]">
                Visual catalog extraction, WebP edge storage, and multi-agent AI
                indexing engineered for high-reliability commerce automation.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenWorkspace}
                  className="text-[13px] font-medium text-blue-600 hover:text-blue-700 hover:underline underline-offset-4 cursor-pointer"
                >
                  Launch Workspace →
                </button>
              </div>
            </div>

            {/* Documentation & Legal Columns */}
            {FOOTER_DOC_GROUPS.map((group) => (
              <div key={group.heading} className="md:col-span-4 space-y-3">
                <h3 className="text-[13px] font-semibold text-slate-950 tracking-tight">
                  {group.heading}
                </h3>
                <ul className="space-y-2">
                  {group.links.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onOpenDocumentation(item.id)}
                        className="text-left text-[13.5px] text-slate-600 hover:text-slate-950 hover:underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        {item.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom Credits Line */}
          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12.5px] text-slate-500">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-slate-800">
                © 2026 Search Link Core
              </span>
              <span aria-hidden="true">·</span>
              <span>BotVex API Platform</span>
              <span aria-hidden="true">·</span>
              <span>All rights reserved</span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Built with Multi-Agent Vision</span>
              <span aria-hidden="true">·</span>
              <span>Cloudflare R2 & Supabase Infrastructure</span>
            </div>
          </div>
        </motion.footer>
      </main>
    </div>
  );
}
