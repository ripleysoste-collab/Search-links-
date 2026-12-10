import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import {
  Aperture,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  FileCode2,
  Globe,
  Layers,
  Paperclip,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import carElectricSedan from '../assets/images/car_electric_sedan_1795004872845.jpg';
import carLuxurySuv from '../assets/images/car_luxury_suv_1795004873558.jpg';
import catBurger from '../assets/images/cat_burger_1794774386629.jpg';
import catChair from '../assets/images/cat_chair_1794774388745.jpg';
import catHeadphones from '../assets/images/cat_headphones_1794774386382.jpg';
import catMug from '../assets/images/cat_mug_1794774389939.jpg';
import catPerfume from '../assets/images/cat_perfume_1794774388613.jpg';
import catPizza from '../assets/images/cat_pizza_1794774388665.jpg';
import catPlant from '../assets/images/cat_plant_1794774389702.jpg';
import catSunglasses from '../assets/images/cat_sunglasses_1794774388676.jpg';
import catWatch from '../assets/images/cat_watch_1794774386848.jpg';
import ff01Cheeseburger from '../assets/images/ff_01_cheeseburger.jpg';
import ff02PepperoniPizza from '../assets/images/ff_02_pepperoni_pizza.jpg';
import ff03FrenchFries from '../assets/images/ff_03_french_fries.jpg';
import ff04HotDog from '../assets/images/ff_04_hot_dog.jpg';
import ff05FriedChicken from '../assets/images/ff_05_fried_chicken.jpg';
import ff06BuffaloWings from '../assets/images/ff_06_buffalo_wings.jpg';
import ff07OnionRings from '../assets/images/ff_07_onion_rings.jpg';
import ff08StreetTacos from '../assets/images/ff_08_street_tacos.jpg';
import ff09ChickenBurrito from '../assets/images/ff_09_chicken_burrito.jpg';
import ff10ChickenQuesadilla from '../assets/images/ff_10_chicken_quesadilla.jpg';
import ff11ChickenWrap from '../assets/images/ff_11_chicken_wrap.jpg';
import ff12ClubSandwich from '../assets/images/ff_12_club_sandwich.jpg';
import ff13SubSandwich from '../assets/images/ff_13_sub_sandwich.jpg';
import ff14ChocolateShake from '../assets/images/ff_14_chocolate_shake.jpg';
import ff15GlazedDonut from '../assets/images/ff_15_glazed_donut.jpg';
import gamingKeyboardMate from '../assets/images/gaming_keyboard_mate_1795004873748.jpg';
import officeErgonomicChair from '../assets/images/office_ergonomic_chair_1795004874135.jpg';
import prodBotanicalCandle from '../assets/images/prod_botanical_candle_1796855017746.jpg';
import prodCeramicLamp from '../assets/images/prod_ceramic_lamp_1796855015961.jpg';
import prodEspressoBag from '../assets/images/prod_espresso_bag_1796855017155.jpg';
import prodGoldChronograph from '../assets/images/prod_gold_chronograph_1796855461805.jpg';
import prodLeatherTote from '../assets/images/prod_leather_tote_1796855016650.jpg';
import prodLinenBackpack from '../assets/images/prod_linen_backpack_1796855461478.jpg';
import prodMatchaTin from '../assets/images/prod_matcha_tin_1796855460857.jpg';
import prodOliveOilBottle from '../assets/images/prod_olive_oil_bottle_1796855462261.jpg';
import prodSculpturalVase from '../assets/images/prod_sculptural_vase_1796855461591.jpg';
import prodVintageCamera from '../assets/images/prod_vintage_camera_1796855017258.jpg';
import prodVinylTurntable from '../assets/images/prod_vinyl_turntable_1796855460901.jpg';
import skincareSerumGlass from '../assets/images/skincare_serum_glass_1795004874985.jpg';
import whiteCourtSneaker from '../assets/images/white_court_sneaker_1795003832742.jpg';
import whiteRunnerSneaker from '../assets/images/white_runner_sneaker_1795003832857.jpg';
import {
  InstagramLogoIcon,
  TelegramLogoIcon,
  WhatsAppLogoIcon,
} from './ChannelTestLogos';
import { PLANS_PATH, getCanonicalLegalDocPath } from '../lib/appRoutes';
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
    storeName: 'Terracotta Coffee',
    subline: 'WhatsApp Catalog',
    userPrompt: 'Specialty beans & mugs?',
    botIntro: 'Freshly roasted in stock:',
    inputPlaceholder: 'Message',
    timestamp: '10:42',
    desktopArcClass: 'md:-rotate-[5deg] md:translate-y-5 md:z-10',
    mobileArcClass: 'max-md:-rotate-[2.5deg] max-md:translate-y-2',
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
    mobileArcClass: 'max-md:-rotate-[1deg] max-md:translate-y-0.5',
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
    mobileArcClass: 'max-md:rotate-0 max-md:-translate-y-1 max-md:z-20',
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
    mobileArcClass: 'max-md:rotate-[1deg] max-md:translate-y-0.5',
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
    mobileArcClass: 'max-md:rotate-[2.5deg] max-md:translate-y-2',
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
          loading="eager"
          decoding="sync"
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
}: {
  reduceMotion: boolean | null;
}) {
  return (
    <motion.section
      id="cloud-stream"
      aria-labelledby="cloud-stream-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative w-full py-10 sm:py-14 lg:py-16"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-[12.5px] font-medium text-emerald-700">
            Live Cloud Consumption & Asset Delivery
          </p>
          <h2
            id="cloud-stream-heading"
            className="text-[clamp(1.75rem,3vw,2.65rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
          >
            Ingested in the cloud, emitted as real catalog media.
          </h2>
          <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-slate-600 max-w-[54ch]">
            Every catalog image is compressed to WebP, absorbed into global edge
            storage, and streamed in real time to your API endpoints.
          </p>
        </div>
      </div>

      {/* Large Open Background Cloud Emission Stage */}
      <div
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
          className="pointer-events-none absolute left-2 sm:left-8 lg:left-14 top-1/2 -translate-y-1/2 w-[220px] h-[220px] sm:w-[320px] sm:h-[320px] lg:w-[400px] lg:h-[400px] rounded-full bg-emerald-400/18 blur-3xl z-0"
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
              reduceMotion
                ? undefined
                : {
                    scale: [1, 1.028, 1],
                  }
            }
            transition={
              reduceMotion
                ? undefined
                : {
                    duration: 3.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
            }
            className="relative w-[178px] sm:w-[258px] md:w-[300px] lg:w-[355px] xl:w-[395px] will-change-transform"
          >
            {!reduceMotion && (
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
                  <stop offset="55%" stopColor="#f4fbf7" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#e6f7ef" stopOpacity="0.88" />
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
            loading="eager"
            decoding="sync"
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
}: {
  reduceMotion: boolean | null;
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
      ? 'Entering store address...'
      : phase === 'searching'
        ? 'Scanning storefront for product frames...'
        : phase === 'hiding'
          ? 'Preparing next store scan...'
          : `${visibleCount} product images isolated`;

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
      className="relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20"
    >
      {/* Editorial Heading */}
      <div className="max-w-2xl mx-auto text-center space-y-3 mb-8 sm:mb-10">
        <p className="text-[12.5px] font-medium text-emerald-700">
          Automated URL Discovery
        </p>
        <h2
          id="url-extraction-heading"
          className="text-[clamp(1.75rem,3vw,2.65rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
        >
          Search any store link. Extract every product cleanly.
        </h2>
        <p className="text-[14.5px] sm:text-[15.5px] leading-[1.6] text-slate-600">
          Paste a website address and watch Search Link locate, isolate, and
          organize high-resolution storefront photography automatically.
        </p>
      </div>

      {/* Large Animated Search Bar + Bottom Magnifying Glass */}
      <div className="max-w-3xl mx-auto flex flex-col items-center">
        <div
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
          <span className="hidden sm:inline-block text-[12px] font-medium text-slate-400 shrink-0">
            Storefront URL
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

          <p className="text-[12.5px] font-medium text-slate-500 tabular-nums">
            {searchSubtitle}
          </p>
        </div>
      </div>

      {/* 20 Discovered Product Frames — 10 across x 2 rows on desktop, 5x4 tablet, 4x5 mobile */}
      <div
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

const AGENT_PIPELINE_STAGES = [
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
] as const;

function MultiAgentMappingSection({
  reduceMotion,
}: {
  reduceMotion: boolean | null;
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
      className="relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Editorial Explanation & 3-Stage Agent Flow */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-[12.5px] font-medium text-emerald-700">
              Three-Agent Vision Pipeline
            </p>
            <h2
              id="multi-agent-heading"
              className="text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
            >
              Raw product photos turned into clean catalog schemas.
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[48ch]">
              Three coordinated AI vision agents analyze isolated imagery,
              normalize titles, categories, and descriptions, and publish
              production JSON with zero manual tagging.
            </p>
          </div>

          <div className="divide-y divide-slate-900/[0.08]">
            {AGENT_PIPELINE_STAGES.map((stage, idx) => {
              const isActive = reduceMotion ? idx === 2 : agentStep === idx;
              return (
                <div
                  key={stage.index}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3.5 transition-opacity duration-300"
                >
                  <span
                    className={`text-[12.5px] font-semibold tabular-nums pt-0.5 shrink-0 transition-colors duration-300 ${
                      isActive ? 'text-emerald-700' : 'text-slate-400'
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
                        loading="eager"
                        decoding="sync"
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
                  <p className="text-slate-400">{'{'}</p>
                  <div className="pl-3 space-y-1.5">
                    <motion.p
                      animate={{
                        opacity: agentStep >= 0 ? 1 : 0.45,
                        x: agentStep === 0 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"title"</span>
                      <span className="text-slate-400">: </span>
                      <span className="text-slate-950 font-medium">
                        "{currentSample.title}"
                      </span>
                      <span className="text-slate-400">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 1 ? 1 : 0.45,
                        x: agentStep === 1 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"category"</span>
                      <span className="text-slate-400">: </span>
                      <span className="text-slate-900">
                        "{currentSample.category}"
                      </span>
                      <span className="text-slate-400">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 1 ? 1 : 0.45,
                        x: agentStep === 1 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"subcategory"</span>
                      <span className="text-slate-400">: </span>
                      <span className="text-slate-900">
                        "{currentSample.subcategory}"
                      </span>
                      <span className="text-slate-400">,</span>
                    </motion.p>
                    <motion.p
                      animate={{
                        opacity: agentStep >= 2 ? 1 : 0.45,
                        x: agentStep === 2 && !reduceMotion ? 3 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      <span className="text-emerald-700">"description"</span>
                      <span className="text-slate-400">: </span>
                      <span className="text-slate-700">
                        "{currentSample.description}"
                      </span>
                      <span className="text-slate-400">,</span>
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
                      <span className="text-slate-400">: </span>
                      <span className="text-emerald-800">
                        "https://cdn.botvexapi.com/{currentSample.webpSlug}"
                      </span>
                    </motion.p>
                  </div>
                  <p className="text-slate-400">{'}'}</p>
                </motion.div>
              </AnimatePresence>

              <div className="pt-2.5 border-t border-emerald-900/[0.1] flex items-center justify-between gap-2 text-[11.5px] text-slate-500">
                <span>Structured by 3 AI Agents</span>
                <span className="text-emerald-700 font-medium">
                  Schema Validated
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

const STUDIO_HIGHLIGHTS = [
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
] as const;

function StudioImageEditingSection({
  reduceMotion,
}: {
  reduceMotion: boolean | null;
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
      className="relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-14 sm:pb-28"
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
                      loading="eager"
                      decoding="sync"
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
                    {currentEdit.prompt}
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
            <p className="text-[12.5px] font-medium text-emerald-700">
              Express AI Image Studio
            </p>
            <h2
              id="studio-editing-heading"
              className="text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
            >
              Upgrade ordinary product photos into studio assets.
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[48ch]">
              Harmonize natural studio lighting, replace cluttered backdrops, and
              sync lighter WebP frames directly into your live API endpoints.
            </p>
          </div>

          <div className="divide-y divide-slate-900/[0.08]">
            {STUDIO_HIGHLIGHTS.map((item) => (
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

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ENTRIES: FaqEntry[] = [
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
    id: 'url-extraction',
    question: 'How does pasting a store URL build an API automatically?',
    answer:
      'Paste any public storefront, Shopify, WooCommerce, or custom catalog URL into BotVex API. Our automated crawler inspects product pages, discards broken or blank thumbnails, normalizes visuals to square WebP frames, and publishes structured JSON behind a single REST endpoint.',
  },
  {
    id: 'multi-agent-ai',
    question: 'What do the three AI vision agents actually handle?',
    answer:
      'The first agent analyzes pixel texture, product shape, and visual context; the second validates category hierarchies, strips noisy storefront clutter, and standardizes multilingual fields; the third locks the strict JSON schema and syncs updates straight to your live API endpoints.',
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

function FaqSpotlightSection({
  reduceMotion,
  isAuthenticated,
  onPrimaryStart,
  onOpenDocumentation,
}: {
  reduceMotion: boolean | null;
  isAuthenticated: boolean;
  onPrimaryStart: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const hasEntered = useInView(sectionRef, { once: true, amount: 0.1 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (reduceMotion || !hasEntered || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FAQ_ENTRIES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [hasEntered, isPaused, reduceMotion]);

  return (
    <motion.section
      ref={sectionRef}
      id="faq"
      aria-labelledby="faq-section-heading"
      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: reduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 sm:pt-10 sm:pb-28"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left Sticky Column: Editorial Context & Action */}
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-5">
          <div className="space-y-3">
            <p className="text-[12.5px] font-medium text-emerald-700">
              Questions & Answers
            </p>
            <h2
              id="faq-section-heading"
              className="text-[clamp(1.75rem,3vw,2.6rem)] font-semibold tracking-[-0.025em] leading-[1.12] text-slate-950 [text-wrap:balance]"
            >
              Clear answers before you ship.
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] leading-[1.65] text-slate-600 max-w-[40ch]">
              Everything automation builders ask about n8n, Make, messaging
              bots, WebP delivery speeds, traffic limits, and agency setups.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onPrimaryStart}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[40px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_26px_-10px_rgba(15,23,42,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
            >
              <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onOpenDocumentation('implementation-guide')}
              className="inline-flex items-center gap-1.5 py-2 text-[13px] font-medium text-emerald-800 hover:text-emerald-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Read implementation guide</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Column: Vertical Spotlight List (One Below Another, Active Enlarges Smoothly) */}
        <div
          className="lg:col-span-8 space-y-2"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsPaused(false);
            }
          }}
        >
          {FAQ_ENTRIES.map((entry, idx) => {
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
                className={`relative overflow-hidden rounded-2xl transition-colors duration-300 ${
                  isActive
                    ? 'bg-white/65 backdrop-blur-sm border border-emerald-500/25 shadow-[0_22px_48px_-20px_rgba(6,78,59,0.18)] z-10'
                    : 'bg-transparent border border-transparent border-b-emerald-900/[0.08] rounded-none hover:bg-emerald-950/[0.02]'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isActive}
                  aria-controls={`faq-panel-${entry.id}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`w-full text-left flex items-start justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-2xl transition-[padding] duration-300 ${
                    isActive
                      ? 'px-5 pt-5 pb-3 sm:px-6 sm:pt-6 sm:pb-3.5'
                      : 'px-3 py-3.5 sm:px-4 sm:py-4'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`tabular-nums font-mono shrink-0 transition-all duration-300 ${
                        isActive
                          ? 'text-[13px] font-semibold text-emerald-700 pt-1'
                          : 'text-[12px] font-medium text-slate-400 pt-0.5'
                      }`}
                    >
                      {numLabel}
                    </span>
                    <span
                      className={`leading-snug tracking-[-0.015em] transition-all duration-300 ${
                        isActive
                          ? 'text-[16.5px] sm:text-[18.5px] font-semibold text-slate-950'
                          : 'text-[14px] sm:text-[15px] font-medium text-slate-600'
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
                        : 'text-slate-400'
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
                      <div className="px-5 pb-5 pl-12 sm:px-6 sm:pb-6 sm:pl-14 pr-6 sm:pr-10">
                        <p className="text-[13.5px] sm:text-[14.5px] leading-[1.7] text-slate-700">
                          {entry.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {isActive && !reduceMotion && !isPaused && (
                  <div className="mx-5 sm:mx-6 mb-0.5 h-[2px] rounded-full bg-emerald-950/[0.06] overflow-hidden">
                    <motion.div
                      key={`${entry.id}-progress`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 3.7, ease: 'linear' }}
                      style={{ transformOrigin: '0% 50%' }}
                      className="h-full w-full bg-emerald-500/75"
                    />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
}

const FOOTER_LEGAL_LINKS: Array<{ id: LegalDocId; label: string }> = [
  { id: 'privacy', label: 'Privacy & Usage Policy' },
  { id: 'terms', label: 'Terms & Conditions' },
  { id: 'content', label: 'Content Policy' },
  { id: 'cookies', label: 'Cookie Policy' },
  { id: 'liability', label: 'Intellectual Property & Liability' },
  { id: 'agency-liability', label: 'Agency Mode Liability' },
  { id: 'company', label: 'Search Link Core (Company)' },
];

const FOOTER_DOCUMENTATION_LINKS: Array<{ id: LegalDocId; label: string }> = [
  { id: 'implementation-guide', label: 'Implementation Manual (No-Code & API)' },
  { id: 'catalog-extraction', label: 'Catalog Extraction & URLs' },
  { id: 'image-edit', label: 'AI Image Editing Docs' },
  { id: 'traffic', label: 'Traffic & Security Controls' },
  { id: 'agency', label: 'Agency & Developer Mode' },
  { id: 'agency-guide', label: 'Agency Mode Practical Guide' },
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
}: {
  onOpenWorkspace: () => void;
  onOpenPlans?: () => void;
  onOpenDocumentation: (docId: LegalDocId) => void;
}) {
  return (
    <footer
      aria-label="BotVex API documentation, legal policies, and credits"
      className="relative z-10 w-full border-t border-emerald-900/[0.09]"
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
              Visual catalog REST APIs, multi-agent indexing, and edge WebP
              delivery built for conversational commerce and workflow automation.
            </p>

            <div className="pt-2 space-y-1 text-[12px] text-slate-500">
              <p className="font-medium text-slate-700">
                © 2026 BotVex API · Built by{' '}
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
              <p>Structured visual endpoints for modern chat & workflow engines.</p>
            </div>
          </div>

          {/* Right Directory (Separated by Generous Space): Legal, Content, Docs & Subscriptions */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-10">
            <section aria-labelledby="footer-legal-heading" className="min-w-0">
              <h2
                id="footer-legal-heading"
                className="text-[13px] font-semibold text-slate-950 mb-3.5"
              >
                Legal & Content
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
                      {item.label}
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
                Documentation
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
                      {item.label}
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
                Subscriptions & Plans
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
                      Compare Plans & Quotas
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
                      {item.label}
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

export function DashboardPresentationPage({
  isAuthenticated,
  onOpenAuth,
  onOpenWorkspace,
  onOpenPlans,
  onOpenDocumentation,
}: DashboardPresentationPageProps) {
  const shouldReduceMotion = useReducedMotion();

  // Eagerly decode all bundled product photos so animations never flash empty frames
  useEffect(() => {
    if (typeof window === 'undefined') return;
    ALL_PRODUCT_ASSETS.forEach((asset) => {
      const preloader = new window.Image();
      preloader.decoding = 'async';
      preloader.src = asset.src;
    });
  }, []);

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
      {/* Transparent Top Bar Floating Directly on the Mint Interface (No White Box) */}
      <header className="relative z-40 w-full bg-transparent">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2.5 sm:gap-8">
          <button
            type="button"
            onClick={onOpenWorkspace}
            aria-label="Open BotVex API workspace"
            className="whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-md py-1"
          >
            <SearchLinkLogo onDarkBackground={false} size="sm" />
          </button>

          <nav
            aria-label="Documentation and legal navigation"
            className="flex items-center gap-3 sm:gap-6 lg:gap-7 text-[12px] sm:text-[13.5px] font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onOpenDocumentation('implementation-guide')}
              className="py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Guides
            </button>
            <button
              type="button"
              onClick={() => onOpenDocumentation('subscriptions')}
              className="hidden sm:inline-block py-2 hover:text-slate-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
            >
              Quotas
            </button>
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

      {/* Main Page Flow */}
      <main className="relative z-10 flex-1 w-full">
        {/* 1. First Screen Stage — Hero Copy + 5 Fanned Distinct Chat Cards */}
        <section
          aria-labelledby="dashboard-hero-title"
          className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 sm:pt-8 sm:pb-14 lg:min-h-[calc(100dvh-72px)] lg:flex lg:items-center"
        >
          <div className="w-full grid grid-cols-1 min-[1200px]:grid-cols-12 items-center gap-10 min-[1200px]:gap-8">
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
          </div>
        </section>

        {/* 2. Scroll-Triggered Cloud Consumption & Infinite Miniatures Stream */}
        <CloudConsumptionSection reduceMotion={shouldReduceMotion} />

        {/* 3. Scroll-Triggered Automated URL Search & Rounded Thumbnail Grid Showcase */}
        <UrlSearchExtractionSection reduceMotion={shouldReduceMotion} />

        {/* 4. Scroll-Triggered Three-Agent Vision & Light Endpoint Mapping */}
        <MultiAgentMappingSection reduceMotion={shouldReduceMotion} />

        {/* 5. Scroll-Triggered Express AI Image Studio Sweep Transformation */}
        <StudioImageEditingSection reduceMotion={shouldReduceMotion} />

        {/* 6. Auto-Spotlighting Interactive Q&A List */}
        <FaqSpotlightSection
          reduceMotion={shouldReduceMotion}
          isAuthenticated={isAuthenticated}
          onPrimaryStart={handlePrimaryStart}
          onOpenDocumentation={onOpenDocumentation}
        />
      </main>

      {/* Final Credits, Logo & Complete Documentation / Legal Directory Footer */}
      <DashboardFooter
        onOpenWorkspace={onOpenWorkspace}
        onOpenPlans={onOpenPlans}
        onOpenDocumentation={onOpenDocumentation}
      />
    </div>
  );
}
