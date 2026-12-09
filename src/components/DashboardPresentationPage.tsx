import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Layers, Paperclip, Plus, Send } from 'lucide-react';
import carElectricSedan from '../assets/images/car_electric_sedan_1795004872845.jpg';
import carLuxurySuv from '../assets/images/car_luxury_suv_1795004873558.jpg';
import catChair from '../assets/images/cat_chair_1794774388745.jpg';
import catHeadphones from '../assets/images/cat_headphones_1794774386382.jpg';
import catPlant from '../assets/images/cat_plant_1794774389702.jpg';
import catSunglasses from '../assets/images/cat_sunglasses_1794774388676.jpg';
import catWatch from '../assets/images/cat_watch_1794774386848.jpg';
import gamingKeyboardMate from '../assets/images/gaming_keyboard_mate_1795004873748.jpg';
import whiteCourtSneaker from '../assets/images/white_court_sneaker_1795003832742.jpg';
import whiteRunnerSneaker from '../assets/images/white_runner_sneaker_1795003832857.jpg';
import {
  InstagramLogoIcon,
  TelegramLogoIcon,
  WhatsAppLogoIcon,
} from './ChannelTestLogos';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

const WHATSAPP_WALLPAPER_URL =
  '/assets/aistudio/IMG_20261118_070436_08aaef60.jpg';

interface DashboardPresentationPageProps {
  isAuthenticated: boolean;
  onOpenAuth: () => void;
  onOpenWorkspace: () => void;
  onOpenPlans?: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
}

function MessengerLogoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id="botvex-messenger-grad"
          x1="16"
          y1="2"
          x2="16"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#00B2FF" />
          <stop offset="100%" stopColor="#006AFF" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="16" fill="url(#botvex-messenger-grad)" />
      <path
        d="M16 7.4C11.03 7.4 7 11.12 7 15.72C7 18.33 8.31 20.66 10.37 22.17V25.2L13.27 23.6C14.13 23.84 15.05 23.97 16 23.97C20.97 23.97 25 20.25 25 15.65C25 11.05 20.97 7.4 16 7.4Z"
        fill="white"
      />
      <path
        d="M10.8 18.1L14.35 12.48L17.15 15.32L21.12 12.48L17.52 18.08L14.77 15.26L10.8 18.1Z"
        fill="url(#botvex-messenger-grad)"
      />
    </svg>
  );
}

function DiscordLogoIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="16" cy="16" r="16" fill="#5865F2" />
      <path
        d="M21.95 11.18A12.9 12.9 0 0 0 18.73 10.18C18.59 10.43 18.43 10.76 18.32 11.03A12 12 0 0 0 13.68 11.03C13.57 10.76 13.41 10.43 13.27 10.18A12.9 12.9 0 0 0 10.05 11.18C8.01 14.23 7.46 17.2 7.73 20.13A13 13 0 0 0 11.68 22.13C12 21.7 12.28 21.24 12.52 20.76C12.06 20.59 11.62 20.38 11.2 20.13C11.31 20.05 11.42 19.96 11.52 19.88C14.07 21.06 16.84 21.06 19.36 19.88C19.47 19.96 19.58 20.05 19.68 20.13C19.26 20.38 18.82 20.59 18.36 20.76C18.6 21.24 18.88 21.7 19.2 22.13A12.95 12.95 0 0 0 23.15 20.13C23.47 16.73 22.6 13.79 21.95 11.18ZM13.38 18.33C12.61 18.33 11.98 17.62 11.98 16.76C11.98 15.89 12.6 15.18 13.38 15.18C14.17 15.18 14.8 15.9 14.78 16.76C14.78 17.62 14.17 18.33 13.38 18.33ZM18.62 18.33C17.85 18.33 17.22 17.62 17.22 16.76C17.22 15.89 17.84 15.18 18.62 15.18C19.41 15.18 20.03 15.9 20.02 16.76C20.02 17.62 19.41 18.33 18.62 18.33Z"
        fill="white"
      />
    </svg>
  );
}

interface MiniThumbProps {
  src: string;
  alt: string;
  title: string;
  price: string;
  dark?: boolean;
}

