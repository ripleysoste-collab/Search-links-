import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import {
  Aperture,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronDown,
  FileCode2,
  Globe,
  Layers,
  Paperclip,
  Play,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import carElectricSedan from '../assets/images/car_electric_sedan_1795004872845.webp';
import carLuxurySuv from '../assets/images/car_luxury_suv_1795004873558.webp';
import catBurger from '../assets/images/cat_burger_1794774386629.webp';
import catChair from '../assets/images/cat_chair_1794774388745.webp';
import catHeadphones from '../assets/images/cat_headphones_1794774386382.webp';
import catMug from '../assets/images/cat_mug_1794774389939.webp';
import catPerfume from '../assets/images/cat_perfume_1794774388613.webp';
import catPizza from '../assets/images/cat_pizza_1794774388665.webp';
import catPlant from '../assets/images/cat_plant_1794774389702.webp';
import catSunglasses from '../assets/images/cat_sunglasses_1794774388676.webp';
import catWatch from '../assets/images/cat_watch_1794774386848.webp';
import ff01Cheeseburger from '../assets/images/ff_01_cheeseburger.webp';
import ff02PepperoniPizza from '../assets/images/ff_02_pepperoni_pizza.webp';
import ff03FrenchFries from '../assets/images/ff_03_french_fries.webp';
import ff04HotDog from '../assets/images/ff_04_hot_dog.webp';
import ff05FriedChicken from '../assets/images/ff_05_fried_chicken.webp';
import ff06BuffaloWings from '../assets/images/ff_06_buffalo_wings.webp';
import ff07OnionRings from '../assets/images/ff_07_onion_rings.webp';
import ff08StreetTacos from '../assets/images/ff_08_street_tacos.webp';
import ff09ChickenBurrito from '../assets/images/ff_09_chicken_burrito.webp';
import ff10ChickenQuesadilla from '../assets/images/ff_10_chicken_quesadilla.webp';
import ff11ChickenWrap from '../assets/images/ff_11_chicken_wrap.webp';
import ff12ClubSandwich from '../assets/images/ff_12_club_sandwich.webp';
import ff13SubSandwich from '../assets/images/ff_13_sub_sandwich.webp';
import ff14ChocolateShake from '../assets/images/ff_14_chocolate_shake.webp';
import ff15GlazedDonut from '../assets/images/ff_15_glazed_donut.webp';
import gamingKeyboardMate from '../assets/images/gaming_keyboard_mate_1795004873748.webp';
import officeErgonomicChair from '../assets/images/office_ergonomic_chair_1795004874135.webp';
import prodBotanicalCandle from '../assets/images/prod_botanical_candle_1796855017746.webp';
import prodCeramicLamp from '../assets/images/prod_ceramic_lamp_1796855015961.webp';
import prodEspressoBag from '../assets/images/prod_espresso_bag_1796855017155.webp';
import prodGoldChronograph from '../assets/images/prod_gold_chronograph_1796855461805.webp';
import prodLeatherTote from '../assets/images/prod_leather_tote_1796855016650.webp';
import prodLinenBackpack from '../assets/images/prod_linen_backpack_1796855461478.webp';
import prodMatchaTin from '../assets/images/prod_matcha_tin_1796855460857.webp';
import prodOliveOilBottle from '../assets/images/prod_olive_oil_bottle_1796855462261.webp';
import prodSculpturalVase from '../assets/images/prod_sculptural_vase_1796855461591.webp';
import prodVintageCamera from '../assets/images/prod_vintage_camera_1796855017258.webp';
import prodVinylTurntable from '../assets/images/prod_vinyl_turntable_1796855460901.webp';
import skincareSerumGlass from '../assets/images/skincare_serum_glass_1795004874985.webp';
import whiteCourtSneaker from '../assets/images/white_court_sneaker_1795003832742.webp';
import whiteRunnerSneaker from '../assets/images/white_runner_sneaker_1795003832857.webp';
import whatsappWallpaperSubtle from '../assets/images/whatsapp_wallpaper_subtle.webp';
import {
  InstagramLogoIcon,
  MakeLogoIcon,
  N8nLogoIcon,
  TelegramLogoIcon,
  WhatsAppLogoIcon,
} from './ChannelTestLogos';
import { PLANS_PATH, getCanonicalLegalDocPath } from '../lib/appRoutes';
import { resolveApiUrl } from '../lib/apiConfig';
import { useI18n, type SupportedLocale } from '../lib/i18n';
import {
  MOBILE_PRESENTATION_COPY,
  type MobilePresentationCopy,
} from '../lib/mobilePresentationI18n';
import {
  DESKTOP_PRESENTATION_COPY,
  type DesktopPresentationCopy,
} from '../lib/desktopPresentationI18n';
import type { LegalDocId } from './LegalDocumentPage';
import { SearchLinkLogo } from './SearchLinkLogo';

const WHATSAPP_WALLPAPER_URL = whatsappWallpaperSubtle;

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
            width={120}
            height={120}
            loading="eager"
            decoding="async"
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
            dark ? 'text-[#B5BAC1]' : 'text-slate-600'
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
    storeName: 'Terracotta Coffee',
    subline: 'WhatsApp Catalog',
    userPrompt: 'Specialty beans & mugs?',
    botIntro: 'Freshly roasted in stock:',
    inputPlaceholder: 'Message',
    timestamp: '10:42',
    desktopArcClass: 'md:-rotate-[5deg] md:translate-y-5 md:z-10',
    mobileArcClass: '',
    items: [
      {
        src: prodEspressoBag,
        alt: 'Matte terracotta specialty coffee bean bag',
        title: 'Ethiopia Guji',
        price: '$22',
      },
      {
        src: catMug,
        alt: 'Handcrafted ceramic stoneware coffee mug',
        title: 'Stoneware Mug',
        price: '$28',
      },
    ],
  },
  {
    id: 'instagram',
    label: 'Instagram',
    storeName: 'maison.sol',
    subline: 'Instagram DM',
    userPrompt: 'Botanical gift picks?',
    botIntro: 'Studio favorites ready today:',
    inputPlaceholder: 'Message...',
    timestamp: '14:18',
    desktopArcClass: 'md:-rotate-[2.5deg] md:translate-y-1.5 md:z-20',
    mobileArcClass: '',
    items: [
      {
        src: skincareSerumGlass,
        alt: 'Amber glass botanical facial serum',
        title: 'Repair Serum',
        price: '$64',
      },
      {
        src: prodBotanicalCandle,
        alt: 'Amber apothecary scented candle with brass lid',
        title: 'Santal Candle',
        price: '$46',
      },
    ],
  },
  {
    id: 'telegram',
    label: 'Telegram',
    storeName: 'Kino Carry',
    subline: 'Telegram Bot',
    userPrompt: 'Weekend travel gear?',
    botIntro: 'Curated carry editions:',
    inputPlaceholder: 'Write a message...',
    timestamp: '11:05',
    desktopArcClass: 'md:rotate-0 md:-translate-y-2.5 md:z-30',
    mobileArcClass: '',
    items: [
      {
        src: prodLeatherTote,
        alt: 'Full-grain cognac leather minimalist tote bag',
        title: 'Cognac Tote',
        price: '$310',
      },
      {
        src: prodVintageCamera,
        alt: 'Silver and black 35mm rangefinder camera',
        title: 'Rangefinder M3',
        price: '$1,280',
      },
    ],
  },
  {
    id: 'messenger',
    label: 'Messenger',
    storeName: 'Forma Living',
    subline: 'Messenger',
    userPrompt: 'Desk lamp & seating?',
    botIntro: 'Ready for express dispatch:',
    inputPlaceholder: 'Aa',
    timestamp: '16:20',
    desktopArcClass: 'md:rotate-[2.5deg] md:translate-y-1.5 md:z-20',
    mobileArcClass: '',
    items: [
      {
        src: prodCeramicLamp,
        alt: 'Cream ceramic mushroom table lamp on stone',
        title: 'Cream Lamp',
        price: '$195',
      },
      {
        src: officeErgonomicChair,
        alt: 'Ergonomic neutral studio task chair',
        title: 'Studio Chair',
        price: '$440',
      },
    ],
  },
  {
    id: 'discord',
    label: 'Discord',
    storeName: '#crave-order',
    subline: 'Discord App',
    userPrompt: '/menu burger & shake',
    botIntro: 'BotVex · Kitchen Match',
    inputPlaceholder: 'Message #crave-order',
    timestamp: '21:10',
    desktopArcClass: 'md:rotate-[5deg] md:translate-y-5 md:z-10',
    mobileArcClass: '',
    items: [
      {
        src: ff01Cheeseburger,
        alt: 'Double smash cheeseburger on toasted brioche',
        title: 'Brioche Melt',
        price: '$14',
      },
      {
        src: ff14ChocolateShake,
        alt: 'Dark chocolate milkshake in tall glass',
        title: 'Cocoa Shake',
        price: '$8',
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

function StaticChatFanCard({ card }: { card: FanCardSpec }) {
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
        return 'self-end rounded-2xl rounded-br-xs bg-[#7E22CE] bg-gradient-to-br from-[#5B21B6] via-[#9D174D] to-[#BE185D] text-white';
      case 'telegram':
        return 'self-end rounded-xl rounded-br-xs bg-[#EEFFDE] text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.12)]';
      case 'messenger':
        return 'self-end rounded-2xl rounded-br-xs bg-[#0062CC] text-white';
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
    <div
      role="group"
      aria-label={`${card.label} visual catalog preview`}
      className={`shrink-0 w-[160px] md:w-[132px] lg:w-[156px] min-[1200px]:w-[146px] xl:w-[154px] 2xl:w-[162px] h-[312px] md:h-[296px] lg:h-[318px] rounded-[22px] select-none pointer-events-none ${
        isDiscord
          ? 'bg-[#2B2D31] border border-slate-950/35 shadow-[0_6px_16px_rgba(15,23,42,0.14)] md:shadow-[0_18px_36px_-10px_rgba(15,23,42,0.32)]'
          : 'bg-white border border-slate-900/[0.08] shadow-[0_6px_16px_rgba(15,23,42,0.06)] md:shadow-[0_16px_32px_-10px_rgba(15,23,42,0.16)]'
      } ${card.mobileArcClass} ${card.desktopArcClass}`}
    >
      <div className="w-full h-full rounded-[21px] overflow-hidden flex flex-col">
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
              isDiscord ? 'text-[#B5BAC1]' : 'text-slate-600'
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
            width={160}
            height={280}
            loading="eager"
            decoding="async"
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
                  isDiscord ? 'text-[#B5BAC1]' : 'text-slate-600'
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
              ? 'bg-[#383A40] text-[#B5BAC1]'
              : card.id === 'whatsapp'
                ? 'bg-white text-slate-600 border border-slate-200/70'
                : 'bg-[#F3F4F6] text-slate-600'
          }`}
        >
          <span className="inline-flex items-center gap-1 min-w-0">
            {card.id === 'telegram' ? (
              <Paperclip className="w-2.5 h-2.5 shrink-0 text-slate-600" aria-hidden="true" />
            ) : (
              <Plus
                className={`w-2.5 h-2.5 shrink-0 ${
                  card.id === 'messenger'
                    ? 'text-[#0062CC]'
                    : isDiscord
                      ? 'text-[#B5BAC1]'
                      : 'text-slate-600'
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
      </div>
    </div>
  );
}

// 42 verified studio product assets shared across cloud emission & automated URL search grid
const ALL_PRODUCT_ASSETS: Array<{ src: string; alt: string }> = [
  { src: prodEspressoBag, alt: 'Artisan specialty coffee bag' },
  { src: prodVinylTurntable, alt: 'Walnut and brushed aluminum vinyl turntable' },
  { src: whiteCourtSneaker, alt: 'White court leather sneaker' },
  { src: prodLeatherTote, alt: 'Cognac full-grain leather tote' },
  { src: prodMatchaTin, alt: 'Ceramic matcha tea bowl and steel canister' },
  { src: skincareSerumGlass, alt: 'Botanical facial serum bottle' },
  { src: ff08StreetTacos, alt: 'Artisan street tacos platter' },
  { src: prodCeramicLamp, alt: 'Sculptural cream ceramic lamp' },
  { src: prodLinenBackpack, alt: 'Slate canvas and leather commuter backpack' },
  { src: carElectricSedan, alt: 'Electric touring sedan' },
  { src: catHeadphones, alt: 'Wireless studio headphones' },
  { src: prodBotanicalCandle, alt: 'Amber glass scented candle' },
  { src: prodSculpturalVase, alt: 'Fluted terracotta ceramic vase' },
  { src: catWatch, alt: 'Minimalist steel chronograph watch' },
  { src: ff01Cheeseburger, alt: 'Brioche smash cheeseburger' },
  { src: prodVintageCamera, alt: 'Classic 35mm rangefinder camera' },
  { src: prodOliveOilBottle, alt: 'Dark glass extra virgin olive oil bottle' },
  { src: catChair, alt: 'Minimalist Nordic lounge chair' },
  { src: prodGoldChronograph, alt: 'Champagne gold mechanical wristwatch' },
  { src: whiteRunnerSneaker, alt: 'White running sneaker' },
  { src: ff15GlazedDonut, alt: 'Artisan glazed donut' },
  { src: catPerfume, alt: 'Glass botanical fragrance bottle' },
  { src: gamingKeyboardMate, alt: 'Compact mechanical keyboard' },
  { src: catSunglasses, alt: 'Dark acetate frame sunglasses' },
  { src: ff02PepperoniPizza, alt: 'Stone-baked pepperoni pizza' },
  { src: officeErgonomicChair, alt: 'Ergonomic studio task chair' },
  { src: carLuxurySuv, alt: 'Luxury electric SUV' },
  { src: catMug, alt: 'Ceramic stoneware coffee mug' },
  { src: ff14ChocolateShake, alt: 'Rich cocoa milkshake' },
  { src: catPlant, alt: 'Indoor studio plant in ceramic pot' },
  { src: ff05FriedChicken, alt: 'Crispy seasoned fried chicken' },
  { src: catBurger, alt: 'Signature gourmet burger' },
  { src: ff09ChickenBurrito, alt: 'Grilled wrapped burrito' },
  { src: catPizza, alt: 'Artisan wood-fired pizza' },
  { src: ff03FrenchFries, alt: 'Golden seasoned french fries' },
  { src: ff12ClubSandwich, alt: 'Toasted artisan club sandwich' },
  { src: ff06BuffaloWings, alt: 'Glazed buffalo wings' },
  { src: ff10ChickenQuesadilla, alt: 'Crisp folded quesadilla' },
  { src: ff04HotDog, alt: 'Classic gourmet hot dog' },
  { src: ff07OnionRings, alt: 'Crispy golden onion rings' },
  { src: ff11ChickenWrap, alt: 'Fresh grilled artisan wrap' },
  { src: ff13SubSandwich, alt: 'Baked hero sub sandwich' },
];

interface CloudStreamParticle {
  id: string;
  src: string;
  alt: string;
  yOffsetPx: number;
  durationSec: number;
  delaySec: number;
  rotateDeg: number;
  scale: number;
  staticPos: number;
}

const LANE_Y_OFFSETS = [-176, -92, 0, 92, 176];
const LANE_DURATIONS = [8.6, 7.4, 9.2, 7.9, 8.8];
const LANE_ROTATIONS = [-5, 3.5, -2.5, 4.5, -4];

const CLOUD_STREAM_PARTICLES: CloudStreamParticle[] = ALL_PRODUCT_ASSETS.map(
  (img, idx) => {
    const lane = idx % LANE_Y_OFFSETS.length;
    const slotInLane = Math.floor(idx / LANE_Y_OFFSETS.length);
    const itemsInLane = Math.ceil(
      ALL_PRODUCT_ASSETS.length / LANE_Y_OFFSETS.length,
    );
    const durationSec = LANE_DURATIONS[lane];
    const phase = (slotInLane + lane * 0.21) / itemsInLane;
    const delaySec = -Number((phase * durationSec).toFixed(2));
    const jitterY = ((idx % 3) - 1) * 14;
    const scale = 0.88 + (idx % 4) * 0.06;

    return {
      id: `cloud-thumb-${idx}`,
      src: img.src,
      alt: img.alt,
      yOffsetPx: LANE_Y_OFFSETS[lane] + jitterY,
      durationSec,
      delaySec,
      rotateDeg: LANE_ROTATIONS[lane] + (idx % 2 === 0 ? 1.5 : -1.5),
      scale,
      staticPos: 0.12 + ((idx * 17) % 74) / 100,
    };
  },
);

function CloudStreamTile({ particle }: { particle: CloudStreamParticle }) {
  const [failed, setFailed] = useState(false);

  const customVars = {
    '--emit-y': `${particle.yOffsetPx}px`,
    '--emit-dur': `${particle.durationSec}s`,
    '--emit-delay': `${particle.delaySec}s`,
    '--emit-rot': `${particle.rotateDeg}deg`,
    '--emit-scale': String(particle.scale),
    '--static-pos': String(particle.staticPos),
  } as CSSProperties;

  return (
    <div
      style={customVars}
      className="botvex-cloud-stream-item pointer-events-none select-none absolute left-0 top-1/2 -mt-6 sm:-mt-7 w-11 h-11 sm:w-14 sm:h-14 lg:w-[60px] lg:h-[60px] rounded-xl bg-slate-100 p-0.5 shadow-[0_12px_26px_-8px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/[0.08] overflow-hidden"
    >
      {failed ? (
        <div className="w-full h-full rounded-[10px] bg-emerald-50 flex items-center justify-center text-emerald-600">
          <Layers className="w-4 h-4" aria-hidden="true" />
        </div>
      ) : (
        <img
          src={particle.src}
          alt={particle.alt}
          width={60}
          height={60}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full rounded-[10px] object-cover"
        />
      )}
    </div>
  );
}

function CloudConsumptionSection({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: DesktopPresentationCopy['cloud'];
}) {
  const cloudSectionRef = useRef<HTMLElement | null>(null);
  const isCloudInView = useInView(cloudSectionRef, { amount: 0.04 });

  return (
    <motion.section
      ref={cloudSectionRef}
      id="cloud-stream"
      aria-labelledby="cloud-stream-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`cv-auto relative w-full py-10 sm:py-14 lg:py-16 ${
        isCloudInView ? '' : 'botvex-cloud-stream-paused'
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <div className="max-w-2xl space-y-2.5">
          <h2
            id="cloud-stream-heading"
            className="text-[clamp(1.75rem,3vw,2.65rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
          >
            {copy.title}
          </h2>
          <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-slate-600 max-w-[54ch]">
            {copy.desc}
          </p>
        </div>
      </div>

      {/* Large Open Background Cloud Emission Stage */}
      <div
        role="group"
        aria-label="Continuous cloud ingestion and real product miniature stream animation"
        className="relative w-full max-w-[1440px] mx-auto h-[400px] sm:h-[470px] lg:h-[540px] overflow-hidden [--emit-x:260px] sm:[--emit-x:500px] md:[--emit-x:660px] lg:[--emit-x:840px] xl:[--emit-x:1020px] [--emit-spread:0.7] sm:[--emit-spread:0.86] lg:[--emit-spread:1]"
        style={{
          maskImage:
            'linear-gradient(to right, black 0%, black 86%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to right, black 0%, black 86%, transparent 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute left-2 sm:left-8 lg:left-14 top-1/2 -translate-y-1/2 w-[220px] h-[220px] sm:w-[320px] sm:h-[320px] lg:w-[400px] lg:h-[400px] rounded-full bg-emerald-400/18 blur-3xl z-0"
        />

        <svg
          viewBox="0 0 1200 500"
          fill="none"
          aria-hidden="true"
          preserveAspectRatio="none"
          className="pointer-events-none select-none absolute inset-0 w-full h-full z-10 opacity-55"
        >
          <path
            d="M250 250 C440 220, 680 95, 1180 68"
            stroke="#10b981"
            strokeOpacity="0.24"
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
          <path
            d="M250 250 C460 232, 700 165, 1180 154"
            stroke="#0f172a"
            strokeOpacity="0.12"
            strokeWidth="1.15"
            strokeDasharray="3 6"
          />
          <path
            d="M250 250 L1180 250"
            stroke="#10b981"
            strokeOpacity="0.28"
            strokeWidth="1.3"
            strokeDasharray="4 6"
          />
          <path
            d="M250 250 C460 268, 700 335, 1180 346"
            stroke="#0f172a"
            strokeOpacity="0.12"
            strokeWidth="1.15"
            strokeDasharray="3 6"
          />
          <path
            d="M250 250 C440 280, 680 405, 1180 432"
            stroke="#10b981"
            strokeOpacity="0.24"
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
        </svg>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[118px] sm:left-[182px] md:left-[215px] lg:left-[265px] xl:left-[305px] top-0 bottom-0 right-0 z-20"
        >
          {CLOUD_STREAM_PARTICLES.map((particle) => (
            <CloudStreamTile key={particle.id} particle={particle} />
          ))}
        </div>

        <div className="pointer-events-none select-none absolute left-1 sm:left-6 lg:left-12 xl:left-16 top-1/2 -translate-y-1/2 z-30">
          <motion.div
            animate={
              reduceMotion || !isCloudInView
                ? undefined
                : {
                    scale: [1, 1.028, 1],
                  }
            }
            transition={
              reduceMotion || !isCloudInView
                ? undefined
                : {
                    duration: 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className="relative w-[178px] sm:w-[258px] md:w-[300px] lg:w-[355px] xl:w-[395px] will-change-transform"
          >
            {!reduceMotion && isCloudInView && (
              <motion.div
                aria-hidden="true"
                animate={{
                  scale: [0.92, 1.08, 0.92],
                  opacity: [0.18, 0.45, 0.18],
                }}
                transition={{
                  duration: 3.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute inset-4 rounded-full border border-emerald-500/35 blur-[1px]"
              />
            )}

            <svg
              viewBox="0 0 260 175"
              fill="none"
              aria-hidden="true"
              className="w-full h-auto drop-shadow-[0_24px_48px_rgba(15,23,42,0.12)]"
            >
              <defs>
                <linearGradient
                  id="botvex-big-cloud-fill"
                  x1="36"
                  y1="26"
                  x2="225"
                  y2="145"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="55%" stopColor="#f8fafc" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#f1f5f9" stopOpacity="0.92" />
                </linearGradient>
              </defs>

              <path
                d="M94 134 H64 C41 134 25 117.5 25 96 C25 76.5 39 60.2 58.2 56.8 C64.2 32.1 86.5 14 113.2 14 C137.8 14 159 29.2 166.7 51 C172.6 48.1 179.3 46.5 186.5 46.5 C212 46.5 232.2 66.1 232.2 90.8 C244.1 94.6 252.2 105.7 252.2 118.8 C252.2 128.2 244.5 134 233.8 134 H174 H94 Z"
                fill="url(#botvex-big-cloud-fill)"
              />

              <path
                d="M72 114 C54 114 42 101 42 85 C42 71 52 59.4 66 57 C71.5 38.5 89 25.5 109.5 25.5 C129.5 25.5 146.2 36.8 153 53 C158.2 50.2 164.2 48.7 170.5 48.7 C190.5 48.7 206.5 64 206.5 83.2 C219.8 85.4 228.8 95.3 228.8 107.4 C228.8 120.4 217.8 130.5 203.2 130.5"
                stroke="#10b981"
                strokeOpacity="0.45"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M94 134 H64 C41 134 25 117.5 25 96 C25 76.5 39 60.2 58.2 56.8 C64.2 32.1 86.5 14 113.2 14 C137.8 14 159 29.2 166.7 51 C172.6 48.1 179.3 46.5 186.5 46.5 C212 46.5 232.2 66.1 232.2 90.8 C244.1 94.6 252.2 105.7 252.2 118.8 C252.2 128.2 244.5 134 233.8 134 H174"
                stroke="#0f172a"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <path
                d="M103 134 Q134 128 165 134"
                stroke="#0f172a"
                strokeOpacity="0.28"
                strokeWidth="1.4"
                strokeDasharray="3.5 4.5"
                strokeLinecap="round"
              />

              <path
                d="M106 30.5 C115 27.6 125.5 29.2 133.5 34.2"
                stroke="#0f172a"
                strokeOpacity="0.2"
                strokeWidth="1.3"
                strokeLinecap="round"
              />

              <line
                x1="108"
                y1="141"
                x2="115"
                y2="165"
                stroke="#0f172a"
                strokeOpacity="0.16"
                strokeWidth="1.25"
                strokeDasharray="2.5 4"
                strokeLinecap="round"
              />
              <line
                x1="134"
                y1="138"
                x2="134"
                y2="168"
                stroke="#10b981"
                strokeOpacity="0.38"
                strokeWidth="1.4"
                strokeDasharray="2.5 4"
                strokeLinecap="round"
              />
              <line
                x1="160"
                y1="141"
                x2="153"
                y2="165"
                stroke="#0f172a"
                strokeOpacity="0.16"
                strokeWidth="1.25"
                strokeDasharray="2.5 4"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
        </div>
      </div>
    </motion.section>
  );
}

interface SearchCycleConfig {
  url: string;
  items: Array<{ src: string; alt: string }>;
}

const SEARCH_CYCLES: SearchCycleConfig[] = [
  {
    url: 'https://mystore.town.com',
    items: [
      ALL_PRODUCT_ASSETS[0],
      ALL_PRODUCT_ASSETS[1],
      ALL_PRODUCT_ASSETS[2],
      ALL_PRODUCT_ASSETS[3],
      ALL_PRODUCT_ASSETS[4],
      ALL_PRODUCT_ASSETS[5],
      ALL_PRODUCT_ASSETS[7],
      ALL_PRODUCT_ASSETS[8],
      ALL_PRODUCT_ASSETS[10],
      ALL_PRODUCT_ASSETS[11],
      ALL_PRODUCT_ASSETS[12],
      ALL_PRODUCT_ASSETS[13],
      ALL_PRODUCT_ASSETS[15],
      ALL_PRODUCT_ASSETS[16],
      ALL_PRODUCT_ASSETS[17],
      ALL_PRODUCT_ASSETS[18],
      ALL_PRODUCT_ASSETS[19],
      ALL_PRODUCT_ASSETS[21],
      ALL_PRODUCT_ASSETS[22],
      ALL_PRODUCT_ASSETS[23],
    ],
  },
  {
    url: 'https://atelier-nord.store/catalog',
    items: [
      ALL_PRODUCT_ASSETS[9],
      ALL_PRODUCT_ASSETS[26],
      ALL_PRODUCT_ASSETS[25],
      ALL_PRODUCT_ASSETS[17],
      ALL_PRODUCT_ASSETS[7],
      ALL_PRODUCT_ASSETS[12],
      ALL_PRODUCT_ASSETS[1],
      ALL_PRODUCT_ASSETS[15],
      ALL_PRODUCT_ASSETS[3],
      ALL_PRODUCT_ASSETS[8],
      ALL_PRODUCT_ASSETS[18],
      ALL_PRODUCT_ASSETS[13],
      ALL_PRODUCT_ASSETS[10],
      ALL_PRODUCT_ASSETS[22],
      ALL_PRODUCT_ASSETS[27],
      ALL_PRODUCT_ASSETS[29],
      ALL_PRODUCT_ASSETS[11],
      ALL_PRODUCT_ASSETS[5],
      ALL_PRODUCT_ASSETS[21],
      ALL_PRODUCT_ASSETS[23],
    ],
  },
  {
    url: 'https://crave-kitchen.town.com',
    items: [
      ALL_PRODUCT_ASSETS[14],
      ALL_PRODUCT_ASSETS[6],
      ALL_PRODUCT_ASSETS[20],
      ALL_PRODUCT_ASSETS[24],
      ALL_PRODUCT_ASSETS[28],
      ALL_PRODUCT_ASSETS[30],
      ALL_PRODUCT_ASSETS[31],
      ALL_PRODUCT_ASSETS[32],
      ALL_PRODUCT_ASSETS[33],
      ALL_PRODUCT_ASSETS[34],
      ALL_PRODUCT_ASSETS[35],
      ALL_PRODUCT_ASSETS[36],
      ALL_PRODUCT_ASSETS[37],
      ALL_PRODUCT_ASSETS[38],
      ALL_PRODUCT_ASSETS[39],
      ALL_PRODUCT_ASSETS[40],
      ALL_PRODUCT_ASSETS[41],
      ALL_PRODUCT_ASSETS[16],
      ALL_PRODUCT_ASSETS[4],
      ALL_PRODUCT_ASSETS[0],
    ],
  },
];

type SearchAnimPhase = 'typing' | 'searching' | 'revealing' | 'holding' | 'hiding';

function SearchExtractionTile({
  item,
  visible,
  reduceMotion,
}: {
  item: { src: string; alt: string };
  visible: boolean;
  reduceMotion: boolean | null;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <motion.div
      initial={false}
      animate={
        visible
          ? { opacity: 1, scale: 1, y: 0 }
          : reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.68, y: 12 }
      }
      transition={{
        duration: reduceMotion ? 0 : 0.22,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="aspect-square rounded-[20px] sm:rounded-[22px] bg-white p-1 shadow-[0_14px_30px_-14px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/[0.07] overflow-hidden select-none pointer-events-none will-change-transform"
    >
      <div className="w-full h-full rounded-[16px] sm:rounded-[18px] bg-slate-100 overflow-hidden">
        {failed ? (
          <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-600">
            <Layers className="w-4 h-4" aria-hidden="true" />
          </div>
        ) : (
          <img
            src={item.src}
            alt={item.alt}
            width={220}
            height={220}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
      </div>
    </motion.div>
  );
}

function UrlSearchExtractionSection({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: DesktopPresentationCopy['urlExtraction'];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasEnteredView = useInView(sectionRef, { once: true, amount: 0.16 });

  const [cycleIndex, setCycleIndex] = useState(0);
  const [phase, setPhase] = useState<SearchAnimPhase>('typing');
  const [typedLength, setTypedLength] = useState(0);
  const [visibleCount, setVisibleCount] = useState(0);

  const currentCycle = SEARCH_CYCLES[cycleIndex];
  const targetUrl = currentCycle.url;
  const totalItems = currentCycle.items.length;

  useEffect(() => {
    if (reduceMotion) {
      setTypedLength(targetUrl.length);
      setVisibleCount(totalItems);
      setPhase('holding');
      return;
    }

    if (!hasEnteredView) return;

    if (phase === 'typing') {
      if (typedLength < targetUrl.length) {
        const timer = window.setTimeout(() => {
          setTypedLength((prev) => prev + 1);
        }, 42);
        return () => window.clearTimeout(timer);
      }
      const nextPhaseTimer = window.setTimeout(() => {
        setPhase('searching');
      }, 220);
      return () => window.clearTimeout(nextPhaseTimer);
    }

    if (phase === 'searching') {
      const timer = window.setTimeout(() => {
        setPhase('revealing');
      }, 1150);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'revealing') {
      if (visibleCount < totalItems) {
        const timer = window.setTimeout(() => {
          setVisibleCount((prev) => prev + 1);
        }, 55);
        return () => window.clearTimeout(timer);
      }
      const holdTimer = window.setTimeout(() => {
        setPhase('holding');
      }, 180);
      return () => window.clearTimeout(holdTimer);
    }

    if (phase === 'holding') {
      const timer = window.setTimeout(() => {
        setPhase('hiding');
      }, 2300);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'hiding') {
      if (visibleCount > 0) {
        const timer = window.setTimeout(() => {
          setVisibleCount((prev) => prev - 1);
        }, 45);
        return () => window.clearTimeout(timer);
      }
      const restartTimer = window.setTimeout(() => {
        setCycleIndex((prev) => (prev + 1) % SEARCH_CYCLES.length);
        setTypedLength(0);
        setPhase('typing');
      }, 320);
      return () => window.clearTimeout(restartTimer);
    }
  }, [hasEnteredView, phase, reduceMotion, targetUrl, totalItems, typedLength, visibleCount]);

  const displayedUrl = reduceMotion
    ? targetUrl
    : targetUrl.slice(0, typedLength);

  const searchSubtitle =
    phase === 'typing'
      ? copy.statusTyping
      : phase === 'searching'
        ? copy.statusSearching
        : phase === 'hiding'
          ? copy.statusHiding
          : copy.statusIsolated(visibleCount);

  return (
    <motion.section
      ref={sectionRef}
      id="url-extraction"
      aria-labelledby="url-extraction-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="cv-auto relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20"
    >
      {/* Editorial Heading */}
      <div className="max-w-2xl mx-auto text-center space-y-3 mb-8 sm:mb-10">
        <h2
          id="url-extraction-heading"
          className="text-[clamp(1.75rem,3vw,2.65rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
        >
          {copy.title}
        </h2>
        <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-slate-600">
          {copy.desc}
        </p>
      </div>

      {/* Large Animated Search Bar + Bottom Magnifying Glass */}
      <div className="max-w-3xl mx-auto flex flex-col items-center">
        <div
          role="group"
          aria-label="Automated store URL search bar preview"
          className={`w-full rounded-full bg-white border transition-colors duration-300 px-5 sm:px-7 py-3.5 sm:py-4.5 flex items-center gap-3 sm:gap-4 shadow-[0_22px_54px_-18px_rgba(15,23,42,0.14)] ${
            phase === 'searching'
              ? 'border-emerald-500/70 ring-4 ring-emerald-500/10'
              : 'border-slate-200/90'
          }`}
        >
          <Globe
            className="w-5 h-5 text-emerald-600 shrink-0"
            aria-hidden="true"
          />
          <div className="flex-1 min-w-0 font-mono text-[14px] sm:text-[17px] font-medium text-slate-900 tracking-tight truncate">
            <span>{displayedUrl}</span>
            {!reduceMotion && phase === 'typing' && (
              <motion.span
                aria-hidden="true"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.75, repeat: Infinity }}
                className="inline-block w-[2px] h-[1.1em] bg-emerald-600 align-middle ml-0.5"
              />
            )}
          </div>
          <span className="hidden sm:inline-block text-[12px] font-medium text-slate-600 shrink-0">
            {copy.badge}
          </span>
        </div>

        {/* Bottom Animated Magnifying Glass */}
        <div className="mt-5 mb-7 sm:mb-9 flex flex-col items-center gap-2.5">
          <motion.div
            animate={
              reduceMotion
                ? undefined
                : phase === 'searching'
                  ? {
                      x: [-28, 28, -18, 18, 0],
                      y: [0, -6, 4, -5, 0],
                      rotate: [-12, 14, -8, 10, 0],
                      scale: [1, 1.08, 1.04, 1.08, 1],
                    }
                  : { x: 0, y: 0, rotate: 0, scale: 1 }
            }
            transition={{
              duration: phase === 'searching' ? 1.1 : 0.3,
              ease: 'easeInOut',
            }}
            className={`w-12 h-12 rounded-full bg-white flex items-center justify-center transition-shadow duration-300 ${
              phase === 'searching'
                ? 'ring-2 ring-emerald-500/60 shadow-[0_14px_30px_-8px_rgba(16,185,129,0.42)]'
                : 'ring-1 ring-slate-200/90 shadow-[0_10px_24px_-10px_rgba(15,23,42,0.16)]'
            }`}
          >
            <Search
              className={`w-5 h-5 transition-colors duration-300 ${
                phase === 'searching' ? 'text-emerald-600' : 'text-slate-700'
              }`}
              aria-hidden="true"
            />
          </motion.div>

          <p className="text-[12.5px] font-medium text-slate-600 tabular-nums">
            {searchSubtitle}
          </p>
        </div>
      </div>

      {/* 20 Discovered Product Frames — 10 across x 2 rows on desktop, 5x4 tablet, 4x5 mobile */}
      <div
        role="group"
        aria-label="Discovered storefront product thumbnails grid"
        className="w-full grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-10 gap-2.5 sm:gap-3 lg:gap-3.5"
      >
        {currentCycle.items.map((item, idx) => (
          <SearchExtractionTile
            key={`${cycleIndex}-${idx}`}
            item={item}
            visible={reduceMotion ? true : idx < visibleCount}
            reduceMotion={reduceMotion}
          />
        ))}
      </div>
    </motion.section>
  );
}

interface VisionMappingSample {
  id: string;
  src: string;
  alt: string;
  slug: string;
  title: string;
  category: string;
  subcategory: string;
  description: string;
  webpSlug: string;
  sizeKb: number;
}

const VISION_MAPPING_SAMPLES: VisionMappingSample[] = [
  {
    id: 'camera',
    src: prodVintageCamera,
    alt: 'Brushed silver and black 35mm rangefinder camera on stone',
    slug: 'kino-carry-catalog',
    title: 'Rangefinder M3 Camera',
    category: 'Optics & Audio',
    subcategory: '35mm Film Cameras',
    description:
      'Brushed silver top plate with textured black grip and 35mm prime lens.',
    webpSlug: 'rangefinder-m3.webp',
    sizeKb: 38,
  },
  {
    id: 'lamp',
    src: prodCeramicLamp,
    alt: 'Matte cream ceramic mushroom table lamp on travertine',
    slug: 'forma-living-studio',
    title: 'Sculptural Ceramic Lamp',
    category: 'Home & Lighting',
    subcategory: 'Table Lamps',
    description:
      'Matte warm cream ceramic dome shade diffusing soft ambient architectural glow.',
    webpSlug: 'ceramic-lamp.webp',
    sizeKb: 41,
  },
  {
    id: 'matcha',
    src: prodMatchaTin,
    alt: 'Sage ceramic matcha tea bowl with bamboo whisk and steel canister',
    slug: 'botanica-pantry-api',
    title: 'Ceremonial Matcha Set',
    category: 'Food & Beverage',
    subcategory: 'Tea & Infusions',
    description:
      'Hand-glazed sage stoneware bowl paired with bamboo chasen and airtight tin.',
    webpSlug: 'matcha-set.webp',
    sizeKb: 36,
  },
  {
    id: 'watch',
    src: prodGoldChronograph,
    alt: 'Champagne gold mechanical wristwatch with brown leather strap',
    slug: 'maison-atelier-time',
    title: 'Australis Automatic Watch',
    category: 'Accessories',
    subcategory: 'Mechanical Timepieces',
    description:
      'Brushed gold 40mm case with Roman numerals, date aperture, and leather strap.',
    webpSlug: 'australis-watch.webp',
    sizeKb: 34,
  },
];

function MultiAgentMappingSection({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: DesktopPresentationCopy['multiAgent'];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasEntered = useInView(sectionRef, { once: true, amount: 0.14 });
  const [sampleIndex, setSampleIndex] = useState(0);
  const [agentStep, setAgentStep] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (reduceMotion || !hasEntered) return;
    const stepTimer = window.setInterval(() => {
      setAgentStep((prev) => {
        if (prev < 2) return prev + 1;
        setSampleIndex((idx) => (idx + 1) % VISION_MAPPING_SAMPLES.length);
        setImgFailed(false);
        return 0;
      });
    }, 1500);
    return () => window.clearInterval(stepTimer);
  }, [hasEntered, reduceMotion]);

  const currentSample = VISION_MAPPING_SAMPLES[sampleIndex];
  const currentSampleCopy = copy.samples[currentSample.id];

  return (
    <motion.section
      ref={sectionRef}
      id="multi-agent-mapping"
      aria-labelledby="multi-agent-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="cv-auto relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Editorial Explanation & 3-Stage Agent Flow */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h2
              id="multi-agent-heading"
              className="text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
            >
              {copy.title}
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[48ch]">
              {copy.desc}
            </p>
          </div>

          <div className="divide-y divide-slate-900/[0.08]">
            {copy.stages.map((stage, idx) => {
              const isActive = reduceMotion ? idx === 2 : agentStep === idx;
              return (
                <div
                  key={stage.index}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5 transition-opacity duration-300"
                >
                  <span
                    className={`text-[12.5px] font-semibold tabular-nums pt-0.5 shrink-0 transition-colors duration-300 ${
                      isActive ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {stage.index}
                  </span>
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3
                        className={`text-[14.5px] font-semibold tracking-tight transition-colors duration-300 ${
                          isActive ? 'text-slate-950' : 'text-slate-700'
                        }`}
                      >
                        {stage.title}
                      </h3>
                      {isActive && (
                        <Check
                          className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="text-[13.5px] text-slate-600 leading-relaxed">
                      {stage.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Unboxed Floating Image + Live Schema Text Directly on Mint Canvas */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-7 sm:gap-8 items-center">
            {/* Pure Floating Product Frame (Zero White Card Behind or Over Image) */}
            <div className="sm:col-span-5 flex flex-col items-center sm:items-stretch gap-3">
              <motion.div
                animate={
                  reduceMotion
                    ? undefined
                    : { y: [0, -8, 0] }
                }
                transition={{
                  duration: 4.6,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="relative w-full max-w-[300px] sm:max-w-none aspect-square rounded-[26px] overflow-hidden shadow-[0_28px_56px_-16px_rgba(6,78,59,0.22)] ring-1 ring-emerald-950/[0.08] bg-slate-100"
              >
                <AnimatePresence initial={false}>
                  <motion.div
                    key={currentSample.id}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.45, ease: 'easeOut' }}
                    className="absolute inset-0 w-full h-full"
                  >
                    {imgFailed ? (
                      <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-600">
                        <Layers className="w-6 h-6" aria-hidden="true" />
                      </div>
                    ) : (
                      <img
                        src={currentSample.src}
                        alt={currentSample.alt}
                        width={300}
                        height={300}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Full-Height Luminous Optical Sweep Reaching 100% Top-to-Bottom */}
                {!reduceMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ top: '-2%', y: '-50%' }}
                    animate={{ top: ['-2%', '102%', '-2%'], y: '-50%' }}
                    transition={{
                      duration: 3.4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="pointer-events-none absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-emerald-400/28 to-transparent"
                  >
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-emerald-400/95 shadow-[0_0_18px_rgba(16,185,129,0.85)]" />
                  </motion.div>
                )}
              </motion.div>

              <div className="w-full max-w-[300px] sm:max-w-none px-1 flex items-center justify-between gap-2 text-[11.5px] text-slate-500 tabular-nums">
                <span>1024 × 1024 px</span>
                <span>WebP · {currentSample.sizeKb} KB</span>
              </div>
            </div>

            {/* Structured Endpoint Output Floating Cleanly Beside Image (No White Card) */}
            <div className="sm:col-span-7 border-l-2 border-emerald-500/35 pl-4 sm:pl-6 py-1 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-900/[0.1] text-[11.5px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-slate-700 truncate">
                  <FileCode2
                    className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    GET /api/v1/{currentSample.slug}
                  </span>
                </span>
                <span className="font-semibold text-emerald-700 tabular-nums shrink-0">
                  200 OK
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSample.id}
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: reduceMotion ? 0 : 0.28 }}
                  className="font-mono text-[12px] sm:text-[12.5px] leading-[1.7] text-slate-800 space-y-1.5"
                >
                  <p className="text-slate-600">{'{'}</p>
                  <div className="pl-3 space-y-1.5">
                    <motion.p
                      animate={{
                        opacity: agentStep >= 0 ? 1 : 0.45,
                        x: agentStep === 0 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"title"</span>
                      <span className="text-slate-600">: </span>
                      <span className="text-slate-950 font-medium">
                        "{currentSampleCopy?.title ?? currentSample.title}"
                      </span>
                      <span className="text-slate-600">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 1 ? 1 : 0.45,
                        x: agentStep === 1 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"category"</span>
                      <span className="text-slate-600">: </span>
                      <span className="text-slate-900">
                        "{currentSampleCopy?.category ?? currentSample.category}"
                      </span>
                      <span className="text-slate-600">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 1 ? 1 : 0.45,
                        x: agentStep === 1 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"subcategory"</span>
                      <span className="text-slate-600">: </span>
                      <span className="text-slate-900">
                        "{currentSampleCopy?.subcategory ?? currentSample.subcategory}"
                      </span>
                      <span className="text-slate-600">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 2 ? 1 : 0.45,
                        x: agentStep === 2 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"description"</span>
                      <span className="text-slate-600">: </span>
                      <span className="text-slate-700">
                        "{currentSampleCopy?.description ?? currentSample.description}"
                      </span>
                      <span className="text-slate-600">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 2 ? 1 : 0.45,
                        x: agentStep === 2 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                      className="break-all sm:truncate"
                    >
                      <span className="text-emerald-700">"image_url"</span>
                      <span className="text-slate-600">: </span>
                      <span className="text-emerald-800">
                        "https://cdn.botvexapi.com/{currentSample.webpSlug}"
                      </span>
                    </motion.p>
                  </div>
                  <p className="text-slate-600">{'}'}</p>
                </motion.div>
              </AnimatePresence>

              <div className="pt-2.5 border-t border-emerald-900/[0.1] flex items-center justify-between gap-2 text-[11.5px] text-slate-500">
                <span>{copy.structuredBy}</span>
                <span className="text-emerald-700 font-medium">
                  {copy.schemaValidated}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

interface StudioEditSample {
  id: string;
  src: string;
  alt: string;
  title: string;
  prompt: string;
  rawSize: string;
  finalSize: string;
}

const STUDIO_EDIT_SAMPLES: StudioEditSample[] = [
  {
    id: 'vase',
    src: prodSculpturalVase,
    alt: 'Fluted terracotta ceramic vase on limestone pedestal in natural light',
    title: 'Terracotta Fluted Vase',
    prompt: 'Warm limestone pedestal, crisp morning shadows, studio tone',
    rawSize: '1.8 MB',
    finalSize: '39 KB WebP',
  },
  {
    id: 'sneaker',
    src: whiteCourtSneaker,
    alt: 'Minimalist white court sneaker on clean studio surface',
    title: 'Court Leather Sneaker',
    prompt: 'Clean travertine floor, soft diffused daylight, crisp edge contrast',
    rawSize: '2.1 MB',
    finalSize: '42 KB WebP',
  },
  {
    id: 'turntable',
    src: prodVinylTurntable,
    alt: 'Walnut and brushed aluminum turntable in sunlit room',
    title: 'Walnut Vinyl Turntable',
    prompt: 'Architectural room lighting, remove background clutter, warm balance',
    rawSize: '2.4 MB',
    finalSize: '46 KB WebP',
  },
  {
    id: 'olive-oil',
    src: prodOliveOilBottle,
    alt: 'Dark glass extra virgin olive oil bottle on travertine block',
    title: 'Single-Origin Olive Oil',
    prompt: 'Editorial kitchen countertop, golden hour highlights, clean bottle reflection',
    rawSize: '1.6 MB',
    finalSize: '37 KB WebP',
  },
];

function StudioImageEditingSection({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: DesktopPresentationCopy['studio'];
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasEntered = useInView(sectionRef, { once: true, amount: 0.14 });
  const [editIndex, setEditIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (reduceMotion || !hasEntered) return;
    const timer = window.setInterval(() => {
      setEditIndex((prev) => (prev + 1) % STUDIO_EDIT_SAMPLES.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [hasEntered, reduceMotion]);

  const totalSamples = STUDIO_EDIT_SAMPLES.length;
  const currentEdit = STUDIO_EDIT_SAMPLES[editIndex];

  const markFailed = (id: string) => {
    setFailedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const getOrbitalSlot = (idx: number) => {
    const offset = (idx - editIndex + totalSamples) % totalSamples;
    if (offset === 0) return 'front-center' as const;
    if (offset === 1) return 'back-right' as const;
    if (offset === totalSamples - 1) return 'back-left' as const;
    return 'back-hidden' as const;
  };

  return (
    <motion.section
      ref={sectionRef}
      id="studio-editing"
      aria-labelledby="studio-editing-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="cv-auto relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-14 sm:pb-28"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column on Desktop: Floating 3D Studio Deck Directly on Mint Canvas */}
        <div className="lg:col-span-7 order-2 lg:order-1 space-y-6">
          {/* Spatial 3D Cascading Studio Gallery (No White Card, No Image Overlays) */}
          <div className="relative h-[250px] sm:h-[320px] lg:h-[345px] flex items-center justify-center">
            {STUDIO_EDIT_SAMPLES.map((item, idx) => {
              const slot = getOrbitalSlot(idx);
              const isFront = slot === 'front-center';
              const isBackLeft = slot === 'back-left';
              const isBackRight = slot === 'back-right';

              const targetAnimate = reduceMotion
                ? isFront
                  ? { x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }
                  : isBackLeft
                    ? { x: '-22%', y: 12, scale: 0.8, rotate: -6.5, opacity: 0.72 }
                    : isBackRight
                      ? { x: '22%', y: -10, scale: 0.8, rotate: 6.5, opacity: 0.72 }
                      : { x: 0, y: 18, scale: 0.65, rotate: 0, opacity: 0 }
                : isFront
                  ? {
                      x: 0,
                      y: [0, -7, 0],
                      scale: 1,
                      rotate: 0,
                      opacity: 1,
                    }
                  : isBackLeft
                    ? {
                        x: '-24%',
                        y: [10, 16, 10],
                        scale: 0.8,
                        rotate: -6.5,
                        opacity: 0.8,
                      }
                    : isBackRight
                      ? {
                          x: '24%',
                          y: [-10, -4, -10],
                          scale: 0.8,
                          rotate: 6.5,
                          opacity: 0.8,
                        }
                      : {
                          x: 0,
                          y: 16,
                          scale: 0.66,
                          rotate: 0,
                          opacity: 0,
                        };

              return (
                <motion.div
                  key={item.id}
                  animate={targetAnimate}
                  transition={{
                    x: { type: 'spring', stiffness: 155, damping: 23 },
                    scale: { type: 'spring', stiffness: 155, damping: 23 },
                    rotate: { type: 'spring', stiffness: 155, damping: 23 },
                    opacity: { duration: 0.45 },
                    y: !reduceMotion && slot !== 'back-hidden'
                      ? {
                          duration: isFront ? 4.2 : 5.0,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                      : { duration: 0.4 },
                  }}
                  style={{
                    zIndex: isFront
                      ? 30
                      : isBackRight
                        ? 20
                        : isBackLeft
                          ? 15
                          : 5,
                    pointerEvents: isFront ? 'auto' : 'none',
                  }}
                  className={`absolute w-[66%] sm:w-[62%] max-w-[390px] aspect-[4/3] rounded-[26px] overflow-hidden bg-slate-100 ring-1 ring-emerald-950/[0.08] ${
                    isFront
                      ? 'shadow-[0_32px_68px_-18px_rgba(6,78,59,0.28)]'
                      : 'shadow-[0_20px_44px_-16px_rgba(6,78,59,0.18)]'
                  }`}
                >
                  {failedIds[item.id] ? (
                    <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-600">
                      <Layers className="w-7 h-7" aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={item.src}
                      alt={isFront ? item.alt : ''}
                      aria-hidden={!isFront}
                      width={390}
                      height={292}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => markFailed(item.id)}
                      className={`w-full h-full object-cover transition-[filter] duration-500 ${
                        isFront
                          ? 'saturate-[1.03] brightness-[1.01]'
                          : 'grayscale-[30%] brightness-[0.94]'
                      }`}
                    />
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Open Studio Prompt & WebP Optimization Strip Directly on Mint Canvas */}
          <div className="max-w-[540px] mx-auto border-t border-emerald-900/[0.1] pt-3.5 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <Aperture
                  className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0"
                  aria-hidden="true"
                />
                <AnimatePresence mode="wait">
                  <motion.p
                    key={currentEdit.id}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: reduceMotion ? 0 : 0.25 }}
                    className="text-[12.5px] sm:text-[13px] font-medium text-slate-800 leading-snug"
                  >
                    {copy.prompts[currentEdit.id] ?? currentEdit.prompt}
                  </motion.p>
                </AnimatePresence>
              </div>
              <p className="text-[12px] font-mono tabular-nums text-emerald-700 shrink-0 pl-6.5 sm:pl-0">
                {currentEdit.rawSize} → {currentEdit.finalSize}
              </p>
            </div>

            {!reduceMotion && (
              <div className="h-[2px] w-full rounded-full bg-emerald-950/[0.07] overflow-hidden">
                <motion.div
                  key={currentEdit.id}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 3.3, ease: 'linear' }}
                  style={{ transformOrigin: '0% 50%' }}
                  className="h-full w-full bg-emerald-500/80"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Column on Desktop: Editorial Copy & Highlights */}
        <div className="lg:col-span-5 order-1 lg:order-2 space-y-6">
          <div className="space-y-3">
            <h2
              id="studio-editing-heading"
              className="text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
            >
              {copy.title}
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[48ch]">
              {copy.desc}
            </p>
          </div>

          <div className="divide-y divide-slate-900/[0.08]">
            {copy.highlights.map((item) => (
              <div
                key={item.index}
                className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5"
              >
                <span className="text-[12.5px] font-semibold text-emerald-700 tabular-nums pt-0.5 shrink-0">
                  {item.index}
                </span>
                <div className="space-y-0.5 min-w-0">
                  <h3 className="text-[14.5px] font-semibold text-slate-950 tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-[13.5px] text-slate-600 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}

function FaqSpotlightSection({
  reduceMotion,
  isAuthenticated,
  onPrimaryStart,
  onOpenDocumentation,
  copy,
  navCopy,
  faqItems,
}: {
  reduceMotion: boolean | null;
  isAuthenticated: boolean;
  onPrimaryStart: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
  copy: DesktopPresentationCopy['faq'];
  navCopy: DesktopPresentationCopy['nav'];
  faqItems: MobilePresentationCopy['faqItems'];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <motion.section
      id="faq"
      aria-labelledby="faq-section-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="cv-auto relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 sm:pt-10 sm:pb-28"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Sticky Column: Editorial Context & Action */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-5">
          <div className="space-y-3">
            <h2
              id="faq-section-heading"
              className="text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
            >
              {copy.title}
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[40ch]">
              {copy.desc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onPrimaryStart}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_26px_-10px_rgba(15,23,42,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
            >
              <span>{isAuthenticated ? navCopy.openWorkspace : navCopy.getStarted}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenDocumentation('implementation-guide')}
              className="inline-flex items-center gap-1.5 py-2 text-[13px] font-medium text-emerald-800 hover:text-emerald-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{copy.guideLink}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Column: Interactive Vertical List (Opens & Enlarges Only on Tap/Click, Black Answer Directly on Mint Canvas) */}
        <div className="lg:col-span-8 divide-y divide-emerald-900/[0.09]">
          {faqItems.map((entry, idx) => {
            const isActive = idx === activeIndex;
            const numLabel = String(idx + 1).padStart(2, '0');

            return (
              <motion.div
                key={entry.id}
                layout={!reduceMotion}
                animate={
                  reduceMotion
                    ? undefined
                    : {
                        scale: isActive ? 1.015 : 1,
                      }
                }
                transition={{
                  layout: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                  scale: { type: 'spring', stiffness: 260, damping: 25 },
                }}
                style={{ transformOrigin: 'center left' }}
                className="relative bg-transparent"
              >
                <button
                  type="button"
                  aria-expanded={isActive}
                  aria-controls={isActive ? `faq-panel-${entry.id}` : undefined}
                  onClick={() =>
                    setActiveIndex((prev) => (prev === idx ? null : idx))
                  }
                  className={`w-full text-left flex items-start justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-lg transition-[padding] duration-300 ${
                    isActive
                      ? 'px-1 sm:px-2 pt-5 pb-3 sm:pt-6 sm:pb-3.5'
                      : 'px-1 sm:px-2 py-4 sm:py-4.5'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`tabular-nums font-mono shrink-0 transition-all duration-300 ${
                        isActive
                          ? 'text-[13.5px] font-semibold text-emerald-700 pt-1'
                          : 'text-[12px] font-medium text-slate-600 pt-0.5'
                      }`}
                    >
                      {numLabel}
                    </span>
                    <span
                      className={`leading-snug tracking-[-0.015em] transition-all duration-300 ${
                        isActive
                          ? 'text-[17px] sm:text-[19.5px] font-semibold text-black'
                          : 'text-[14.5px] sm:text-[15.5px] font-medium text-slate-700 hover:text-black'
                      }`}
                    >
                      {entry.question}
                    </span>
                  </div>

                  <ChevronDown
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 mt-1 transition-all duration-300 ${
                      isActive
                        ? 'rotate-180 text-emerald-700'
                        : 'text-slate-600'
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isActive && (
                    <motion.div
                      id={`faq-panel-${entry.id}`}
                      initial={
                        reduceMotion
                          ? { opacity: 1, height: 'auto' }
                          : { opacity: 0, height: 0 }
                      }
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, height: 0 }
                          : { opacity: 0, height: 0 }
                      }
                      transition={{
                        duration: reduceMotion ? 0 : 0.3,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="overflow-hidden"
                    >
                      <div className="pb-5 pl-9 sm:pb-6 sm:pl-11 pr-4 sm:pr-8">
                        <p className="text-[14px] sm:text-[15px] leading-[1.7] text-black font-normal">
                          {entry.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}

const FOOTER_LEGAL_LINKS: Array<{ id: LegalDocId; label: string }> = [
  { id: 'contact', label: 'Contact Us & Support' },
  { id: 'privacy', label: 'Privacy & Usage Policy' },
  { id: 'terms', label: 'Terms & Conditions' },
  { id: 'content', label: 'Content Policy' },
  { id: 'cookies', label: 'Cookie Policy' },
  { id: 'refund', label: 'Refund Policy' },
  { id: 'liability', label: 'Intellectual Property & Liability' },
  { id: 'agency-liability', label: 'Agency Mode Liability' },
  { id: 'company', label: 'Search Link Core (Company)' },
];

const FOOTER_DOCUMENTATION_LINKS: Array<{ id: LegalDocId; label: string }> = [
  { id: 'cloud-api-doc', label: 'Cloud API Documentation' },
  { id: 'implementation-guide', label: 'Implementation Manual (No-Code & API)' },
  { id: 'catalog-extraction', label: 'Catalog Extraction & URLs' },
  { id: 'image-edit', label: 'AI Image Editing Docs' },
  { id: 'traffic', label: 'Traffic & Security Controls' },
  { id: 'agency', label: 'Agency & Developer Mode' },
  { id: 'agency-guide', label: 'Agency Mode Practical Guide' },
  { id: 'customer-payments', label: 'Customer & Payments Documentation' },
];

const FOOTER_SUBSCRIPTION_LINKS: Array<{ id: LegalDocId; label: string }> = [
  { id: 'subscriptions', label: 'Subscriptions Documentation' },
  { id: 'plan-free', label: 'Free Plan Documentation' },
  { id: 'plan-plus', label: 'Plus Plan Documentation' },
  { id: 'plan-plus-max', label: 'Plus+ Plan Documentation' },
  { id: 'plan-pro', label: 'Pro Plan Documentation' },
  { id: 'plan-pro-max', label: 'Pro+ Plan Documentation' },
];

function DashboardFooter({
  onOpenWorkspace,
  onOpenPlans,
  onOpenDocumentation,
  copy,
  sharedCopy,
}: {
  onOpenWorkspace: () => void;
  onOpenPlans?: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
  copy: DesktopPresentationCopy['footer'];
  sharedCopy: MobilePresentationCopy;
}) {
  return (
    <footer
      aria-label="BotVex API documentation, legal policies, and credits"
      className="cv-footer relative z-10 w-full border-t border-emerald-900/[0.09]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col lg:flex-row lg:items-start gap-12 lg:gap-20">
          {/* Left Credits Block: Logo + Name + Company Credits */}
          <div className="lg:w-[300px] shrink-0 space-y-4">
            <button
              type="button"
              onClick={onOpenWorkspace}
              aria-label="Go to BotVex API workspace"
              className="inline-flex items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md py-0.5"
            >
              <SearchLinkLogo onDarkBackground={false} size="sm" />
            </button>

            <p className="text-[13px] leading-[1.65] text-slate-600 max-w-[34ch]">
              {copy.tagline}
            </p>

            <div className="pt-2 space-y-1 text-[12px] text-slate-500">
              <p className="font-medium text-slate-700">
                © 2026 BotVex API · {sharedCopy.footerBuiltBy}{' '}
                <a
                  href={getCanonicalLegalDocPath('company')}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenDocumentation('company');
                  }}
                  className="text-emerald-800 hover:underline underline-offset-4"
                >
                  Search Link Core
                </a>
              </p>
              <p>{copy.subTagline}</p>
            </div>
          </div>

          {/* Right Directory (Separated by Generous Space): Legal, Content, Docs & Subscriptions */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-10">
            <section aria-labelledby="footer-legal-heading" className="min-w-0">
              <h2
                id="footer-legal-heading"
                className="text-[13px] font-semibold text-slate-950 mb-3.5"
              >
                {copy.legalHeading}
              </h2>
              <ul className="space-y-2.5">
                {FOOTER_LEGAL_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={getCanonicalLegalDocPath(item.id)}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenDocumentation(item.id);
                      }}
                      className="block text-[13px] leading-snug text-slate-600 hover:text-slate-950 hover:underline underline-offset-4 transition-colors"
                    >
                      {sharedCopy.footerLegalLabels[item.id] ?? item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="footer-docs-heading" className="min-w-0">
              <h2
                id="footer-docs-heading"
                className="text-[13px] font-semibold text-slate-950 mb-3.5"
              >
                {copy.docsHeading}
              </h2>
              <ul className="space-y-2.5">
                {FOOTER_DOCUMENTATION_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={getCanonicalLegalDocPath(item.id)}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenDocumentation(item.id);
                      }}
                      className="block text-[13px] leading-snug text-slate-600 hover:text-slate-950 hover:underline underline-offset-4 transition-colors"
                    >
                      {sharedCopy.footerDocLabels[item.id] ?? item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            <section
              aria-labelledby="footer-subscriptions-heading"
              className="col-span-2 sm:col-span-1 min-w-0"
            >
              <h2
                id="footer-subscriptions-heading"
                className="text-[13px] font-semibold text-slate-950 mb-3.5"
              >
                {copy.subscriptionsHeading}
              </h2>
              <ul className="space-y-2.5">
                {onOpenPlans && (
                  <li>
                    <a
                      href={PLANS_PATH}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenPlans();
                      }}
                      className="block text-[13px] font-medium leading-snug text-emerald-800 hover:text-emerald-950 hover:underline underline-offset-4 transition-colors"
                    >
                      {copy.comparePlans}
                    </a>
                  </li>
                )}
                {FOOTER_SUBSCRIPTION_LINKS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={getCanonicalLegalDocPath(item.id)}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenDocumentation(item.id);
                      }}
                      className="block text-[13px] leading-snug text-slate-600 hover:text-slate-950 hover:underline underline-offset-4 transition-colors"
                    >
                      {copy.subscriptionLabels[item.id] ?? item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </footer>
  );
}

type MobileDemoKind = 'voice' | 'image' | 'text';
type MobileChannel = 'whatsapp' | 'instagram' | 'telegram';
type FiberPhase = 'border_up' | 'fiber_up' | 'card_bounce' | 'fiber_down' | 'reply_shown';

const MOBILE_DEMO_ORDER: MobileDemoKind[] = ['voice', 'image', 'text'];
const MOBILE_CHANNEL_ORDER: MobileChannel[] = ['whatsapp', 'instagram', 'telegram'];

const MOBILE_DEMO_META: Record<
  MobileDemoKind,
  { label: string; badge: string; portX: number; portPct: string; cardX: number }
> = {
  voice: { label: 'Reads voice', badge: 'Voice', portX: 122, portPct: '38.125%', cardX: 50 },
  image: { label: 'Reads images', badge: 'Vision', portX: 160, portPct: '50%', cardX: 160 },
  text: { label: 'Reads text', badge: 'Text', portX: 198, portPct: '61.875%', cardX: 270 },
};

const MOBILE_CHANNEL_META: Record<
  MobileChannel,
  {
    label: string;
    sweepStroke: string;
    pulseStroke: string;
    labelClass: string;
    ringClass: string;
    shadow: string;
    veilGradient: string;
    portColor: string;
  }
> = {
  whatsapp: {
    label: 'WhatsApp',
    sweepStroke: '#10B981',
    pulseStroke: '#6EE7B7',
    labelClass: 'text-emerald-950/75',
    ringClass: 'ring-emerald-950/[0.11]',
    shadow:
      '0 24px 44px -20px rgba(16,185,129,0.40), 0 10px 22px -14px rgba(15,23,42,0.22)',
    veilGradient:
      'radial-gradient(circle at 50% 0%, rgba(110,231,183,0.52) 0%, rgba(16,185,129,0.16) 45%, transparent 78%)',
    portColor: '#10B981',
  },
  instagram: {
    label: 'Instagram',
    sweepStroke: '#D946EF',
    pulseStroke: '#F472B6',
    labelClass: 'text-fuchsia-950/75',
    ringClass: 'ring-fuchsia-950/[0.10]',
    shadow:
      '0 24px 44px -20px rgba(217,70,239,0.34), 0 10px 22px -14px rgba(15,23,42,0.18)',
    veilGradient:
      'radial-gradient(circle at 50% 0%, rgba(244,114,182,0.48) 0%, rgba(192,38,211,0.18) 45%, transparent 78%)',
    portColor: '#EC4899',
  },
  telegram: {
    label: 'Telegram',
    sweepStroke: '#0EA5E9',
    pulseStroke: '#7DD3FC',
    labelClass: 'text-sky-950/75',
    ringClass: 'ring-sky-950/[0.11]',
    shadow:
      '0 24px 44px -20px rgba(14,165,233,0.38), 0 10px 22px -14px rgba(15,23,42,0.19)',
    veilGradient:
      'radial-gradient(circle at 50% 0%, rgba(125,211,252,0.54) 0%, rgba(14,165,233,0.18) 45%, transparent 78%)',
    portColor: '#0EA5E9',
  },
};

function MobileChannelGlyph({
  channel,
  className = 'w-3.5 h-3.5',
}: {
  channel: MobileChannel;
  className?: string;
}) {
  if (channel === 'instagram') {
    return <InstagramLogoIcon className={className} />;
  }
  if (channel === 'telegram') {
    return <TelegramLogoIcon className={className} />;
  }
  return <WhatsAppLogoIcon className={className} />;
}

function MobileOpticalFiberShowcase({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: MobilePresentationCopy;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(wrapperRef, { amount: 0.15 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [channelIndex, setChannelIndex] = useState(0);
  const [phase, setPhase] = useState<FiberPhase>(
    reduceMotion ? 'reply_shown' : 'border_up',
  );
  const [cycleToken, setCycleToken] = useState(0);
  const [waBgFailed, setWaBgFailed] = useState(false);

  useEffect(() => {
    if (reduceMotion) {
      setPhase('reply_shown');
      return;
    }
    if (!isInView) return;

    setPhase('border_up');
    const t1 = window.setTimeout(() => setPhase('fiber_up'), 950);
    const t2 = window.setTimeout(() => setPhase('card_bounce'), 1650);
    const t3 = window.setTimeout(() => setPhase('fiber_down'), 2350);
    const t4 = window.setTimeout(() => setPhase('reply_shown'), 3050);
    const tNext = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % MOBILE_DEMO_ORDER.length);
      setChannelIndex((prev) => (prev + 1) % MOBILE_CHANNEL_ORDER.length);
      setCycleToken((prev) => prev + 1);
    }, 5600);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(tNext);
    };
  }, [activeIndex, channelIndex, cycleToken, isInView, reduceMotion]);

  const activeKind = MOBILE_DEMO_ORDER[activeIndex];
  const activeChannel = MOBILE_CHANNEL_ORDER[channelIndex];
  const channelTheme = MOBILE_CHANNEL_META[activeChannel];

  const handleSelectCard = (idx: number) => {
    setActiveIndex(idx);
    setChannelIndex(idx % MOBILE_CHANNEL_ORDER.length);
    setCycleToken((prev) => prev + 1);
  };

  const handleSelectChannel = (idx: number) => {
    setChannelIndex(idx);
    setCycleToken((prev) => prev + 1);
  };

  // Static smooth bezier curves (sway handled via GPU-composited transform x for zero path-reparsing overhead)
  const fiberPaths: Record<MobileDemoKind, string> = {
    voice: 'M 122 68 C 128 38, 42 28, 50 0',
    image: 'M 160 68 C 168 42, 152 24, 160 0',
    text: 'M 198 68 C 192 38, 278 28, 270 0',
  };

  const isFiberSendingUp = phase === 'fiber_up';
  const isFiberSendingDown = phase === 'fiber_down';
  const isBorderSweeping = phase === 'border_up';
  const isReplyVisible = phase === 'reply_shown' || Boolean(reduceMotion);
  const isReceivingDip = !reduceMotion && (phase === 'fiber_down' || phase === 'reply_shown');

  // Channel-authentic bubble styling (no backdrop-blur for 60fps mobile fluidity)
  const outgoingBubbleClass =
    activeChannel === 'instagram'
      ? 'bg-gradient-to-tr from-[#7C3AED] via-[#C026D3] to-[#F43F5E] text-white shadow-[0_6px_14px_-6px_rgba(192,38,211,0.48)]'
      : activeChannel === 'telegram'
        ? 'bg-[#EEFFDE] text-[#142318] shadow-[0_1px_2px_rgba(14,116,144,0.14)]'
        : 'bg-[#D9FDD3] text-[#111B21] shadow-[0_1px_1px_rgba(15,23,42,0.1)]';

  const outgoingMetaClass =
    activeChannel === 'instagram'
      ? 'text-white/85'
      : activeChannel === 'telegram'
        ? 'text-emerald-900/65'
        : 'text-emerald-950/70';

  const incomingBubbleClass =
    activeChannel === 'instagram'
      ? 'bg-white/95 text-slate-900 shadow-[0_4px_12px_-6px_rgba(134,25,143,0.18)] ring-1 ring-fuchsia-950/[0.06]'
      : activeChannel === 'telegram'
        ? 'bg-white/96 text-slate-900 shadow-[0_2px_6px_-2px_rgba(14,116,144,0.16)]'
        : 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.12)]';

  const checkTintClass =
    activeChannel === 'telegram'
      ? 'text-[#38A3E8]'
      : activeChannel === 'instagram'
        ? 'text-fuchsia-500'
        : 'text-sky-500';

  return (
    <div ref={wrapperRef} className="mt-6 w-full max-w-[390px] mx-auto">
      {/* Three equal-width floating 3D-style capability cards */}
      <div
        aria-label="Cloud API live capability previews"
        className="relative z-20 grid grid-cols-3 gap-2.5 items-end [perspective:760px]"
      >
        {/* 1. WhatsApp-style Voice Note */}
        <button
          type="button"
          onClick={() => handleSelectCard(0)}
          className="flex flex-col items-center cursor-pointer focus-visible:outline-none"
        >
          <span
            className={`mb-2 text-[10px] font-semibold tracking-[-0.01em] leading-none whitespace-nowrap transition-colors duration-500 ${
              activeKind === 'voice' ? 'text-emerald-700' : 'text-slate-700'
            }`}
          >
            {copy.cardVoiceLabel}
          </span>
          <motion.div
            animate={
              reduceMotion || !isInView
                ? undefined
                : activeKind === 'voice' && phase === 'card_bounce'
                  ? { y: -10, scale: 1.06, rotateZ: -0.5 }
                  : { y: [0, -4, 0], rotateZ: [-2, -1, -2] }
            }
            transition={
              activeKind === 'voice' && phase === 'card_bounce'
                ? { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
                : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
            }
            style={{ transform: 'rotateX(11deg) rotateY(9deg)' }}
            className={`relative w-full h-[58px] rounded-[15px] rounded-tr-[5px] bg-[#D9FDD3] px-2 flex items-center gap-1.5 transition-shadow duration-500 will-change-transform ${
              activeKind === 'voice' && (phase === 'card_bounce' || phase === 'fiber_down')
                ? 'shadow-[0_3px_0_#86D67E,0_0_0_2px_rgba(16,185,129,0.55),0_16px_28px_-8px_rgba(16,185,129,0.45)]'
                : 'shadow-[0_3px_0_#A5DEA0,0_14px_22px_-10px_rgba(22,101,52,0.34)] ring-1 ring-emerald-900/[0.08]'
            }`}
          >
            <span className="w-[24px] h-[24px] rounded-full bg-[#16A34A] text-white flex items-center justify-center shrink-0 shadow-[0_2px_5px_rgba(22,163,74,0.38)]">
              <Play className="w-2.5 h-2.5 fill-current ml-0.5" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
              <div className="flex items-center justify-between gap-[2px] h-4" aria-hidden="true">
                {[6, 12, 9, 15, 11, 14, 7, 10].map((barH, idx) => (
                  <motion.span
                    key={idx}
                    animate={
                      reduceMotion
                        ? undefined
                        : { scaleY: [0.62, 1, 0.72, 0.94, 0.62] }
                    }
                    transition={{
                      duration: 1.35,
                      repeat: Infinity,
                      delay: idx * 0.1,
                      ease: 'easeInOut',
                    }}
                    style={{ height: `${barH}px` }}
                    className={`w-[2px] rounded-full origin-center ${
                      idx < 4 ? 'bg-[#16A34A]' : 'bg-[#16A34A]/45'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between leading-none">
                <span className="text-[8px] font-medium text-emerald-900/70 tabular-nums">
                  0:04
                </span>
                <CheckCheck className="w-2.5 h-2.5 text-sky-600 shrink-0" aria-hidden="true" />
              </div>
            </div>
          </motion.div>
        </button>

        {/* 2. Borderless 3D Floating Photo Card (AI Vision) */}
        <button
          type="button"
          onClick={() => handleSelectCard(1)}
          className="flex flex-col items-center cursor-pointer focus-visible:outline-none"
        >
          <span
            className={`mb-2 text-[10px] font-semibold tracking-[-0.01em] leading-none whitespace-nowrap transition-colors duration-500 ${
              activeKind === 'image' ? 'text-emerald-700' : 'text-slate-700'
            }`}
          >
            {copy.cardImageLabel}
          </span>
          <motion.div
            animate={
              reduceMotion || !isInView
                ? undefined
                : activeKind === 'image' && phase === 'card_bounce'
                  ? { y: -12, scale: 1.06 }
                  : { y: [-2, -6, -2] }
            }
            transition={
              activeKind === 'image' && phase === 'card_bounce'
                ? { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
                : { duration: 3.8, repeat: Infinity, delay: 0.35, ease: 'easeInOut' }
            }
            style={{ transform: 'rotateX(13deg)' }}
            className={`relative w-full h-[58px] rounded-[15px] overflow-hidden bg-slate-200 transition-shadow duration-500 will-change-transform ${
              activeKind === 'image' && (phase === 'card_bounce' || phase === 'fiber_down')
                ? 'shadow-[0_4px_0_#10B981,0_0_0_2px_rgba(16,185,129,0.55),0_18px_30px_-8px_rgba(16,185,129,0.45)]'
                : 'shadow-[0_4px_0_#94A3B8,0_16px_26px_-10px_rgba(15,23,42,0.34)]'
            }`}
          >
            <img
              src={whiteCourtSneaker}
              alt="Product photo analyzed by Vision AI"
              className="w-full h-full object-cover scale-[1.06]"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[15px] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),inset_0_-6px_12px_rgba(15,23,42,0.18)]"
            />
            <span aria-hidden="true" className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-[1.75px] border-l-[1.75px] border-emerald-400 rounded-tl-[3px]" />
            <span aria-hidden="true" className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-[1.75px] border-r-[1.75px] border-emerald-400 rounded-tr-[3px]" />
            <span aria-hidden="true" className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-[1.75px] border-l-[1.75px] border-emerald-400 rounded-bl-[3px]" />
            <span aria-hidden="true" className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-[1.75px] border-r-[1.75px] border-emerald-400 rounded-br-[3px]" />
            {!reduceMotion && isInView && (
              <motion.span
                aria-hidden="true"
                animate={{ y: ['-100%', '260%'] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-x-0 top-0 h-3.5 bg-gradient-to-b from-transparent via-emerald-300/45 to-transparent"
              />
            )}
          </motion.div>
        </button>

        {/* 3. User Text Question Bubble */}
        <button
          type="button"
          onClick={() => handleSelectCard(2)}
          className="flex flex-col items-center cursor-pointer focus-visible:outline-none"
        >
          <span
            className={`mb-2 text-[10px] font-semibold tracking-[-0.01em] leading-none whitespace-nowrap transition-colors duration-500 ${
              activeKind === 'text' ? 'text-emerald-700' : 'text-slate-700'
            }`}
          >
            {copy.cardTextLabel}
          </span>
          <motion.div
            animate={
              reduceMotion || !isInView
                ? undefined
                : activeKind === 'text' && phase === 'card_bounce'
                  ? { y: -10, scale: 1.06, rotateZ: 0.5 }
                  : { y: [0, -4, 0], rotateZ: [2, 1, 2] }
            }
            transition={
              activeKind === 'text' && phase === 'card_bounce'
                ? { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
                : { duration: 3.6, repeat: Infinity, delay: 0.7, ease: 'easeInOut' }
            }
            style={{ transform: 'rotateX(11deg) rotateY(-9deg)' }}
            className={`relative w-full h-[58px] rounded-[15px] rounded-tl-[5px] bg-white px-2.5 py-1.5 flex flex-col justify-center gap-0.5 text-left transition-shadow duration-500 will-change-transform ${
              activeKind === 'text' && (phase === 'card_bounce' || phase === 'fiber_down')
                ? 'shadow-[0_3px_0_#6EE7B7,0_0_0_2px_rgba(16,185,129,0.55),0_16px_28px_-8px_rgba(16,185,129,0.4)]'
                : 'shadow-[0_3px_0_#CBD5E1,0_14px_22px_-10px_rgba(15,23,42,0.22)] ring-1 ring-slate-900/[0.08]'
            }`}
          >
            <p className="text-[9.5px] font-semibold text-slate-900 leading-tight truncate">
              {copy.cardTextQuestion}
            </p>
            <div className="flex items-center justify-between gap-1 leading-none">
              <span className="text-[8.5px] font-medium text-emerald-700 truncate">
                {copy.cardTextReply}
              </span>
              <CheckCheck className="w-2.5 h-2.5 text-sky-500 shrink-0" aria-hidden="true" />
            </div>
          </motion.div>
        </button>
      </div>

      {/* Three curved living green optical-fiber threads holding the chat box (zero SVG blur filters for crisp 60fps mobile speed) */}
      <div className="relative z-0 -mt-0.5 h-[62px] w-full pointer-events-none select-none" aria-hidden="true">
        <svg
          viewBox="0 0 320 68"
          preserveAspectRatio="none"
          className="w-full h-full overflow-visible"
          fill="none"
        >
          {MOBILE_DEMO_ORDER.map((kind, idx) => {
            const isActive = activeKind === kind;
            const dPath = fiberPaths[kind];

            return (
              <motion.g
                key={kind}
                animate={
                  reduceMotion || !isInView
                    ? undefined
                    : { x: idx === 1 ? [-1, 1, -1] : idx === 0 ? [-1.5, 1.5, -1.5] : [1.5, -1.5, 1.5] }
                }
                transition={{
                  duration: 4.4 + idx * 0.45,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                {/* Soft green optical halo */}
                <path
                  d={dPath}
                  stroke="#34D399"
                  strokeOpacity={isActive ? 0.28 : 0.13}
                  strokeWidth={isActive ? 3.6 : 2.1}
                  strokeLinecap="round"
                />
                {/* Crisp thin green optical fiber core */}
                <path
                  d={dPath}
                  stroke="#10B981"
                  strokeOpacity={isActive ? 0.72 : 0.34}
                  strokeWidth={isActive ? 1.35 : 1}
                  strokeLinecap="round"
                />

                {/* Lightweight dual-stroke luminous pulse going UP to the card */}
                {!reduceMotion && isInView && isActive && isFiberSendingUp && (
                  <>
                    <motion.path
                      key={`up-halo-${cycleToken}-${kind}`}
                      d={dPath}
                      stroke="#6EE7B7"
                      strokeOpacity="0.42"
                      strokeWidth="5.2"
                      strokeLinecap="round"
                      initial={{ pathLength: 0.24, pathOffset: 0, opacity: 0.9 }}
                      animate={{ pathOffset: 0.85, opacity: [0.45, 0.95, 0.7] }}
                      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.path
                      key={`up-${cycleToken}-${kind}`}
                      d={dPath}
                      stroke="#A7F3D0"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      initial={{ pathLength: 0.22, pathOffset: 0, opacity: 1 }}
                      animate={{ pathOffset: 0.85, opacity: [0.65, 1, 0.9] }}
                      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </>
                )}

                {/* Lightweight dual-stroke luminous pulse returning DOWN into the hanging chat */}
                {!reduceMotion && isInView && isActive && isFiberSendingDown && (
                  <>
                    <motion.path
                      key={`down-halo-${cycleToken}-${kind}`}
                      d={dPath}
                      stroke={channelTheme.pulseStroke}
                      strokeOpacity="0.42"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0.28, pathOffset: 0.82, opacity: 0.9 }}
                      animate={{ pathOffset: -0.05, opacity: [0.9, 1, 0.65] }}
                      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.path
                      key={`down-${cycleToken}-${kind}`}
                      d={dPath}
                      stroke={channelTheme.pulseStroke}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      initial={{ pathLength: 0.25, pathOffset: 0.82, opacity: 1 }}
                      animate={{ pathOffset: -0.05, opacity: [1, 1, 0.75] }}
                      transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </>
                )}
              </motion.g>
            );
          })}
        </svg>
      </div>

      {/* Suspended hanging chat window (gently sways from the fibers, dips slightly on arrival) */}
      <motion.div
        style={{ transformOrigin: '50% -64px' }}
        animate={
          reduceMotion || !isInView
            ? undefined
            : {
                rotate: [-0.55, 0.55, -0.55],
                y: [0, 3, 0],
              }
        }
        transition={{
          duration: 5.4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative z-10 -mt-2 will-change-transform"
      >
        <motion.div
          animate={
            reduceMotion
              ? undefined
              : isReceivingDip
                ? { y: [0, 4.5, 0.6, 0], scale: [1, 0.994, 1.002, 1] }
                : { y: 0, scale: 1 }
          }
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          style={{
            boxShadow: channelTheme.shadow,
            transition: 'box-shadow 950ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`relative w-full h-[160px] rounded-[24px] ring-1 transition-[box-shadow,border-color] duration-700 ${channelTheme.ringClass}`}
        >
          {/* Jewel anchor sockets directly along the borderless top lip so they move with the hanging chat */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[2.5px] h-0 z-30">
            {MOBILE_DEMO_ORDER.map((kind) => {
              const isActive = activeKind === kind;
              const meta = MOBILE_DEMO_META[kind];
              return (
                <span
                  key={kind}
                  style={{ left: meta.portPct }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                >
                  <span
                    style={{
                      backgroundColor: isActive ? channelTheme.portColor : '#34D399',
                      boxShadow: isActive ? `0 0 10px ${channelTheme.portColor}` : 'none',
                    }}
                    className={`block rounded-full transition-all duration-700 ${
                      isActive ? 'w-[7px] h-[7px] opacity-100' : 'w-[4.5px] h-[4.5px] opacity-65'
                    }`}
                  />
                  {!reduceMotion && isActive && (phase === 'fiber_down' || phase === 'reply_shown') && (
                    <motion.span
                      key={`dot-ripple-${cycleToken}-${phase}`}
                      style={{ borderColor: channelTheme.pulseStroke }}
                      initial={{ scale: 0.6, opacity: 0.9 }}
                      animate={{ scale: 3.1, opacity: 0 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      className="absolute w-3 h-3 rounded-full border-[1.25px]"
                    />
                  )}
                </span>
              );
            })}
          </div>

          {/* Full-bleed rounded chat canvas (NO white top header bar!) */}
          <div className="relative w-full h-full rounded-[24px] overflow-hidden text-left bg-[#EFEAE2]">
            {/* Layer 1: WhatsApp subtle wallpaper */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity: activeChannel === 'whatsapp' ? 1 : 0,
                scale: activeChannel === 'whatsapp' ? 1 : 1.035,
              }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 bg-[#EFEAE2] will-change-[opacity,transform]"
            >
              {!waBgFailed && (
                <img
                  src={WHATSAPP_WALLPAPER_URL}
                  alt=""
                  onError={() => setWaBgFailed(true)}
                  className="select-none w-full h-full object-cover opacity-50"
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 86% 12%, rgba(16,185,129,0.14) 0%, transparent 56%)',
                }}
              />
            </motion.div>

            {/* Layer 2: Instagram silk lavender-blush DM backdrop */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity: activeChannel === 'instagram' ? 1 : 0,
                scale: activeChannel === 'instagram' ? 1 : 1.035,
              }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 will-change-[opacity,transform]"
              style={{
                background:
                  'radial-gradient(circle at 12% 14%, rgba(251,146,60,0.19) 0%, transparent 48%), radial-gradient(circle at 88% 18%, rgba(236,72,153,0.22) 0%, transparent 52%), radial-gradient(circle at 52% 96%, rgba(139,92,246,0.20) 0%, transparent 58%), linear-gradient(155deg, #FDF9FC 0%, #F7EFFA 52%, #FDF2F8 100%)',
              }}
            >
              <div
                className="absolute inset-0 opacity-[0.26]"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(192,38,211,0.24) 0.75px, transparent 0.75px)',
                  backgroundSize: '18px 18px',
                }}
              />
            </motion.div>

            {/* Layer 3: Telegram sky-meadow backdrop */}
            <motion.div
              aria-hidden="true"
              initial={false}
              animate={{
                opacity: activeChannel === 'telegram' ? 1 : 0,
                scale: activeChannel === 'telegram' ? 1 : 1.035,
              }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0 will-change-[opacity,transform]"
              style={{
                background:
                  'radial-gradient(circle at 16% 18%, rgba(56,189,248,0.28) 0%, transparent 52%), radial-gradient(circle at 82% 84%, rgba(52,211,153,0.22) 0%, transparent 55%), linear-gradient(152deg, #D5EBFB 0%, #E7F6EC 48%, #CBE5F6 100%)',
              }}
            >
              <div
                className="absolute inset-0 opacity-[0.24]"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(14,116,144,0.26) 0.85px, transparent 0.85px)',
                  backgroundSize: '16px 16px',
                }}
              />
            </motion.div>

            {/* Magical soft aurora bloom veil sweeping gently during each channel transition */}
            {!reduceMotion && (
              <motion.div
                key={`veil-${activeChannel}-${cycleToken}`}
                aria-hidden="true"
                initial={{ opacity: 0.42, scale: 0.9 }}
                animate={{ opacity: 0, scale: 1.25 }}
                transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
                style={{ background: channelTheme.veilGradient }}
                className="pointer-events-none absolute inset-0 z-10"
              />
            )}

            {/* Luminous perimeter light sweep traveling from bottom edge up to the optical fibers */}
            <svg
              aria-hidden="true"
              viewBox="0 0 320 160"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
              fill="none"
            >
              {!reduceMotion && isBorderSweeping && (
                <>
                  <motion.path
                    key={`sweep-left-${cycleToken}-${activeChannel}`}
                    d="M 160 159 H 24 Q 1 159 1 136 V 24 Q 1 1 24 1 H 160"
                    stroke={channelTheme.sweepStroke}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0.22, pathOffset: 0, opacity: 0.9 }}
                    animate={{ pathOffset: 0.86, opacity: [0.4, 1, 0.85] }}
                    transition={{ duration: 0.92, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <motion.path
                    key={`sweep-right-${cycleToken}-${activeChannel}`}
                    d="M 160 159 H 296 Q 319 159 319 136 V 24 Q 319 1 296 1 H 160"
                    stroke={channelTheme.sweepStroke}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0.22, pathOffset: 0, opacity: 0.9 }}
                    animate={{ pathOffset: 0.86, opacity: [0.4, 1, 0.85] }}
                    transition={{ duration: 0.92, ease: [0.22, 1, 0.36, 1] }}
                  />
                </>
              )}
            </svg>

            {/* Whisper-light borderless floating channel label (no white header strip!) */}
            <div className="pointer-events-none absolute top-2.5 left-3.5 z-20 flex items-center gap-1.5">
              <AnimatePresence mode="wait">
                <motion.span
                  key={activeChannel}
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center gap-1.5"
                >
                  <MobileChannelGlyph channel={activeChannel} className="w-3.5 h-3.5 shrink-0 drop-shadow-[0_1px_2px_rgba(15,23,42,0.14)]" />
                  <span
                    className={`text-[10.5px] font-semibold tracking-[-0.01em] leading-none transition-colors duration-700 ${channelTheme.labelClass}`}
                  >
                    {channelTheme.label}
                  </span>
                </motion.span>
              </AnimatePresence>
            </div>

            {/* Live full-bleed chat reply preview (zero text input box) */}
            <div className="relative z-10 px-3.5 pt-7 pb-3 h-full flex flex-col justify-center">
              <AnimatePresence mode="wait">
                {activeKind === 'voice' && (
                  <motion.div
                    key={`chat-voice-${activeChannel}`}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col gap-2"
                  >
                    <div
                      className={`self-end rounded-[15px] rounded-tr-[5px] px-2.5 py-1.5 flex items-center gap-2 max-w-[80%] transition-colors duration-700 ${outgoingBubbleClass}`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          activeChannel === 'instagram'
                            ? 'bg-white text-fuchsia-600'
                            : activeChannel === 'telegram'
                              ? 'bg-[#2AABEE] text-white'
                              : 'bg-[#16A34A] text-white'
                        }`}
                      >
                        <Play className="w-2.5 h-2.5 fill-current ml-0.5" aria-hidden="true" />
                      </span>
                      <div className="flex items-center gap-[2px] h-3.5" aria-hidden="true">
                        {[5, 10, 7, 13, 9, 12, 6, 11, 8, 5].map((h, i) => (
                          <span
                            key={i}
                            style={{ height: `${h}px` }}
                            className={`w-[2px] rounded-full ${
                              activeChannel === 'instagram'
                                ? i < 6
                                  ? 'bg-white'
                                  : 'bg-white/45'
                                : activeChannel === 'telegram'
                                  ? i < 6
                                    ? 'bg-[#2AABEE]'
                                    : 'bg-[#2AABEE]/40'
                                  : i < 6
                                    ? 'bg-[#16A34A]'
                                    : 'bg-[#16A34A]/45'
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`text-[8.5px] font-medium tabular-nums ${outgoingMetaClass}`}>
                        0:04
                      </span>
                    </div>

                    <motion.div
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 6 }}
                      animate={{
                        opacity: isReplyVisible ? 1 : 0.28,
                        scale: isReplyVisible ? 1 : 0.97,
                        y: isReplyVisible ? 0 : 4,
                      }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      className={`self-start rounded-[15px] rounded-tl-[5px] px-3 py-1.5 max-w-[88%] ${incomingBubbleClass}`}
                    >
                      <p className="text-[10.5px] leading-[1.35] text-slate-900">
                        {copy.chatVoiceReplyBefore}{' '}
                        <span className="font-semibold">{copy.chatVoiceReplyHighlight}</span>{' '}
                        {copy.chatVoiceReplyAfter}
                      </p>
                      <div className="mt-0.5 flex items-center justify-end gap-1 leading-none">
                        <span className="text-[8px] text-slate-400">10:24</span>
                        <CheckCheck className={`w-2.5 h-2.5 ${checkTintClass}`} aria-hidden="true" />
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {activeKind === 'image' && (
                  <motion.div
                    key={`chat-image-${activeChannel}`}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col gap-2"
                  >
                    <div
                      className={`self-end rounded-[15px] rounded-tr-[5px] p-1 flex items-center gap-2 max-w-[80%] transition-colors duration-700 ${outgoingBubbleClass}`}
                    >
                      <img
                        src={whiteCourtSneaker}
                        alt={`Sneaker sent in ${channelTheme.label}`}
                        className="w-10 h-10 rounded-[10px] object-cover shrink-0"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="pr-2 text-[9.5px] font-medium leading-tight">
                        {copy.chatImageQuestion}
                      </span>
                    </div>

                    <motion.div
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 6 }}
                      animate={{
                        opacity: isReplyVisible ? 1 : 0.28,
                        scale: isReplyVisible ? 1 : 0.97,
                        y: isReplyVisible ? 0 : 4,
                      }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      className={`self-start rounded-[15px] rounded-tl-[5px] px-3 py-1.5 max-w-[88%] ${incomingBubbleClass}`}
                    >
                      <p className="text-[10.5px] leading-[1.35] text-slate-900">
                        <span className="font-semibold">{copy.chatImageReplyHighlight}</span>{' '}
                        {copy.chatImageReplyAfter}
                      </p>
                      <div className="mt-0.5 flex items-center justify-end gap-1 leading-none">
                        <span className="text-[8px] text-slate-400">10:24</span>
                        <CheckCheck className={`w-2.5 h-2.5 ${checkTintClass}`} aria-hidden="true" />
                      </div>
                    </motion.div>
                  </motion.div>
                )}

                {activeKind === 'text' && (
                  <motion.div
                    key={`chat-text-${activeChannel}`}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                    className="flex flex-col gap-2"
                  >
                    <div
                      className={`self-end rounded-[15px] rounded-tr-[5px] px-3 py-1.5 max-w-[82%] transition-colors duration-700 ${outgoingBubbleClass}`}
                    >
                      <p className="text-[10.5px] leading-[1.3]">
                        {copy.chatTextQuestion}
                      </p>
                    </div>

                    <motion.div
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 6 }}
                      animate={{
                        opacity: isReplyVisible ? 1 : 0.28,
                        scale: isReplyVisible ? 1 : 0.97,
                        y: isReplyVisible ? 0 : 4,
                      }}
                      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                      className={`self-start rounded-[15px] rounded-tl-[5px] px-3 py-1.5 max-w-[88%] ${incomingBubbleClass}`}
                    >
                      <p className="text-[10.5px] leading-[1.35] text-slate-900">
                        {copy.chatTextReplyBefore}{' '}
                        <span className="font-semibold">{copy.chatTextReplyHighlight}</span>{' '}
                        {copy.chatTextReplyAfter}
                      </p>
                      <div className="mt-0.5 flex items-center justify-end gap-1 leading-none">
                        <span className="text-[8px] text-slate-400">10:24</span>
                        <CheckCheck className={`w-2.5 h-2.5 ${checkTintClass}`} aria-hidden="true" />
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Borderless caption + interactive channel dots right below the hanging chat */}
      <div className="mt-3 px-1 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5">
          <span
            style={{ backgroundColor: channelTheme.portColor }}
            className="w-1.5 h-1.5 rounded-full transition-colors duration-700"
          />
          <span className="text-[11px] font-semibold tracking-[-0.01em] text-slate-700">
            {copy.howBotReplies}
          </span>
        </span>

        <div
          role="tablist"
          aria-label="Preview chat platform"
          className="inline-flex items-center gap-2.5"
        >
          {MOBILE_CHANNEL_ORDER.map((ch, idx) => {
            const isSelected = ch === activeChannel;
            return (
              <button
                key={ch}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-label={`Preview ${MOBILE_CHANNEL_META[ch].label}`}
                title={MOBILE_CHANNEL_META[ch].label}
                onClick={() => handleSelectChannel(idx)}
                className={`cursor-pointer transition-all duration-500 focus-visible:outline-none ${
                  isSelected
                    ? 'opacity-100 scale-115'
                    : 'opacity-40 hover:opacity-75 scale-95'
                }`}
              >
                <MobileChannelGlyph channel={ch} className="w-[17px] h-[17px]" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type PipelineStageIndex = 0 | 1 | 2 | 3 | 4;

const PIPELINE_THUMBS = [
  { src: whiteCourtSneaker, alt: 'Sneaker product image' },
  { src: catHeadphones, alt: 'Headphones product image' },
  { src: catWatch, alt: 'Watch product image' },
];

// Bottom (01) -> Top (05) zig-zag staircase optical curves inside viewBox 320x356
const STAIR_SEGMENTS = [
  'M 94 314 C 150 314, 168 242, 224 242', // 01 -> 02
  'M 224 242 C 168 242, 150 172, 94 172', // 02 -> 03
  'M 94 172 C 150 172, 168 102, 224 102', // 03 -> 04
  'M 224 102 C 204 72, 174 68, 160 56',   // 04 -> 05
];

function MobilePipelineStaircaseSection({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: MobilePresentationCopy;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, { amount: 0.25 });
  const [stage, setStage] = useState<PipelineStageIndex>(reduceMotion ? 4 : 0);
  const [tick, setTick] = useState(0);
  const steps = copy.pipelineSteps;

  useEffect(() => {
    if (reduceMotion) {
      setStage(4);
      return;
    }
    if (!isInView) return;

    const timer = window.setTimeout(() => {
      setStage((prev) => (((prev + 1) % 5) as PipelineStageIndex));
      setTick((prev) => prev + 1);
    }, stage === 4 ? 2200 : 1250);

    return () => window.clearTimeout(timer);
  }, [stage, isInView, reduceMotion]);

  const handleSelectStage = (idx: PipelineStageIndex) => {
    setStage(idx);
    setTick((prev) => prev + 1);
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="mobile-pipeline-title"
      className="md:hidden w-full px-5 pt-7 pb-12 text-center [content-visibility:auto] [contain-intrinsic-size:500px]"
    >
      <h2
        id="mobile-pipeline-title"
        className="text-[1.25rem] leading-[1.24] tracking-[-0.025em] font-semibold not-italic text-slate-950 max-w-[20ch] mx-auto"
      >
        {copy.pipelineTitle}
      </h2>
      <p className="mt-2.5 text-[12.5px] leading-[1.58] tracking-[-0.005em] text-slate-600 max-w-[35ch] mx-auto">
        {copy.pipelineDesc}
      </p>

      {/* Ascending zig-zag optical staircase (01 bottom -> 05 top) */}
      <div className="relative mt-6 w-full max-w-[360px] h-[356px] mx-auto select-none">
        {/* Continuous winding optical staircase thread (zero SVG blur filter for instant mobile fps) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 356"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
          fill="none"
        >
          {STAIR_SEGMENTS.map((d, idx) => {
            const isTraversed = stage > idx;
            const isCurrent = stage === idx + 1;

            return (
              <g key={d}>
                {/* Faint structural guide */}
                <path
                  d={d}
                  stroke="#10B981"
                  strokeOpacity={isTraversed ? 0.22 : 0.1}
                  strokeWidth={isTraversed ? 3.2 : 2}
                  strokeLinecap="round"
                />
                {/* Crisp optical core */}
                <path
                  d={d}
                  stroke="#10B981"
                  strokeOpacity={isTraversed ? 0.68 : 0.28}
                  strokeWidth={isTraversed ? 1.4 : 1}
                  strokeLinecap="round"
                  strokeDasharray={isTraversed ? undefined : '3 4'}
                />

                {/* Lightweight dual-stroke luminous packet traveling UP to the active step */}
                {!reduceMotion && isInView && isCurrent && (
                  <>
                    <motion.path
                      key={`stair-halo-${idx}-${tick}`}
                      d={d}
                      stroke={idx === 2 ? '#38BDF8' : '#34D399'}
                      strokeOpacity="0.4"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                      initial={{ pathLength: 0.28, pathOffset: 0, opacity: 0.9 }}
                      animate={{ pathOffset: 0.78, opacity: [0.45, 0.95, 0.7] }}
                      transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.path
                      key={`stair-pulse-${idx}-${tick}`}
                      d={d}
                      stroke={idx === 2 ? '#7DD3FC' : '#A7F3D0'}
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      initial={{ pathLength: 0.24, pathOffset: 0, opacity: 1 }}
                      animate={{ pathOffset: 0.78, opacity: [0.65, 1, 0.85] }}
                      transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </>
                )}
              </g>
            );
          })}

          {/* Subtle ascending directional chevrons tucked softly on each slope */}
          <g stroke="#10B981" strokeOpacity="0.48" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 156 276 L 161 273 L 158 279" />
            <path d="M 164 205 L 159 202 L 162 208" />
            <path d="M 156 135 L 161 132 L 158 138" />
          </g>
        </svg>

        {/* STEP 05 (TOP): Soft luminous floating API + URL Endpoint */}
        <button
          type="button"
          onClick={() => handleSelectStage(4)}
          className="absolute top-1 left-1/2 -translate-x-1/2 w-[264px] text-left cursor-pointer focus-visible:outline-none z-10"
        >
          <motion.div
            animate={
              reduceMotion || !isInView
                ? undefined
                : stage === 4
                  ? { y: [-3, -5, -3], scale: 1.025 }
                  : { y: [0, -2.5, 0], scale: 1 }
            }
            transition={
              stage === 4
                ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }
            }
            className={`relative rounded-[18px] px-3.5 py-2.5 text-slate-900 transition-shadow duration-500 will-change-transform ${
              stage === 4
                ? 'bg-gradient-to-br from-[#ECFDF5] via-white to-[#F0F9FF] shadow-[0_14px_28px_-12px_rgba(16,185,129,0.42),0_0_0_1.5px_rgba(16,185,129,0.48)]'
                : 'bg-gradient-to-br from-[#F4FCF8] via-[#FFFDFA] to-[#F3F9FD] shadow-[0_10px_22px_-12px_rgba(15,23,42,0.16)] ring-1 ring-emerald-900/[0.11]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span className="text-[9px] font-semibold text-emerald-700 tabular-nums">
                  {steps[4].num}
                </span>
                <span className="text-[11px] font-semibold tracking-[-0.01em] text-slate-900 truncate">
                  {steps[4].label}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-700 shrink-0">
                <span
                  className={`w-1.5 h-1.5 rounded-full bg-emerald-500 ${
                    stage === 4 && isInView && !reduceMotion ? 'animate-pulse' : ''
                  }`}
                />
                {steps[4].sub}
              </span>
            </div>
            <p className="mt-1 font-mono text-[9.5px] leading-none text-slate-600 truncate">
              <span className="font-semibold text-emerald-700">GET</span> /api/v1/catalog · cdn.botvex.io
            </p>
          </motion.div>
        </button>

        {/* STEP 04 (UPPER RIGHT): Images become slender snake-like moving URL ribbons */}
        <button
          type="button"
          onClick={() => handleSelectStage(3)}
          className="absolute top-[74px] right-0 w-[166px] text-right cursor-pointer focus-visible:outline-none z-10"
        >
          <div className="flex items-center justify-end gap-1.5 mb-1">
            <span className="text-[9px] font-semibold text-sky-600 tabular-nums">
              {steps[3].num}
            </span>
            <span
              className={`text-[10.5px] font-semibold leading-none transition-colors duration-300 ${
                stage === 3 ? 'text-slate-950' : 'text-slate-700'
              }`}
            >
              {steps[3].label}
            </span>
          </div>

          <motion.div
            animate={
              reduceMotion
                ? undefined
                : stage === 3
                  ? { y: -2, scale: 1.03 }
                  : { y: 0, scale: 1 }
            }
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-end gap-1.5 will-change-transform"
          >
            {/* Undulating thin snake-like URL ribbons flowing in sequence */}
            <svg
              aria-hidden="true"
              viewBox="0 0 160 28"
              className="w-[154px] h-[26px] overflow-visible"
              fill="none"
            >
              <path
                d="M 4 8 Q 28 1, 52 8 T 100 8 T 156 8"
                stroke="#0EA5E9"
                strokeOpacity="0.22"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <motion.path
                d="M 4 8 Q 28 1, 52 8 T 100 8 T 156 8"
                stroke="#0284C7"
                strokeWidth="1.6"
                strokeLinecap="round"
                initial={{ pathLength: 0.36, pathOffset: 0 }}
                animate={
                  reduceMotion || !isInView
                    ? { pathLength: 0.36, pathOffset: 0.3 }
                    : { pathLength: 0.36, pathOffset: [0, 1] }
                }
                transition={{
                  duration: stage === 3 ? 1.35 : 2.6,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
              <path
                d="M 10 21 Q 34 27, 58 21 T 106 21 T 156 21"
                stroke="#10B981"
                strokeOpacity="0.2"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <motion.path
                d="M 10 21 Q 34 27, 58 21 T 106 21 T 156 21"
                stroke="#059669"
                strokeWidth="1.45"
                strokeLinecap="round"
                initial={{ pathLength: 0.32, pathOffset: 0.35 }}
                animate={
                  reduceMotion || !isInView
                    ? { pathLength: 0.32, pathOffset: 0.5 }
                    : { pathLength: 0.32, pathOffset: [0.35, 1.35] }
                }
                transition={{
                  duration: stage === 3 ? 1.55 : 2.9,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            </svg>
            <span className="font-mono text-[8.5px] leading-none text-slate-600 whitespace-nowrap">
              …/01.webp → …/02.webp
            </span>
          </motion.div>
        </button>

        {/* STEP 03 (MIDDLE LEFT): AI Mapping (mini photo with corner scanner brackets & field tags) */}
        <button
          type="button"
          onClick={() => handleSelectStage(2)}
          className="absolute top-[144px] left-0 w-[166px] text-left cursor-pointer focus-visible:outline-none z-10"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[9px] font-semibold text-emerald-700 tabular-nums">
              {steps[2].num}
            </span>
            <span
              className={`text-[10.5px] font-semibold leading-none transition-colors duration-300 ${
                stage === 2 ? 'text-slate-950' : 'text-slate-700'
              }`}
            >
              {steps[2].label}
            </span>
          </div>

          <motion.div
            animate={
              reduceMotion
                ? undefined
                : stage === 2
                  ? { y: -2, scale: 1.03 }
                  : { y: 0, scale: 1 }
            }
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2 will-change-transform"
          >
            <div className="relative w-10 h-10 rounded-[10px] overflow-hidden shrink-0 shadow-[0_6px_14px_-6px_rgba(16,185,129,0.45)]">
              <img
                src={whiteCourtSneaker}
                alt="AI-mapped product preview"
                className="w-full h-full object-cover scale-[1.06]"
                loading="lazy"
                decoding="async"
              />
              <span aria-hidden="true" className="absolute top-0.5 left-0.5 w-2 h-2 border-t-[1.5px] border-l-[1.5px] border-emerald-400 rounded-tl-[2px]" />
              <span aria-hidden="true" className="absolute top-0.5 right-0.5 w-2 h-2 border-t-[1.5px] border-r-[1.5px] border-emerald-400 rounded-tr-[2px]" />
              <span aria-hidden="true" className="absolute bottom-0.5 left-0.5 w-2 h-2 border-b-[1.5px] border-l-[1.5px] border-emerald-400 rounded-bl-[2px]" />
              <span aria-hidden="true" className="absolute bottom-0.5 right-0.5 w-2 h-2 border-b-[1.5px] border-r-[1.5px] border-emerald-400 rounded-br-[2px]" />
              {!reduceMotion && isInView && stage === 2 && (
                <motion.span
                  key={`ai-scan-${tick}`}
                  aria-hidden="true"
                  initial={{ y: '-100%' }}
                  animate={{ y: '340%' }}
                  transition={{ duration: 0.95, ease: 'easeInOut' }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-transparent via-emerald-300/60 to-transparent"
                />
              )}
            </div>
            <div className="min-w-0 flex flex-col gap-0.5 leading-tight">
              <span className="text-[9.5px] font-semibold text-slate-900 truncate">
                {copy.pipelineAiSample}
              </span>
              <span className="text-[8.5px] font-medium text-emerald-700 truncate">
                {steps[2].sub}
              </span>
            </div>
          </motion.div>
        </button>

        {/* STEP 02 (LOWER RIGHT): Compression (smaller, lighter WebP miniatures) */}
        <button
          type="button"
          onClick={() => handleSelectStage(1)}
          className="absolute top-[218px] right-0 w-[166px] text-right cursor-pointer focus-visible:outline-none z-10"
        >
          <div className="flex items-center justify-end gap-1.5 mb-1.5">
            <span className="text-[9px] font-semibold text-emerald-700 tabular-nums">
              {steps[1].num}
            </span>
            <span
              className={`text-[10.5px] font-semibold leading-none transition-colors duration-300 ${
                stage === 1 ? 'text-slate-950' : 'text-slate-700'
              }`}
            >
              {steps[1].label}
            </span>
          </div>

          <motion.div
            animate={
              reduceMotion
                ? undefined
                : stage === 1
                  ? { y: -2, scale: 1.03 }
                  : { y: 0, scale: 1 }
            }
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-end gap-1 will-change-transform"
          >
            <div className="flex items-center justify-end gap-1.5">
              {PIPELINE_THUMBS.map((thumb, idx) => (
                <motion.img
                  key={thumb.alt}
                  src={thumb.src}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  animate={
                    reduceMotion
                      ? undefined
                      : stage === 1
                        ? { scale: [1.18, 0.82, 0.92] }
                        : { scale: 0.92 }
                  }
                  transition={{
                    duration: 0.55,
                    delay: idx * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`w-[22px] h-[22px] rounded-[6px] object-cover transition-shadow duration-300 ${
                    stage === 1
                      ? 'shadow-[0_0_0_1.5px_rgba(16,185,129,0.65),0_6px_12px_-4px_rgba(16,185,129,0.45)]'
                      : 'shadow-[0_4px_10px_-5px_rgba(15,23,42,0.32)]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[8.5px] font-semibold text-emerald-700 tabular-nums leading-none">
              {copy.pipelineCompressStat}
            </span>
          </motion.div>
        </button>

        {/* STEP 01 (BOTTOM LEFT): Raw borderless tiny images */}
        <button
          type="button"
          onClick={() => handleSelectStage(0)}
          className="absolute bottom-2 left-0 w-[166px] text-left cursor-pointer focus-visible:outline-none z-10"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <span className="text-[9px] font-semibold text-slate-500 tabular-nums">
              {steps[0].num}
            </span>
            <span
              className={`text-[10.5px] font-semibold leading-none transition-colors duration-300 ${
                stage === 0 ? 'text-slate-950' : 'text-slate-700'
              }`}
            >
              {steps[0].label}
            </span>
          </div>

          <motion.div
            animate={
              reduceMotion
                ? undefined
                : stage === 0
                  ? { y: -2, scale: 1.03 }
                  : { y: 0, scale: 1 }
            }
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start gap-1 will-change-transform"
          >
            <div className="flex items-center gap-1.5">
              {PIPELINE_THUMBS.map((thumb, idx) => (
                <motion.img
                  key={thumb.alt}
                  src={thumb.src}
                  alt={thumb.alt}
                  loading="lazy"
                  decoding="async"
                  animate={
                    reduceMotion || !isInView
                      ? undefined
                      : stage === 0
                        ? { y: [0, -3, 0] }
                        : { y: 0 }
                  }
                  transition={{
                    duration: 1.1,
                    delay: idx * 0.1,
                    ease: 'easeInOut',
                  }}
                  className="w-[30px] h-[30px] rounded-[8px] object-cover shadow-[0_6px_14px_-6px_rgba(15,23,42,0.34)]"
                />
              ))}
            </div>
            <span className="text-[8.5px] font-medium text-slate-500 tabular-nums leading-none">
              {steps[0].sub}
            </span>
          </motion.div>
        </button>
      </div>
    </section>
  );
}

function MobileFaqAccordionSection({
  reduceMotion,
  copy,
}: {
  reduceMotion: boolean | null;
  copy: MobilePresentationCopy;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      aria-labelledby="mobile-faq-title"
      className="md:hidden w-full px-5 pt-4 pb-10 text-left [content-visibility:auto] [contain-intrinsic-size:520px]"
    >
      <div className="text-center mb-5">
        <h2
          id="mobile-faq-title"
          className="text-[1.22rem] leading-[1.24] tracking-[-0.025em] font-semibold not-italic text-slate-950"
        >
          {copy.faqTitle}
        </h2>
        <p className="mt-1.5 text-[12.5px] leading-[1.55] text-slate-600 max-w-[32ch] mx-auto">
          {copy.faqDesc}
        </p>
      </div>

      <div className="w-full max-w-[390px] mx-auto divide-y divide-emerald-950/[0.08] border-y border-emerald-950/[0.08]">
        {copy.faqItems.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer focus-visible:outline-none"
              >
                <span
                  className={`text-[13px] font-medium leading-[1.38] tracking-[-0.01em] transition-colors duration-200 ${
                    isOpen ? 'text-emerald-800' : 'text-slate-900'
                  }`}
                >
                  {item.question}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-300 ${
                    isOpen ? 'rotate-180 text-emerald-700' : ''
                  }`}
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    key="answer"
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pb-4 pr-5 text-[12.5px] leading-[1.6] text-slate-600">
                      {item.answer}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function MobileCleanFooter({
  onOpenWorkspace,
  onOpenDocumentation,
  copy,
}: {
  onOpenWorkspace: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
  copy: MobilePresentationCopy;
}) {
  return (
    <footer
      aria-label="BotVex API documentation, legal policies, and credits"
      className="md:hidden w-full px-5 pt-9 pb-12 border-t border-emerald-950/[0.09] text-left [content-visibility:auto] [contain-intrinsic-size:380px]"
    >
      <div className="w-full max-w-[390px] mx-auto">
        {/* Clean 2-column directory: Legal & Content only (no plan-specific links) */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8">
          <section aria-labelledby="mobile-footer-legal" className="min-w-0">
            <h2
              id="mobile-footer-legal"
              className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-900 mb-3"
            >
              {copy.footerLegalHeading}
            </h2>
            <ul className="space-y-2">
              {FOOTER_LEGAL_LINKS.map((item) => (
                <li key={item.id}>
                  <a
                    href={getCanonicalLegalDocPath(item.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenDocumentation(item.id);
                    }}
                    className="block text-[12px] leading-[1.35] text-slate-600 hover:text-slate-950 transition-colors"
                  >
                    {copy.footerLegalLabels[item.id] ?? item.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="mobile-footer-content" className="min-w-0">
            <h2
              id="mobile-footer-content"
              className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-900 mb-3"
            >
              {copy.footerContentHeading}
            </h2>
            <ul className="space-y-2">
              {FOOTER_DOCUMENTATION_LINKS.map((item) => (
                <li key={item.id}>
                  <a
                    href={getCanonicalLegalDocPath(item.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenDocumentation(item.id);
                    }}
                    className="block text-[12px] leading-[1.35] text-slate-600 hover:text-slate-950 transition-colors"
                  >
                    {copy.footerDocLabels[item.id] ?? item.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Clean credits block */}
        <div className="mt-9 pt-6 border-t border-emerald-950/[0.08] flex flex-col items-start gap-2.5">
          <button
            type="button"
            onClick={onOpenWorkspace}
            aria-label="Go to BotVex API workspace"
            className="inline-flex items-center cursor-pointer focus-visible:outline-none rounded-md py-0.5"
          >
            <SearchLinkLogo onDarkBackground={false} size="sm" />
          </button>

          <div className="space-y-1 text-[11.5px] text-slate-500">
            <p className="font-medium text-slate-700">
              © 2026 BotVex API · {copy.footerBuiltBy}{' '}
              <a
                href={getCanonicalLegalDocPath('company')}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenDocumentation('company');
                }}
                className="text-emerald-800 hover:underline underline-offset-4"
              >
                Search Link Core
              </a>
            </p>
            <p>{copy.footerAllRights}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

const MOBILE_GEO_LOCALE_CACHE_KEY = 'botvex_geo_locale_v1';

function normalizeSupportedLocale(raw: unknown): SupportedLocale | null {
  if (raw === 'es' || raw === 'pt' || raw === 'en') return raw;
  return null;
}

export function DashboardPresentationPage({
  isAuthenticated,
  onOpenAuth,
  onOpenWorkspace,
  onOpenPlans,
  onOpenDocumentation,
}: DashboardPresentationPageProps) {
  const shouldReduceMotion = useReducedMotion();
  const { locale: globalLocale, source: globalLocaleSource } = useI18n();
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(min-width: 768px)').matches;
  });

  const [geoLocale, setGeoLocale] = useState<SupportedLocale>(() => {
    if (typeof window === 'undefined') return 'en';
    try {
      const cached = normalizeSupportedLocale(
        window.sessionStorage.getItem(MOBILE_GEO_LOCALE_CACHE_KEY),
      );
      if (cached) return cached;
    } catch {
      // Ignore storage access issues
    }
    return 'en';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || globalLocaleSource === 'manual') return;
    try {
      const cached = normalizeSupportedLocale(
        window.sessionStorage.getItem(MOBILE_GEO_LOCALE_CACHE_KEY),
      );
      if (cached) {
        setGeoLocale(cached);
        return;
      }
    } catch {
      // Ignore storage access issues
    }

    let active = true;
    fetch(resolveApiUrl('/api/locale?geo=1'), { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { locale?: unknown } | null) => {
        if (!active) return;
        const resolved = normalizeSupportedLocale(data?.locale) ?? 'en';
        setGeoLocale(resolved);
        try {
          window.sessionStorage.setItem(MOBILE_GEO_LOCALE_CACHE_KEY, resolved);
        } catch {
          // Ignore storage quota issues
        }
      })
      .catch(() => {
        // Universal English fallback already active
      });

    return () => {
      active = false;
    };
  }, [globalLocaleSource]);

  const activeLocale: SupportedLocale =
    globalLocaleSource === 'manual' ? globalLocale : geoLocale;
  const mobileCopy =
    MOBILE_PRESENTATION_COPY[activeLocale] ?? MOBILE_PRESENTATION_COPY.en;
  const desktopCopy =
    DESKTOP_PRESENTATION_COPY[activeLocale] ?? DESKTOP_PRESENTATION_COPY.en;

  const handlePrimaryStart = () => {
    if (isAuthenticated) {
      onOpenWorkspace();
    } else {
      onOpenAuth();
    }
  };

  const handleBrandClick = () => {
    if (isAuthenticated) {
      onOpenWorkspace();
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#F6F1EA] lg:bg-white text-slate-900 flex flex-col">
      {/* Desktop-only ambient mint canvas; mobile uses warm pale ivory (#F6F1EA) */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none select-none fixed inset-0 z-0"
        style={{
          backgroundColor: '#f4fbf7',
          backgroundImage:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />
      {/* Transparent Top Bar Floating Directly on the Page Surface (No Box) */}
      <header className="relative z-40 w-full bg-transparent">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={handleBrandClick}
            aria-label="BotVex API home"
            className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md py-1"
          >
            <SearchLinkLogo onDarkBackground={false} size="sm" />
          </button>

          <nav
            aria-label="Documentation and legal navigation"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-[13.5px] font-medium text-slate-600"
          >
            <a
              href={getCanonicalLegalDocPath('implementation-guide')}
              onClick={(e) => {
                e.preventDefault();
                onOpenDocumentation('implementation-guide');
              }}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:underline"
            >
              {desktopCopy.nav.guides}
            </a>
            {onOpenPlans && (
              <a
                href={PLANS_PATH}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenPlans();
                }}
                className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:underline"
              >
                {desktopCopy.nav.pricing}
              </a>
            )}
            <a
              href={getCanonicalLegalDocPath('subscriptions')}
              onClick={(e) => {
                e.preventDefault();
                onOpenDocumentation('subscriptions');
              }}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:underline"
            >
              {desktopCopy.nav.quotas}
            </a>
            <a
              href={getCanonicalLegalDocPath('privacy')}
              onClick={(e) => {
                e.preventDefault();
                onOpenDocumentation('privacy');
              }}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:underline"
            >
              {desktopCopy.nav.privacy}
            </a>
            <a
              href={getCanonicalLegalDocPath('terms')}
              onClick={(e) => {
                e.preventDefault();
                onOpenDocumentation('terms');
              }}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:underline"
            >
              {desktopCopy.nav.terms}
            </a>
            <a
              href={getCanonicalLegalDocPath('contact')}
              onClick={(e) => {
                e.preventDefault();
                onOpenDocumentation('contact');
              }}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:underline"
            >
              {desktopCopy.nav.contact}
            </a>
          </nav>

          <div className="shrink-0 ml-auto md:ml-0">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="px-3 py-1 min-h-[28px] md:px-4 md:py-1.5 md:min-h-[34px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[11px] md:text-[12.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
            >
              <span className="md:hidden">
                {isAuthenticated ? mobileCopy.openWorkspace : mobileCopy.getStarted}
              </span>
              <span className="hidden md:inline">
                {isAuthenticated ? desktopCopy.nav.openWorkspace : desktopCopy.nav.getStarted}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Flow */}
      <main className="relative z-10 flex-1 w-full">
        {/* Mobile-only first section: compact upright title, target platform logos, and concise summary */}
        <section
          aria-labelledby="mobile-hero-title"
          className="md:hidden w-full px-5 pt-4 pb-6 text-center"
        >
          <h1
            id="mobile-hero-title"
            className="text-[1.4rem] leading-[1.24] tracking-[-0.025em] font-semibold not-italic text-slate-950 max-w-[19ch] mx-auto"
          >
            {mobileCopy.heroTitle}
          </h1>

          <div
            role="list"
            aria-label="Supported platforms"
            className="mt-4 flex items-center justify-center gap-4"
          >
            <span
              role="listitem"
              aria-label="WhatsApp"
              title="WhatsApp"
              className="inline-flex items-center justify-center shrink-0"
            >
              <WhatsAppLogoIcon className="w-6 h-6" />
            </span>
            <span
              role="listitem"
              aria-label="Telegram"
              title="Telegram"
              className="inline-flex items-center justify-center shrink-0"
            >
              <TelegramLogoIcon className="w-6 h-6" />
            </span>
            <span
              role="listitem"
              aria-label="Instagram"
              title="Instagram"
              className="inline-flex items-center justify-center shrink-0"
            >
              <InstagramLogoIcon className="w-6 h-6" />
            </span>
            <span
              role="listitem"
              aria-label="Discord"
              title="Discord"
              className="inline-flex items-center justify-center shrink-0"
            >
              <DiscordLogoIcon className="w-6 h-6" />
            </span>
            <span
              role="listitem"
              aria-label="n8n"
              title="n8n"
              className="inline-flex items-center justify-center shrink-0"
            >
              <N8nLogoIcon className="w-6 h-6" />
            </span>
            <span
              role="listitem"
              aria-label="Make"
              title="Make"
              className="inline-flex items-center justify-center shrink-0"
            >
              <MakeLogoIcon className="w-6 h-6" />
            </span>
          </div>

          <p className="mt-4 text-[13px] leading-[1.6] tracking-[-0.005em] text-slate-600 font-normal not-italic max-w-[36ch] mx-auto">
            {mobileCopy.heroDesc}
          </p>

          <MobileOpticalFiberShowcase
            reduceMotion={shouldReduceMotion}
            copy={mobileCopy}
          />
        </section>

        {/* Mobile-only second section: ascending staircase pipeline */}
        <MobilePipelineStaircaseSection
          reduceMotion={shouldReduceMotion}
          copy={mobileCopy}
        />

        {/* Mobile-only third section: ultra-clean stacked FAQ accordion */}
        <MobileFaqAccordionSection
          reduceMotion={shouldReduceMotion}
          copy={mobileCopy}
        />

        {/* Mobile-only minimal 2-column footer (Legal + Content only) & credits */}
        <MobileCleanFooter
          onOpenWorkspace={handleBrandClick}
          onOpenDocumentation={onOpenDocumentation}
          copy={mobileCopy}
        />

        {/* Desktop/tablet-only sections (skipped on mobile so phones stay ultra-lightweight) */}
        {isDesktop && (
          <div className="hidden md:block">
            {/* 1. First Screen Stage — Hero Copy + 5 Fanned Distinct Chat Cards */}
            <section
              aria-labelledby="dashboard-hero-title"
              className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-8 sm:pt-8 sm:pb-14 lg:min-h-[calc(100dvh-72px)] lg:flex lg:items-center"
            >
          <div className="w-full grid grid-cols-1 min-[1200px]:grid-cols-12 items-center gap-4 sm:gap-8 min-[1200px]:gap-8">
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.45,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="min-[1200px]:col-span-4 space-y-2.5 sm:space-y-6 max-w-xl"
            >
              <div className="space-y-2.5 sm:space-y-4">
                <h1
                  id="dashboard-hero-title"
                  className="text-[clamp(2.15rem,3.4vw,3.1rem)] font-semibold tracking-[-0.03em] leading-[1.06] text-slate-950 [text-wrap:balance]"
                >
                  {desktopCopy.hero.title}
                </h1>

                <p className="text-[15px] sm:text-[15.5px] leading-[1.6] sm:leading-[1.65] text-slate-600 max-w-[44ch]">
                  {desktopCopy.hero.desc}
                </p>
              </div>

              <div className="hidden md:flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={handlePrimaryStart}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_26px_-10px_rgba(15,23,42,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                >
                  <span>{isAuthenticated ? desktopCopy.nav.openWorkspace : desktopCopy.nav.getStarted}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={handlePrimaryStart}
                  className="inline-flex items-center gap-1.5 py-2 text-[13.5px] font-medium text-slate-700 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isAuthenticated ? desktopCopy.hero.openWorkspaceLower : desktopCopy.hero.signIn}</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              <p className="text-[12px] text-slate-500">
                {desktopCopy.hero.metaLine}
              </p>
            </motion.div>

            <div className="min-[1200px]:col-span-8 w-full">
              <div className="-mx-4 px-4 md:mx-0 md:px-0">
                <div
                  role="group"
                  aria-label="Supported messaging platforms visual showcase"
                  className="flex flex-nowrap items-center justify-start md:justify-center gap-3.5 md:gap-2.5 xl:gap-3 overflow-x-auto md:overflow-visible px-3 pt-4 pb-8 md:py-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {FAN_CARDS.map((card) => {
                    const cardCopy = desktopCopy.hero.fanCards[card.id];
                    const localizedCard: FanCardSpec = cardCopy
                      ? {
                          ...card,
                          subline: cardCopy.subline,
                          userPrompt: cardCopy.userPrompt,
                          botIntro: cardCopy.botIntro,
                          inputPlaceholder: cardCopy.inputPlaceholder,
                          items: [
                            { ...card.items[0], title: cardCopy.itemTitles[0] },
                            { ...card.items[1], title: cardCopy.itemTitles[1] },
                          ],
                        }
                      : card;
                    return <StaticChatFanCard key={card.id} card={localizedCard} />;
                  })}
                </div>
              </div>

              <p className="-mt-1 md:mt-1 text-center min-[1200px]:text-right text-[11.5px] text-slate-500">
                WhatsApp · Instagram · Telegram · Messenger · Discord
              </p>
            </div>
          </div>
        </section>

        {/* 2. Scroll-Triggered Cloud Consumption & Infinite Miniatures Stream */}
        <CloudConsumptionSection
          reduceMotion={shouldReduceMotion}
          copy={desktopCopy.cloud}
        />

        {/* 3. Scroll-Triggered Automated URL Search & Rounded Thumbnail Grid Showcase */}
        <UrlSearchExtractionSection
          reduceMotion={shouldReduceMotion}
          copy={desktopCopy.urlExtraction}
        />

        {/* 4. Scroll-Triggered Three-Agent Vision & Light Endpoint Mapping */}
        <MultiAgentMappingSection
          reduceMotion={shouldReduceMotion}
          copy={desktopCopy.multiAgent}
        />

        {/* 5. Scroll-Triggered Express AI Image Studio Sweep Transformation */}
        <StudioImageEditingSection
          reduceMotion={shouldReduceMotion}
          copy={desktopCopy.studio}
        />

        {/* 6. Auto-Spotlighting Interactive Q&A List */}
        <FaqSpotlightSection
          reduceMotion={shouldReduceMotion}
          isAuthenticated={isAuthenticated}
          onPrimaryStart={handlePrimaryStart}
          onOpenDocumentation={onOpenDocumentation}
          copy={desktopCopy.faq}
          navCopy={desktopCopy.nav}
          faqItems={mobileCopy.faqItems}
        />
          </div>
        )}
      </main>

      {/* Final Credits, Logo & Complete Documentation / Legal Directory Footer (desktop/tablet only while mobile is being redesigned) */}
      {isDesktop && (
        <div className="hidden md:block">
          <DashboardFooter
            onOpenWorkspace={handleBrandClick}
            onOpenPlans={onOpenPlans}
            onOpenDocumentation={onOpenDocumentation}
            copy={desktopCopy.footer}
            sharedCopy={mobileCopy}
          />
        </div>
      )}
    </div>
  );
}
