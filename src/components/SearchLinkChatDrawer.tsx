import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUp, Loader2, Package, RotateCcw, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { resolveApiUrl } from '../lib/apiConfig';
import { getSupabaseAccessToken } from '../lib/supabaseClient';
import { BotVex3DBot } from './BotVex3DBot';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import type { PlanTier } from '../lib/accountActionsClient';

interface ChatProductCard {
  id: string;
  nombre: string;
  categoria: string;
  subcategoria?: string;
  descripcion: string;
  imagen_url: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: ChatProductCard[];
  streaming?: boolean;
  error?: boolean;
}

interface SearchLinkChatDrawerProps {
  service: OrganizationServiceItem | null;
  organizationName: string;
  userId?: string;
  planTier?: PlanTier;
  onClose: () => void;
}

const BOT_STAGE_SIZE = 240;
const TOP_BOT_VISUAL_SIZE = 36;
const MIN_WAITING_VISUAL_MS = 620;

export function SearchLinkChatDrawer({
  service,
  organizationName,
  userId,
  planTier = 'free',
  onClose,
}: SearchLinkChatDrawerProps) {
  const { locale, t } = useI18n();
  const shouldReduceMotion = useReducedMotion();
  const [messagesByService, setMessagesByService] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isWaitingVisual, setIsWaitingVisual] = useState(false);
  const [dailyLimitUsed, setDailyLimitUsed] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [botTransform, setBotTransform] = useState<{
    x: number;
    y: number;
    scale: number;
    ready: boolean;
  }>({ x: 0, y: 0, scale: 1, ready: false });

  const asideRef = useRef<HTMLElement>(null);
  const centerSlotRef = useRef<HTMLDivElement>(null);
  const topSlotRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const waitingStartedAtRef = useRef<number>(0);
  const waitingFinishTimerRef = useRef<number | null>(null);

  const dailyChatLimit =
    planTier === 'pro_max'
      ? 250
      : planTier === 'pro'
        ? 120
        : planTier === 'plus_max'
          ? 50
          : planTier === 'plus'
            ? 20
            : 5;
  const activeMessages = service ? messagesByService[service.id] ?? [] : [];
  const hasMessages = activeMessages.length > 0;
  const showHeroBot = !hasMessages && !isWaitingVisual;

  const clearWaitingTimer = useCallback(() => {
    if (waitingFinishTimerRef.current !== null) {
      window.clearTimeout(waitingFinishTimerRef.current);
      waitingFinishTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearWaitingTimer();
    };
  }, [clearWaitingTimer]);

  useEffect(() => {
    clearWaitingTimer();
    setIsWaitingVisual(false);
  }, [service?.id, clearWaitingTimer]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const storageKey = `searchlink_ia_daily_${userId || 'anon'}`;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { day?: string; used?: number };
        if (
          parsed.day === today &&
          typeof parsed.used === 'number' &&
          parsed.used >= dailyChatLimit
        ) {
          setDailyLimitUsed(true);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }
    setDailyLimitUsed(false);
  }, [userId, service?.id, dailyChatLimit]);

  useEffect(() => {
    if (!service || dailyLimitUsed) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [service?.id, dailyLimitUsed]);

  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [activeMessages, isSending]);

  const measureBotTarget = useCallback(() => {
    const asideEl = asideRef.current;
    if (!asideEl) return;

    const asideRect = asideEl.getBoundingClientRect();
    if (asideRect.width === 0 || asideRect.height === 0) return;

    const targetEl = isWaitingVisual
      ? topSlotRef.current
      : !hasMessages
        ? centerSlotRef.current
        : null;

    if (!targetEl) {
      if (isWaitingVisual) {
        const fallbackCenterX = asideRect.width - 130;
        const fallbackCenterY = 28;
        setBotTransform({
          x: fallbackCenterX - BOT_STAGE_SIZE / 2,
          y: fallbackCenterY - BOT_STAGE_SIZE / 2,
          scale: TOP_BOT_VISUAL_SIZE / BOT_STAGE_SIZE,
          ready: true,
        });
      }
      return;
    }

    const slotRect = targetEl.getBoundingClientRect();
    const targetCenterX = slotRect.left - asideRect.left + slotRect.width / 2;
    const targetCenterY = slotRect.top - asideRect.top + slotRect.height / 2;
    const targetScale = isWaitingVisual
      ? TOP_BOT_VISUAL_SIZE / BOT_STAGE_SIZE
      : Math.min(1, Math.max(0.75, slotRect.width / BOT_STAGE_SIZE));

    setBotTransform({
      x: targetCenterX - BOT_STAGE_SIZE / 2,
      y: targetCenterY - BOT_STAGE_SIZE / 2,
      scale: targetScale,
      ready: true,
    });
  }, [hasMessages, isWaitingVisual]);

  useLayoutEffect(() => {
    if (!service) return;
    measureBotTarget();
  }, [service, measureBotTarget]);

  useEffect(() => {
    if (!service) return;
    const asideEl = asideRef.current;
    if (!asideEl) return;

    const ro = new ResizeObserver(() => {
      measureBotTarget();
    });
    ro.observe(asideEl);
    if (centerSlotRef.current) ro.observe(centerSlotRef.current);
    if (topSlotRef.current) ro.observe(topSlotRef.current);

    window.addEventListener('resize', measureBotTarget);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureBotTarget);
    };
  }, [service, measureBotTarget]);

  const handleResetChat = () => {
    if (!service || isSending) return;
    clearWaitingTimer();
    setIsWaitingVisual(false);
    setMessagesByService((prev) => ({
      ...prev,
      [service.id]: [],
    }));
    if (!dailyLimitUsed) {
      inputRef.current?.focus();
    }
  };

  const updateAssistantMessage = (
    serviceId: string,
    msgId: string,
    updater: (prevMsg: ChatMessage) => ChatMessage,
  ) => {
    setMessagesByService((prev) => ({
      ...prev,
      [serviceId]: (prev[serviceId] ?? []).map((m) =>
        m.id === msgId ? updater(m) : m,
      ),
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!service || isSending || dailyLimitUsed) return;

    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const currentServiceId = service.id;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
    };
    const botMsgId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const placeholderBotMsg: ChatMessage = {
      id: botMsgId,
      role: 'assistant',
      text: '',
      products: [],
      streaming: true,
    };

    const currentHistory = (messagesByService[currentServiceId] ?? [])
      .filter((m) => !m.error && m.text.trim().length > 0)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessagesByService((prev) => ({
      ...prev,
      [currentServiceId]: [
        ...(prev[currentServiceId] ?? []),
        userMsg,
        placeholderBotMsg,
      ],
    }));
    setInputValue('');
    setIsSending(true);
    clearWaitingTimer();
    waitingStartedAtRef.current = Date.now();
    setIsWaitingVisual(true);

    try {
      const accessToken = await getSupabaseAccessToken();
      const res = await fetch(resolveApiUrl('/api/chat'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: trimmed,
          history: currentHistory,
          serviceSlug: service.slug,
          apiKey: service.apiKey,
          serviceName: service.name,
          organizationName,
          userId,
          locale,
          fallbackProducts: (service.products ?? []).map((prod) => ({
            id: prod.id,
            nombre: prod.nombre,
            categoria: prod.categoria,
            subcategoria: prod.subcategoria || prod.categoria,
            descripcion: prod.descripcion,
            imagen_url: prod.url,
            url: prod.url,
          })),
        }),
      });

      const contentType = res.headers.get('content-type') || '';

      if (!contentType.includes('text/event-stream') || !res.body) {
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          reply?: string;
          products?: ChatProductCard[];
          dailyLimitReached?: boolean;
          used?: number;
          limit?: number;
          day?: string;
          error?: string;
        };

        if (res.status === 429 || data.dailyLimitReached) {
          setDailyLimitUsed(true);
          try {
            window.localStorage.setItem(
              `searchlink_ia_daily_${userId || 'anon'}`,
              JSON.stringify({
                day: data.day || new Date().toISOString().slice(0, 10),
                used: data.used ?? data.limit ?? dailyChatLimit,
              }),
            );
          } catch {
            // Ignore storage errors
          }
        }

        if (!res.ok || !data.ok) {
          updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
            ...m,
            streaming: false,
            error: true,
            text: data.error || t.chat.defaultRequestError,
          }));
          return;
        }

        updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
          ...m,
          streaming: false,
          products: Array.isArray(data.products) ? data.products : [],
          text: data.reply || t.chat.defaultSuccessReply,
        }));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuffer += decoder.decode(value, { stream: true });

        let boundaryIdx = sseBuffer.indexOf('\n\n');
        while (boundaryIdx !== -1) {
          const rawBlock = sseBuffer.slice(0, boundaryIdx);
          sseBuffer = sseBuffer.slice(boundaryIdx + 2);

          const dataLine = rawBlock
            .split('\n')
            .find((line) => line.startsWith('data:'));

          if (dataLine) {
            try {
              const evt = JSON.parse(dataLine.slice(5).trim()) as
                | { type: 'products'; products: ChatProductCard[] }
                | { type: 'delta'; text: string }
                | {
                    type: 'done';
                    dailyLimit?: { used: number; limit: number; day: string };
                  }
                | { type: 'error'; error: string };

              if (evt.type === 'products') {
                updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
                  ...m,
                  products: Array.isArray(evt.products) ? evt.products : [],
                }));
              } else if (evt.type === 'delta' && evt.text) {
                updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
                  ...m,
                  text: m.text + evt.text,
                }));
              } else if (evt.type === 'done') {
                if (evt.dailyLimit) {
                  try {
                    window.localStorage.setItem(
                      `searchlink_ia_daily_${userId || 'anon'}`,
                      JSON.stringify({
                        day: evt.dailyLimit.day,
                        used: evt.dailyLimit.used,
                      }),
                    );
                  } catch {
                    // Ignore storage errors
                  }
                  if (evt.dailyLimit.used >= evt.dailyLimit.limit) {
                    setDailyLimitUsed(true);
                  }
                }
                updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
                  ...m,
                  streaming: false,
                }));
              } else if (evt.type === 'error') {
                updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
                  ...m,
                  streaming: false,
                  error: true,
                  text: evt.error || t.chat.defaultStreamError,
                }));
              }
            } catch {
              // Ignore malformed SSE event payload
            }
          }

          boundaryIdx = sseBuffer.indexOf('\n\n');
        }
      }

      updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
        ...m,
        streaming: false,
      }));
    } catch {
      updateAssistantMessage(currentServiceId, botMsgId, (m) => ({
        ...m,
        streaming: false,
        error: true,
        text: t.chat.networkError,
      }));
    } finally {
      setIsSending(false);
      const elapsed = Date.now() - waitingStartedAtRef.current;
      const remaining = Math.max(0, MIN_WAITING_VISUAL_MS - elapsed);
      if (remaining === 0 || shouldReduceMotion) {
        setIsWaitingVisual(false);
      } else {
        waitingFinishTimerRef.current = window.setTimeout(() => {
          setIsWaitingVisual(false);
          waitingFinishTimerRef.current = null;
        }, remaining);
      }
    }
  };

  return (
    <AnimatePresence>
      {service && (
        <motion.aside
          ref={asideRef}
          role="dialog"
          aria-modal="true"
          aria-label="BotVex IA"
          initial={
            shouldReduceMotion ? { opacity: 0 } : { x: '-100%', opacity: 0.96 }
          }
          animate={shouldReduceMotion ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={
            shouldReduceMotion ? { opacity: 0 } : { x: '-100%', opacity: 0.96 }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
          }
          className="fixed inset-0 lg:inset-y-0 lg:left-0 lg:right-auto lg:w-1/2 z-[60] lg:z-40 bg-white lg:border-r lg:border-slate-200/85 lg:shadow-[18px_0_48px_-18px_rgba(15,23,42,0.18)] flex flex-col overflow-hidden"
        >
          {/* Ultra-Clean Top Bar: only [X] and BotVex IA, plus docked waiting indicator or Clear button */}
          <header className="relative z-10 h-14 flex items-center justify-between gap-3 px-4 sm:px-6 border-b border-slate-100/90 bg-white/95 backdrop-blur-sm shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                aria-label={t.chat.closeAria}
                className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <h2 className="text-[15px] font-semibold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
                BotVex IA
              </h2>
            </div>

            <div className="flex items-center shrink-0">
              {isWaitingVisual ? (
                <motion.div
                  key="waiting-indicator"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18 }}
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-1.5 shrink-0"
                >
                  <span
                    ref={topSlotRef}
                    className="w-9 h-9 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
                    <span className="sm:hidden">{t.chat.receivingShort}</span>
                    <span className="hidden sm:inline">{t.chat.receivingReply}</span>
                  </span>
                </motion.div>
              ) : hasMessages ? (
                <button
                  type="button"
                  onClick={handleResetChat}
                  disabled={isSending}
                  aria-label={t.chat.clearConversation}
                  title={t.chat.clearConversation}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 disabled:opacity-45 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.chat.clearShort}</span>
                </button>
              ) : null}
            </div>
          </header>

          {/* Persistent 3D Frosted-Glass Bot (flies from center hero up into top header slot) */}
          {botTransform.ready && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
              style={{
                width: BOT_STAGE_SIZE,
                height: BOT_STAGE_SIZE,
                transformOrigin: 'center center',
              }}
              initial={false}
              animate={{
                x: botTransform.x,
                y: botTransform.y,
                scale: botTransform.scale,
                opacity: showHeroBot || isWaitingVisual ? 1 : 0,
              }}
              transition={
                shouldReduceMotion
                  ? { duration: 0.01 }
                  : {
                      type: 'spring',
                      stiffness: 260,
                      damping: 25,
                      mass: 0.9,
                      opacity: { duration: 0.2 },
                    }
              }
            >
              <BotVex3DBot
                mode={isWaitingVisual || hasMessages ? 'waiting' : 'idle'}
                reducedMotion={Boolean(shouldReduceMotion)}
              />
            </motion.div>
          )}

          {/* Clean Studio Conversation Surface */}
          <div
            ref={scrollRef}
            className={`relative flex-1 overflow-y-auto px-5 sm:px-8 py-6 flex flex-col ${
              hasMessages
                ? 'bg-white'
                : 'bg-gradient-to-b from-[#F6FAFF] via-[#FBFEFF] to-white'
            }`}
          >
            {!hasMessages ? (
              <div className="flex-1 flex items-center justify-center">
                {/* Invisible layout anchor for centered 3D Bot */}
                <div
                  ref={centerSlotRef}
                  className="w-[220px] h-[220px] sm:w-[240px] sm:h-[240px] shrink-0"
                  aria-hidden="true"
                />
              </div>
            ) : (
              <div className="space-y-5 max-w-2xl w-full mx-auto">
                {activeMessages.map((msg) =>
                  msg.role === 'user' ? (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-2xl rounded-br-md bg-[#0F172A] text-white px-4 py-2.5 text-[13.5px] leading-relaxed shadow-[0_6px_18px_-10px_rgba(15,23,42,0.35)]">
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="space-y-3">
                      {msg.products && msg.products.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {msg.products.map((prod) => {
                            const imgBroken = failedImages[prod.id];
                            return (
                              <div
                                key={`${msg.id}-${prod.id}`}
                                className="rounded-xl border border-slate-200/85 bg-white overflow-hidden"
                              >
                                <div className="aspect-[4/3] bg-slate-50 overflow-hidden flex items-center justify-center">
                                  {prod.imagen_url && !imgBroken ? (
                                    <img
                                      src={prod.imagen_url}
                                      alt={prod.nombre}
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setFailedImages((prev) => ({
                                          ...prev,
                                          [prod.id]: true,
                                        }))
                                      }
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Package
                                      className="w-5 h-5 text-slate-300"
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>
                                <div className="p-2 space-y-0.5">
                                  <p className="text-[11.5px] font-semibold text-slate-900 line-clamp-1">
                                    {prod.nombre}
                                  </p>
                                  <p className="text-[10.5px] text-slate-500 line-clamp-1">
                                    {prod.subcategoria &&
                                    prod.subcategoria !== prod.categoria
                                      ? `${prod.categoria} · ${prod.subcategoria}`
                                      : prod.categoria}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {msg.text ? (
                        <div
                          className={`text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                            msg.error
                              ? 'rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-rose-700'
                              : 'text-slate-800'
                          }`}
                        >
                          {msg.text}
                        </div>
                      ) : null}
                    </div>
                  ),
                )}
              </div>
            )}
          </div>

          {/* Clean Bottom Chat Input */}
          <div className="relative z-10 px-4 sm:px-6 pb-5 pt-3 border-t border-slate-100/90 bg-white shrink-0 space-y-2">
            {dailyLimitUsed && (
              <p className="text-center text-[11.5px] font-medium text-rose-600">
                {t.chat.dailyLimitNoticeForLimit(dailyChatLimit, planTier)}
              </p>
            )}

            <form
              onSubmit={handleSubmit}
              className={`max-w-2xl mx-auto flex items-center gap-2 rounded-full border pl-4 pr-1.5 py-1.5 transition-all ${
                dailyLimitUsed
                  ? 'border-slate-200/80 bg-slate-50/70'
                  : 'border-slate-200/95 bg-white shadow-[0_4px_16px_-8px_rgba(15,23,42,0.08)] focus-within:border-blue-500/50 focus-within:shadow-[0_6px_22px_-8px_rgba(37,99,235,0.2)]'
              }`}
            >
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isSending || dailyLimitUsed}
                placeholder={
                  dailyLimitUsed
                    ? t.chat.dailyLimitPlaceholder
                    : t.chat.inputPlaceholder
                }
                aria-label={t.chat.inputAria}
                className="flex-1 min-w-0 bg-transparent text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSending || dailyLimitUsed || !inputValue.trim()}
                aria-label={t.chat.sendAria}
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.42)] flex items-center justify-center transition-all cursor-pointer shrink-0 disabled:bg-slate-200 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
              >
                {isSending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowUp className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </form>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