function MiniProductThumb({ src, alt, title, price, dark = false }: MiniThumbProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`rounded-lg overflow-hidden border ${
        dark
          ? 'bg-[#1E1F22] border-white/10'
          : 'bg-white border-slate-200/80'
      }`}
    >
      <div className="aspect-square w-full overflow-hidden bg-slate-100">
        {failed ? (
          <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-400">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      <div className="px-1.5 py-1">
        <p
          className={`text-[8.5px] font-semibold leading-tight truncate ${
            dark ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          {title}
        </p>
        <p
          className={`text-[8px] tabular-nums leading-tight ${
            dark ? 'text-[#949BA4]' : 'text-slate-500'
          }`}
        >
          {price}
        </p>
      </div>
    </div>
  );
}

type FanPlatformId =
  | 'whatsapp'
  | 'instagram'
  | 'telegram'
  | 'messenger'
  | 'discord';

interface FanCardSpec {
  id: FanPlatformId;
  label: string;
  storeName: string;
  subline: string;
  userPrompt: string;
  botIntro: string;
  inputPlaceholder: string;
  timestamp: string;
  desktopArcClass: string;
  mobileArcClass: string;
  items: [
    { src: string; alt: string; title: string; price: string },
    { src: string; alt: string; title: string; price: string },
  ];
}

const FAN_CARDS: FanCardSpec[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    storeName: 'Veloce Shoes',
    subline: 'WhatsApp Catalog',
    userPrompt: 'White sneakers?',
    botIntro: 'Two models ready in stock:',
    inputPlaceholder: 'Message',
    timestamp: '10:42',
    desktopArcClass: 'md:-rotate-[5deg] md:translate-y-5 md:z-10',
    mobileArcClass: 'max-md:-rotate-[2.5deg] max-md:translate-y-2',
    items: [
      {
        src: whiteCourtSneaker,
        alt: 'Minimalist white court sneaker',
        title: 'Court Low',
        price: '$118',
      },
      {
        src: whiteRunnerSneaker,
        alt: 'White athletic running sneaker',
        title: 'Aero Run',
        price: '$134',
      },
    ],
  },
  {
    id: 'instagram',
    label: 'Instagram',
    storeName: 'nua.studio',
    subline: 'Instagram DM',
    userPrompt: 'Watches & shades?',
    botIntro: 'Latest drops from our studio:',
    inputPlaceholder: 'Message...',
    timestamp: '14:18',
    desktopArcClass: 'md:-rotate-[2.5deg] md:translate-y-1.5 md:z-20',
    mobileArcClass: 'max-md:-rotate-[1deg] max-md:translate-y-0.5',
    items: [
      {
        src: catWatch,
        alt: 'Steel minimalist wristwatch',
        title: 'Chrono Steel',
        price: '$240',
      },
      {
        src: catSunglasses,
        alt: 'Dark acetate sunglasses',
        title: 'Solar Frame',
        price: '$145',
      },
    ],
  },
  {
    id: 'telegram',
    label: 'Telegram',
    storeName: 'Apex Motors',
    subline: 'Telegram Bot',
    userPrompt: 'Electric lineup?',
    botIntro: 'Available electric vehicles:',
    inputPlaceholder: 'Write a message...',
    timestamp: '11:05',
    desktopArcClass: 'md:rotate-0 md:-translate-y-2.5 md:z-30',
    mobileArcClass: 'max-md:rotate-0 max-md:-translate-y-1 max-md:z-20',
    items: [
      {
        src: carElectricSedan,
        alt: 'Electric touring sedan',
        title: 'Touring EV',
        price: '$48k',
      },
      {
        src: carLuxurySuv,
        alt: 'Luxury electric SUV',
        title: 'Apex SUV',
        price: '$62k',
      },
    ],
  },
  {
    id: 'messenger',
    label: 'Messenger',
    storeName: 'Casa Nórdica',
    subline: 'Messenger',
    userPrompt: 'Oak chairs?',
    botIntro: 'Ready for express delivery:',
    inputPlaceholder: 'Aa',
    timestamp: '16:20',
    desktopArcClass: 'md:rotate-[2.5deg] md:translate-y-1.5 md:z-20',
    mobileArcClass: 'max-md:rotate-[1deg] max-md:translate-y-0.5',
    items: [
      {
        src: catChair,
        alt: 'Nordic oak lounge chair',
        title: 'Oak Lounge',
        price: '$320',
      },
      {
        src: catPlant,
        alt: 'Ceramic studio planter',
        title: 'Clay Planter',
        price: '$48',
      },
    ],
  },
  {
    id: 'discord',
    label: 'Discord',
    storeName: '#catalog-bot',
    subline: 'Discord App',
    userPrompt: '/catalog studio gear',
    botIntro: 'BotVex · Indexed Match',
    inputPlaceholder: 'Message #catalog-bot',
    timestamp: '21:10',
    desktopArcClass: 'md:rotate-[5deg] md:translate-y-5 md:z-10',
    mobileArcClass: 'max-md:rotate-[2.5deg] max-md:translate-y-2',
    items: [
      {
        src: catHeadphones,
        alt: 'Wireless studio headphones',
        title: 'Studio ANC',
        price: '$290',
      },
      {
        src: gamingKeyboardMate,
        alt: 'Compact mechanical keyboard',
        title: 'Tactile 75%',
        price: '$165',
      },
    ],
  },
];

function PlatformLogo({ id }: { id: FanPlatformId }) {
  switch (id) {
    case 'whatsapp':
      return <WhatsAppLogoIcon className="w-5 h-5 shrink-0" />;
    case 'instagram':
      return <InstagramLogoIcon className="w-5 h-5 shrink-0" />;
    case 'telegram':
      return <TelegramLogoIcon className="w-5 h-5 shrink-0" />;
    case 'messenger':
      return <MessengerLogoIcon className="w-5 h-5 shrink-0" />;
    case 'discord':
      return <DiscordLogoIcon className="w-5 h-5 shrink-0" />;
  }
}

function StaticChatFanCard({
  card,
  index,
  reduceMotion,
}: {
  card: FanCardSpec;
  index: number;
  reduceMotion: boolean | null;
}) {
  const isDiscord = card.id === 'discord';
  const [waBgFailed, setWaBgFailed] = useState(false);

  const canvasClass = (() => {
    switch (card.id) {
      case 'whatsapp':
        return 'bg-[#EFEAE2]';
      case 'instagram':
        return 'bg-gradient-to-b from-[#FDF2F8]/55 via-white to-white';
      case 'telegram':
        return 'bg-gradient-to-br from-[#D7EAC8] via-[#C3DFCB] to-[#9FC8DE]';
      case 'messenger':
        return 'bg-gradient-to-b from-[#EFF6FF]/65 via-white to-white';
      case 'discord':
        return 'bg-[#313338]';
    }
  })();

  const userBubbleClass = (() => {
    switch (card.id) {
      case 'whatsapp':
        return 'self-end rounded-xl rounded-tr-xs bg-[#D9FDD3] text-[#111B21] shadow-[0_1px_1px_rgba(15,23,42,0.12)]';
      case 'instagram':
        return 'self-end rounded-2xl rounded-br-xs bg-gradient-to-br from-[#6D28D9] via-[#C026D3] to-[#EC4899] text-white';
      case 'telegram':
        return 'self-end rounded-xl rounded-br-xs bg-[#EEFFDE] text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.12)]';
      case 'messenger':
        return 'self-end rounded-2xl rounded-br-xs bg-[#0084FF] text-white';
      case 'discord':
        return 'self-stretch rounded-lg bg-[#383A40] border border-white/[0.06] text-[#DBDEE1]';
    }
  })();

  const botBubbleClass = (() => {
    switch (card.id) {
      case 'whatsapp':
        return 'rounded-xl rounded-tl-xs bg-white text-[#111B21] shadow-[0_1px_2px_rgba(15,23,42,0.12)]';
      case 'instagram':
        return 'rounded-2xl rounded-bl-xs bg-[#F3F4F6] text-slate-900 border border-slate-200/70';
      case 'telegram':
        return 'rounded-xl rounded-bl-xs bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.12)]';
      case 'messenger':
        return 'rounded-2xl rounded-bl-xs bg-[#F0F2F5] text-slate-900';
      case 'discord':
        return 'rounded-lg bg-[#2B2D31] border border-[#5865F2]/45 text-[#DBDEE1]';
    }
  })();

  return (
    <motion.div
      aria-label={`${card.label} visual catalog preview`}
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0 : 0.45,
        delay: reduceMotion ? 0 : index * 0.055,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`snap-center shrink-0 w-[160px] md:w-[132px] lg:w-[156px] min-[1200px]:w-[146px] xl:w-[154px] 2xl:w-[162px] h-[312px] md:h-[296px] lg:h-[318px] rounded-[22px] overflow-hidden flex flex-col select-none pointer-events-none transition-transform duration-300 ${
        isDiscord
          ? 'bg-[#2B2D31] ring-1 ring-slate-950/30 shadow-[0_22px_44px_-16px_rgba(15,23,42,0.38)]'
          : 'bg-white ring-1 ring-slate-900/[0.08] shadow-[0_20px_42px_-16px_rgba(15,23,42,0.22)]'
      } ${card.mobileArcClass} ${card.desktopArcClass}`}
    >
      {/* Platform Header */}
      <div
        className={`px-2.5 py-2 flex items-center gap-2 border-b shrink-0 ${
          isDiscord
            ? 'bg-[#2B2D31] border-[#1E1F22]'
            : 'bg-white border-slate-200/75'
        }`}
      >
        <PlatformLogo id={card.id} />
        <div className="min-w-0">
          <p
            className={`text-[10.5px] font-semibold leading-tight truncate ${
              isDiscord ? 'text-white' : 'text-slate-950'
            }`}
          >
            {card.storeName}
          </p>
          <p
            className={`text-[8.5px] leading-tight truncate ${
              isDiscord ? 'text-[#949BA4]' : 'text-slate-500'
            }`}
          >
            {card.subline}
          </p>
        </div>
      </div>

      {/* Emblematic Platform Chat Surface */}
      <div
        className={`relative flex-1 px-2 py-2.5 flex flex-col justify-between gap-2 overflow-hidden ${canvasClass}`}
      >
        {card.id === 'whatsapp' && !waBgFailed && (
          <img
            src={WHATSAPP_WALLPAPER_URL}
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            onError={() => setWaBgFailed(true)}
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-[0.34]"
          />
        )}

        <div className="relative z-10 flex flex-col gap-2">
          {/* Outgoing customer query */}
          <div className={`px-2.5 py-1.5 max-w-[92%] ${userBubbleClass}`}>
            <p className="text-[9.5px] font-medium leading-snug">
              {card.userPrompt}
            </p>
          </div>

          {/* Bot response + 2-card catalog grid */}
          <div className={`p-2 space-y-1.5 ${botBubbleClass}`}>
            <div className="flex items-center justify-between gap-1">
              <p
                className={`text-[9px] font-medium leading-tight truncate ${
                  isDiscord ? 'text-[#949CF7]' : 'text-slate-600'
                }`}
              >
                {card.botIntro}
              </p>
              <span
                className={`text-[7.5px] tabular-nums shrink-0 ${
                  isDiscord ? 'text-[#949BA4]' : 'text-slate-400'
                }`}
              >
                {card.timestamp}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <MiniProductThumb
                src={card.items[0].src}
                alt={card.items[0].alt}
                title={card.items[0].title}
                price={card.items[0].price}
                dark={isDiscord}
              />
              <MiniProductThumb
                src={card.items[1].src}
                alt={card.items[1].alt}
                title={card.items[1].title}
                price={card.items[1].price}
                dark={isDiscord}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Platform Bottom Input Composer */}
      <div
        className={`px-2 py-1.5 border-t shrink-0 ${
          isDiscord
            ? 'bg-[#313338] border-[#1E1F22]'
            : card.id === 'whatsapp'
              ? 'bg-[#F0F2F5] border-slate-200/70'
              : 'bg-white border-slate-200/75'
        }`}
      >
        <div
          className={`h-6 rounded-full px-2 flex items-center justify-between gap-1.5 ${
            isDiscord
              ? 'bg-[#383A40] text-[#949BA4]'
              : card.id === 'whatsapp'
                ? 'bg-white text-slate-400 border border-slate-200/70'
                : 'bg-[#F3F4F6] text-slate-400'
          }`}
        >
          <span className="inline-flex items-center gap-1 min-w-0">
            {card.id === 'telegram' ? (
              <Paperclip className="w-2.5 h-2.5 shrink-0 text-slate-400" aria-hidden="true" />
            ) : (
              <Plus
                className={`w-2.5 h-2.5 shrink-0 ${
                  card.id === 'messenger'
                    ? 'text-[#0084FF]'
                    : isDiscord
                      ? 'text-[#B5BAC1]'
                      : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
            )}
            <span className="text-[8.5px] truncate">{card.inputPlaceholder}</span>
          </span>
          <Send
            className={`w-2.5 h-2.5 shrink-0 ${
              card.id === 'telegram'
                ? 'text-[#2AABEE]'
                : card.id === 'messenger'
                  ? 'text-[#0084FF]'
                  : card.id === 'whatsapp'
                    ? 'text-[#25D366]'
                    : card.id === 'instagram'
                      ? 'text-[#DD2A7B]'
                      : 'text-[#5865F2]'
            }`}
            aria-hidden="true"
          />
        </div>
      </div>
    </motion.div>
  );
}

