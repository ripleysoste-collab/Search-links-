import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Image as ImageIcon } from 'lucide-react';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import { useI18n } from '../lib/i18n';
import {
  buildAmbientChatScript,
  extractOrganizationCatalogPool,
  type AmbientCatalogItem,
  type AmbientChatExchange,
  type AmbientChatScript,
} from '../lib/orgAmbientChat';

interface OrganizationAmbientBackdropProps {
  services: OrganizationServiceItem[];
  backdropImageSrc: string;
  variant: 'desktop' | 'mobile';
}

type AmbientPhase = 'photo' | 'chat';

/**
 * Calm studio cadence:
 * 1) Hold studio photo for 3.6s
 * 2) Softly cross-dissolve into the pure-white live catalog chat
 * 3) Play greeting -> 1-2 real JSON-driven Q&A turns with product photos -> softly dissolve back
 */
const PHOTO_HOLD_MS = 3600;
const SINGLE_EXCHANGE_CHAT_TOTAL_MS = 8200;
const TWO_EXCHANGE_CHAT_TOTAL_MS = 12800;

const CALM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function AmbientTypingDots({ align }: { align: 'left' | 'right' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -3 }}
      transition={{ duration: 0.22, ease: CALM_EASE }}
      className={`flex ${align === 'right' ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={
          align === 'right'
            ? 'inline-flex items-center gap-1 px-3 py-2 rounded-2xl rounded-br-sm bg-blue-600/[0.08] border border-blue-500/15'
            : 'inline-flex items-center gap-1 px-3 py-2 rounded-2xl rounded-bl-sm bg-slate-50/95 border border-slate-200/80'
        }
      >
        {[0, 1, 2].map((dotIdx) => (
          <motion.span
            key={dotIdx}
            className={
              align === 'right'
                ? 'w-1.5 h-1.5 rounded-full bg-blue-500/55'
                : 'w-1.5 h-1.5 rounded-full bg-slate-400/75'
            }
            animate={{ opacity: [0.35, 1, 0.35], scale: [0.9, 1.08, 0.9] }}
            transition={{
              duration: 1.05,
              repeat: Infinity,
              delay: dotIdx * 0.16,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

function AmbientProductThumbnail({
  item,
  variant,
}: {
  item: AmbientCatalogItem;
  variant: 'desktop' | 'mobile';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [item.imageUrl]);

  const sizeClass = variant === 'desktop' ? 'w-12 h-12' : 'w-11 h-11';

  return (
    <div
      className={`${sizeClass} rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70 shrink-0 flex items-center justify-center`}
    >
      {failed ? (
        <ImageIcon className="w-4 h-4 text-slate-400" aria-hidden="true" />
      ) : (
        <img
          src={item.imageUrl}
          alt={item.name}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
}

function AmbientExchangeFrame({
  exchange,
  showUserTyping,
  showUserQuestion,
  showBotTyping,
  showBotReply,
  variant,
}: {
  exchange: AmbientChatExchange;
  showUserTyping: boolean;
  showUserQuestion: boolean;
  showBotTyping: boolean;
  showBotReply: boolean;
  variant: 'desktop' | 'mobile';
}) {
  return (
    <div className="flex flex-col gap-2">
      {/* User slot: typing indicator smoothly yields to actual JSON question */}
      <AnimatePresence mode="wait" initial={false}>
        {showUserTyping ? (
          <AmbientTypingDots key={`u-dots-${exchange.id}`} align="right" />
        ) : showUserQuestion ? (
          <motion.div
            key={`u-msg-${exchange.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.42, ease: CALM_EASE }}
            className="flex justify-end"
          >
            <div className="max-w-[84%] rounded-2xl rounded-br-sm bg-blue-600/[0.08] border border-blue-500/15 px-3.5 py-2 text-[11.5px] sm:text-[12px] font-medium leading-snug text-slate-800">
              {exchange.userQuestion}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Assistant slot: typing indicator smoothly yields to text + real product image */}
      <AnimatePresence mode="wait" initial={false}>
        {showBotTyping ? (
          <AmbientTypingDots key={`b-dots-${exchange.id}`} align="left" />
        ) : showBotReply ? (
          <motion.div
            key={`b-msg-${exchange.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.48, ease: CALM_EASE }}
            className="flex justify-start"
          >
            <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-slate-50/95 border border-slate-200/80 p-2.5 space-y-1.5 shadow-[0_6px_20px_-10px_rgba(15,23,42,0.14)]">
              <p className="px-0.5 text-[11.5px] sm:text-[12px] leading-snug text-slate-700">
                {exchange.assistantReply}
              </p>
              <div className="rounded-xl bg-white border border-slate-200/75 p-1.5 flex items-center gap-2.5">
                <AmbientProductThumbnail
                  item={exchange.item}
                  variant={variant}
                />
                <div className="min-w-0 flex-1 pr-1">
                  <p className="text-[11.5px] sm:text-[12px] font-semibold text-slate-900 truncate">
                    {exchange.item.name}
                  </p>
                  <p className="text-[10.5px] text-slate-500 truncate">
                    {[exchange.item.category, exchange.item.serviceName]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function OrganizationAmbientBackdrop({
  services,
  backdropImageSrc,
  variant,
}: OrganizationAmbientBackdropProps) {
  const { locale } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const catalogPool = useMemo(
    () => extractOrganizationCatalogPool(services),
    [services],
  );
  const catalogSignature = useMemo(
    () =>
      catalogPool
        .map((item) => `${item.serviceId}:${item.id}:${item.name}:${item.imageUrl}`)
        .join('|'),
    [catalogPool],
  );
  const hasCatalogMedia = catalogPool.length > 0;

  const [phase, setPhase] = useState<AmbientPhase>('photo');
  const [activeScript, setActiveScript] = useState<AmbientChatScript | null>(null);
  const [chatStage, setChatStage] = useState<number>(0);

  const recentIdsRef = useRef<Set<string>>(new Set());
  const servicesRef = useRef(services);
  servicesRef.current = services;

  useEffect(() => {
    if (!hasCatalogMedia || shouldReduceMotion) {
      setPhase('photo');
      setActiveScript(null);
      setChatStage(0);
      return;
    }

    let cancelled = false;
    const timers: number[] = [];

    const clearTimers = () => {
      while (timers.length > 0) {
        const id = timers.pop();
        if (id !== undefined) window.clearTimeout(id);
      }
    };

    const schedule = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(() => {
        if (!cancelled) fn();
      }, delayMs);
      timers.push(id);
    };

    const runCycle = () => {
      clearTimers();
      setPhase('photo');
      setChatStage(0);

      schedule(PHOTO_HOLD_MS, () => {
        const nextScript = buildAmbientChatScript(servicesRef.current, {
          locale,
          recentIds: recentIdsRef.current,
          maxExchanges: 2,
        });

        if (!nextScript || nextScript.exchanges.length === 0) {
          schedule(PHOTO_HOLD_MS, runCycle);
          return;
        }

        const nextRecent = new Set<string>();
        for (const ex of nextScript.exchanges) {
          nextRecent.add(ex.item.id);
        }
        recentIdsRef.current = nextRecent;

        setActiveScript(nextScript);
        setChatStage(0);
        setPhase('chat');

        const hasSecondTurn = nextScript.exchanges.length > 1;
        const chatDuration = hasSecondTurn
          ? TWO_EXCHANGE_CHAT_TOTAL_MS
          : SINGLE_EXCHANGE_CHAT_TOTAL_MS;

        // Calm scene choreography:
        // 1: Greeting intro + user typing preview
        // 2..5: Smooth cross into Turn 1 Q&A + product photo
        // 6..9: Smooth cross into Turn 2 Q&A + 2nd product photo
        schedule(260, () => setChatStage(1)); // Greeting bubble enters
        schedule(1800, () => setChatStage(2)); // Scene switches cleanly to Turn 1: User typing
        schedule(2500, () => setChatStage(3)); // User 1 asks JSON question
        schedule(3400, () => setChatStage(4)); // Bot 1 typing dots
        schedule(4150, () => setChatStage(5)); // Bot 1 replies with 1st real photo

        if (hasSecondTurn) {
          schedule(7350, () => setChatStage(6)); // Scene switches cleanly to Turn 2: User typing
          schedule(8050, () => setChatStage(7)); // User 2 asks follow-up question
          schedule(8950, () => setChatStage(8)); // Bot 2 typing dots
          schedule(9700, () => setChatStage(9)); // Bot 2 replies with 2nd real photo
        }

        schedule(chatDuration, runCycle);
      });
    };

    runCycle();

    return () => {
      cancelled = true;
      clearTimers();
    };
  }, [hasCatalogMedia, shouldReduceMotion, catalogSignature, locale]);

  const firstExchange = activeScript?.exchanges[0] ?? null;
  const secondExchange = activeScript?.exchanges[1] ?? null;
  const sceneKey =
    chatStage < 2
      ? 'intro'
      : chatStage < 6 || !secondExchange
        ? 'turn-1'
        : 'turn-2';

  const containerClass =
    variant === 'desktop'
      ? 'pointer-events-none select-none absolute inset-x-0 top-0 pt-2 h-[41%] min-h-[215px] max-h-[345px] z-0 overflow-hidden bg-white'
      : 'pointer-events-none select-none absolute inset-0 z-0 overflow-hidden bg-white';

  const stageSizeClass =
    variant === 'desktop'
      ? 'relative w-full h-full'
      : 'relative w-full h-[38dvh] min-h-[215px] max-h-[320px] overflow-hidden';

  return (
    <div
      aria-hidden="true"
      data-testid="org-ambient-backdrop"
      data-ambient-phase={phase}
      data-ambient-has-catalog={hasCatalogMedia ? 'true' : 'false'}
      className={containerClass}
    >
      <div className={stageSizeClass}>
        <AnimatePresence mode="sync" initial={false}>
          {phase === 'photo' || !activeScript ? (
            <motion.div
              key="org-backdrop-photo"
              initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.99 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.95,
                ease: CALM_EASE,
              }}
              className="absolute inset-0"
            >
              <img
                src={backdropImageSrc}
                alt=""
                aria-hidden="true"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain object-center brightness-[1.03] contrast-[1.02]"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    variant === 'desktop'
                      ? 'radial-gradient(ellipse 78% 72% at 50% 44%, rgba(255,255,255,0) 46%, rgba(255,255,255,0.72) 78%, #ffffff 100%), linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.88) 88%, #ffffff 100%)'
                      : 'radial-gradient(ellipse 80% 72% at 50% 44%, rgba(255,255,255,0) 46%, rgba(255,255,255,0.74) 78%, #ffffff 100%), linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 14%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.88) 88%, #ffffff 100%)',
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="org-backdrop-ambient-chat"
              initial={{ opacity: 0, y: 6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.95, ease: CALM_EASE }}
              className="absolute inset-0 bg-white overflow-hidden"
            >
              {/* Centered strictly in the unobstructed studio band between top bar and org card */}
              <div
                className={
                  variant === 'desktop'
                    ? 'absolute inset-x-0 top-[56px] bottom-[34px] flex items-center justify-center px-8'
                    : 'absolute inset-x-0 top-[54px] bottom-[54px] flex items-center justify-center px-5'
                }
              >
                <div
                  className={
                    variant === 'desktop'
                      ? 'w-full max-w-[460px]'
                      : 'w-full max-w-[360px]'
                  }
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {sceneKey === 'intro' && chatStage >= 1 && (
                      <motion.div
                        key="scene-intro"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.42, ease: CALM_EASE }}
                        className="flex justify-start"
                      >
                        <div className="max-w-[84%] rounded-2xl rounded-bl-sm bg-slate-50/95 border border-slate-200/80 px-3.5 py-2.5 text-[11.5px] sm:text-[12px] leading-snug text-slate-700 shadow-[0_2px_10px_-6px_rgba(15,23,42,0.12)]">
                          {activeScript.greeting}
                        </div>
                      </motion.div>
                    )}

                    {sceneKey === 'turn-1' && firstExchange && (
                      <motion.div
                        key={`scene-turn-1-${firstExchange.id}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.44, ease: CALM_EASE }}
                      >
                        <AmbientExchangeFrame
                          exchange={firstExchange}
                          showUserTyping={chatStage === 2}
                          showUserQuestion={chatStage >= 3}
                          showBotTyping={chatStage === 4}
                          showBotReply={chatStage >= 5}
                          variant={variant}
                        />
                      </motion.div>
                    )}

                    {sceneKey === 'turn-2' && secondExchange && (
                      <motion.div
                        key={`scene-turn-2-${secondExchange.id}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.44, ease: CALM_EASE }}
                      >
                        <AmbientExchangeFrame
                          exchange={secondExchange}
                          showUserTyping={chatStage === 6}
                          showUserQuestion={chatStage >= 7}
                          showBotTyping={chatStage === 8}
                          showBotReply={chatStage >= 9}
                          variant={variant}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