export function DashboardPresentationPage({
  isAuthenticated,
  onOpenAuth,
  onOpenWorkspace,
  onOpenDocumentation,
}: DashboardPresentationPageProps) {
  const shouldReduceMotion = useReducedMotion();

  const handlePrimaryStart = () => {
    if (isAuthenticated) {
      onOpenWorkspace();
    } else {
      onOpenAuth();
    }
  };

  return (
    <div
      className="relative min-h-dvh w-full overflow-x-hidden bg-[#f4fbf7] text-slate-900 flex flex-col"
      style={{
        backgroundColor: '#f4fbf7',
        backgroundImage:
          'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
      }}
    >
      {/* Top Bar — Brand left, Privacy + Terms + compact Get Started right */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-[#f8fcfa]/75 border-b border-slate-900/[0.06]">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2.5 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={onOpenWorkspace}
            aria-label="Open BotVex API workspace"
            className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md py-1"
          >
            <SearchLinkLogo onDarkBackground={false} size="sm" />
          </button>

          {/* Zone 2: Clean single-line legal navigation */}
          <nav
            aria-label="Legal navigation"
            className="flex items-center gap-3 sm:gap-7 text-[12.5px] sm:text-[13.5px] font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onOpenDocumentation('privacy')}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onOpenDocumentation('terms')}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Terms
            </button>
          </nav>

          {/* Zone 3: Small "Get Started" CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="px-3.5 py-1.5 min-h-[34px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[12px] sm:text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* First Screen Stage — Balanced Hero Copy + 5 Fanned Chat Cards */}
      <main className="relative z-10 flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 lg:py-12 flex items-center">
        <section
          aria-labelledby="dashboard-hero-title"
          className="w-full grid grid-cols-1 min-[1200px]:grid-cols-12 items-center gap-10 min-[1200px]:gap-8"
        >
          {/* Left Column: Core Idea of the Platform */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="min-[1200px]:col-span-4 space-y-6 max-w-xl"
          >
            <div className="space-y-4">
              <p className="text-[12.5px] font-medium text-slate-500">
                BotVex API by Search Link Core
              </p>

              <h1
                id="dashboard-hero-title"
                className="text-[clamp(2.15rem,3.4vw,3.1rem)] font-semibold tracking-[-0.03em] leading-[1.06] text-slate-950 [text-wrap:balance]"
              >
                One visual catalog API for every messaging channel.
              </h1>

              <p className="text-[15px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[44ch]">
                Turn any store link or product batch into structured, fast-loading
                catalogs stored in WebP. Connect one REST endpoint so automated
                bots deliver real product cards inside WhatsApp, Instagram,
                Telegram, Messenger, and Discord.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_26px_-10px_rgba(15,23,42,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
              >
                <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenWorkspace}
                className="inline-flex items-center gap-1.5 py-2 text-[13.5px] font-medium text-slate-700 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Try URL extractor</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <p className="text-[12px] text-slate-500">
              REST JSON endpoints · WebP asset optimization · Multi-agent AI indexing
            </p>
          </motion.div>

          {/* Right Column: 5 Fanned Static Channel Chat Cards */}
          <div className="min-[1200px]:col-span-8 w-full">
            <div className="-mx-4 px-4 md:mx-0 md:px-0">
              <div
                aria-label="Supported messaging platforms visual showcase"
                className="flex flex-nowrap items-center justify-start md:justify-center gap-3 md:gap-2.5 xl:gap-3 overflow-x-auto md:overflow-visible px-2 pt-5 pb-8 md:py-8 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {FAN_CARDS.map((card, index) => (
                  <StaticChatFanCard
                    key={card.id}
                    card={card}
                    index={index}
                    reduceMotion={shouldReduceMotion}
                  />
                ))}
              </div>
            </div>

            <p className="mt-1 text-center min-[1200px]:text-right text-[11.5px] text-slate-500">
              WhatsApp · Instagram · Telegram · Messenger · Discord
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
