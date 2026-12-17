import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUp, Loader2, Package, X } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { resolveApiUrl } from '../lib/apiConfig';
import { getSupabaseAccessToken } from '../lib/supabaseClient';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { AppErrorBoundary } from './AppErrorBoundary';
import type { OrganizationServiceItem } from './DesktopOrganizationView';
import type { PlanTier } from '../lib/accountActionsClient';

const LazyBotVex3DBot = lazyWithRetry(() =>
  import('./BotVex3DBot').then((m) => ({ default: m.BotVex3DBot })),
);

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
const INLINE_BOT_VISUAL_SIZE = 34;
const MIN_WAITING_VISUAL_MS = 620;
const MAX_PERSISTED_MESSAGES_PER_SERVICE = 40;
const EMPTY_MESSAGES: ChatMessage[] = [];

function getChatHistoryStorageKey(userId?: string): string {
  return `searchlink_ia_history_${userId || 'anon'}`;
}

function loadSavedChatHistory(
  userId?: string,
): Record<string, ChatMessage[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getChatHistoryStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const sanitized: Record<string, ChatMessage[]> = {};
    for (const [serviceId, list] of Object.entries(parsed)) {
      if (!Array.isArray(list)) continue;
      const cleanList = list
        .filter(
          (item): item is ChatMessage =>
            Boolean(item) &&
            typeof item === 'object' &&
            !(item as ChatMessage).error &&
            ((item as ChatMessage).role === 'user' ||
              (item as ChatMessage).role === 'assistant') &&
            typeof (item as ChatMessage).id === 'string' &&
            typeof (item as ChatMessage).text === 'string',
        )
        .map((msg) => ({
          ...msg,
          streaming: false,
        }))
        .slice(-MAX_PERSISTED_MESSAGES_PER_SERVICE);
      if (cleanList.length > 0) {
        sanitized[serviceId] = cleanList;
      }
    }
    return sanitized;
  } catch {
    return {};
  }
}

function persistChatHistory(
  userId: string | undefined,
  messagesByService: Record<string, ChatMessage[]>,
): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanPayload: Record<string, ChatMessage[]> = {};
    for (const [serviceId, list] of Object.entries(messagesByService)) {
      if (!Array.isArray(list) || list.length === 0) continue;
      const persistable = list
        .filter((msg) => !msg.error)
        .slice(-MAX_PERSISTED_MESSAGES_PER_SERVICE)
        .map((msg) => ({
          ...msg,
          streaming: false,
        }));
      if (persistable.length > 0) {
        cleanPayload[serviceId] = persistable;
      }
    }
    window.localStorage.setItem(
      getChatHistoryStorageKey(userId),
      JSON.stringify(cleanPayload),
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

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
  >(() => loadSavedChatHistory(userId));
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isWaitingVisual, setIsWaitingVisual] = useState(false);
  const [waitingMessageId, setWaitingMessageId] = useState<string | null>(null);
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
  const waitingSlotRef = useRef<HTMLSpanElement>(null);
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
  const activeMessages = service
    ? (messagesByService[service.id] ?? EMPTY_MESSAGES)
    : EMPTY_MESSAGES;
  const hasMessages = activeMessages.length > 0;
  const showHeroBot = !hasMessages && !isWaitingVisual;
  const lastMessage = activeMessages[activeMessages.length - 1];
  const lastMessageContentLen =
    (lastMessage?.text.length ?? 0) + (lastMessage?.products?.length ?? 0);

  const clearWaitingTimer = useCallback(() => {
    if (waitingFinishTimerRef.current !== null) {
      window.clearTimeout(waitingFinishTimerRef.current);
      waitingFinishTimerRef.current = null;
    }
  }, []);

  // Re-hydrate saved history if authenticated userId changes
  useEffect(() => {
    const saved = loadSavedChatHistory(userId);
    if (Object.keys(saved).length > 0) {
      setMessagesByService((prev) => ({
        ...saved,
        ...prev,
      }));
    }
  }, [userId]);

  // Persist conversation in browser localStorage
  useEffect(() => {
    persistChatHistory(userId, messagesByService);
  }, [userId, messagesByService]);

  useEffect(() => {
    return () => {
      clearWaitingTimer();
    };
  }, [clearWaitingTimer]);

  useEffect(() => {
    clearWaitingTimer();
    setIsWaitingVisual(false);
    setWaitingMessageId(null);
  }, [service?.id, clearWaitingTimer]);

  // Auto-dismiss transient error bubbles shortly after they appear so red error cards do not linger
  useEffect(() => {
    const errorIds: string[] = [];
    for (const list of Object.values(messagesByService)) {
      for (const msg of list) {
        if (msg.error) errorIds.push(msg.id);
      }
    }
    if (errorIds.length === 0) return;
    const timer = window.setTimeout(() => {
      setMessagesByService((prev) => {
        let changed = false;
        const next: Record<string, ChatMessage[]> = {};
        for (const [srvId, list] of Object.entries(prev)) {
          const filtered = list.filter((msg) => !msg.error);
          if (filtered.length !== list.length) {
            changed = true;
          }
          if (filtered.length > 0) {
            next[srvId] = filtered;
          }
        }
        return changed ? next : prev;
      });
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [messagesByService]);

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

  const measureBotTarget = useCallback(() => {
    const asideEl = asideRef.current;
    if (!asideEl) return;

    const asideRect = asideEl.getBoundingClientRect();
    if (asideRect.width === 0 || asideRect.height === 0) return;

    const targetEl = isWaitingVisual
      ? waitingSlotRef.current
      : !hasMessages
        ? centerSlotRef.current
        : null;

    if (!targetEl) return;

    const slotRect = targetEl.getBoundingClientRect();
    const targetCenterX = slotRect.left - asideRect.left + slotRect.width / 2;
    const targetCenterY = slotRect.top - asideRect.top + slotRect.height / 2;
    const targetScale = isWaitingVisual
      ? INLINE_BOT_VISUAL_SIZE / BOT_STAGE_SIZE
      : Math.min(1, Math.max(0.75, slotRect.width / BOT_STAGE_SIZE));

    const nextX = targetCenterX - BOT_STAGE_SIZE / 2;
    const nextY = targetCenterY - BOT_STAGE_SIZE / 2;

    setBotTransform((prev) => {
      if (
        prev.ready &&
        Math.abs(prev.x - nextX) < 0.5 &&
        Math.abs(prev.y - nextY) < 0.5 &&
        Math.abs(prev.scale - targetScale) < 0.001
      ) {
        return prev;
      }
      return {
        x: nextX,
        y: nextY,
        scale: targetScale,
        ready: true,
      };
    });
  }, [hasMessages, isWaitingVisual]);

  useLayoutEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    measureBotTarget();
  }, [
    activeMessages.length,
    lastMessageContentLen,
    isSending,
    isWaitingVisual,
    waitingMessageId,
    measureBotTarget,
  ]);

  useLayoutEffect(() => {
    if (!service?.id) return;
    measureBotTarget();
  }, [service?.id, measureBotTarget]);

  useEffect(() => {
    if (!service) return;
    const asideEl = asideRef.current;
    const scrollEl = scrollRef.current;
    if (!asideEl) return;

    const ro = new ResizeObserver(() => {
      measureBotTarget();
    });
    ro.observe(asideEl);
    if (centerSlotRef.current) ro.observe(centerSlotRef.current);
    if (waitingSlotRef.current) ro.observe(waitingSlotRef.current);

    const onScroll = () => measureBotTarget();
    scrollEl?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureBotTarget);

    return () => {
      ro.disconnect();
      scrollEl?.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureBotTarget);
    };
  }, [service, isWaitingVisual, waitingMessageId, measureBotTarget]);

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
    setWaitingMessageId(botMsgId);
    setIsWaitingVisual(true);

    try {
      const accessToken = await getSupabaseAccessToken();
      const rawKeyCandidate = (service.apiKey || '').trim();
      const rawApiKey =
        rawKeyCandidate.startsWith('sl_core_') &&
        rawKeyCandidate.length >= 24 &&
        !rawKeyCandidate.includes('...')
          ? rawKeyCandidate
          : undefined;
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
          serviceId: service.id,
          serviceSlug: service.slug,
          ...(rawApiKey ? { apiKey: rawApiKey } : {}),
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
        setWaitingMessageId(null);
      } else {
        waitingFinishTimerRef.current = window.setTimeout(() => {
          setIsWaitingVisual(false);
          setWaitingMessageId(null);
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
          aria-label="BotVex Asistente"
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
          className="fixed inset-0 lg:inset-y-0 lg:left-0 lg:right-auto lg:w-1/2 z-[60] lg:z-40 bg-gradient-to-b from-[#F3F8FE] via-[#F6FAFF] to-[#F2F7FE] lg:border-r lg:border-slate-200/80 lg:shadow-[18px_0_48px_-18px_rgba(15,23,42,0.18)] flex flex-col overflow-hidden"
        >
          {/* Floating Transparent Top Bar: ONLY [X] and BotVex Asistente over the unified background */}
          <header className="relative z-10 h-14 flex items-center px-4 sm:px-6 bg-transparent shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                aria-label={t.chat.closeAria}
                className="w-8 h-8 -ml-1 rounded-full bg-white/80 hover:bg-white text-slate-600 hover:text-slate-950 shadow-[0_6px_16px_-6px_rgba(15,23,42,0.16)] border border-white/90 flex items-center justify-center transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>

              <h2 className="text-[15px] font-semibold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
                BotVex Asistente
              </h2>
            </div>
          </header>

          {/* Persistent 3D Frosted-Glass Bot (flies from center hero directly beside the reply) */}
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
              <AppErrorBoundary
                fallback={
                  <div className="relative w-full h-full flex items-center justify-center">
                    <div className="relative w-3/4 h-3/4 rounded-[28%] bg-gradient-to-br from-emerald-400 via-teal-400 to-blue-600 p-[2px] shadow-[0_18px_40px_-14px_rgba(37,99,235,0.45)]">
                      <div className="w-full h-full rounded-[26%] bg-white/35 backdrop-blur-md flex items-center justify-center gap-3.5">
                        <span className="w-3 h-8 rounded-full bg-white shadow-sm" />
                        <span className="w-3 h-8 rounded-full bg-white shadow-sm" />
                      </div>
                    </div>
                  </div>
                }
              >
                <Suspense fallback={null}>
                  <LazyBotVex3DBot
                    mode={isWaitingVisual || hasMessages ? 'waiting' : 'idle'}
                    reducedMotion={Boolean(shouldReduceMotion)}
                    active={showHeroBot || isWaitingVisual}
                  />
                </Suspense>
              </AppErrorBoundary>
            </motion.div>
          )}

          {/* Unified Seamless Conversation Surface */}
          <div
            ref={scrollRef}
            className="relative flex-1 overflow-y-auto px-5 sm:px-8 py-4 bg-transparent flex flex-col"
          >
            {!hasMessages ? (
              <div className="flex-1 flex items-center justify-center">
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
                      <div className="max-w-[82%] rounded-2xl rounded-br-md bg-blue-600 text-white px-4 py-2.5 text-[13.5px] leading-relaxed border border-blue-500/35 shadow-[0_14px_30px_-10px_rgba(37,99,235,0.52),0_4px_12px_-4px_rgba(15,23,42,0.12)]">
                        {msg.text}
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="space-y-3">
                      {/* Star Waiting Indicator docked right alongside the reply */}
                      {isWaitingVisual && msg.id === waitingMessageId && (
                        <motion.div
                          initial={
                            shouldReduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 4 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          role="status"
                          aria-live="polite"
                          className="flex items-center gap-2 min-h-[36px]"
                        >
                          <span
                            ref={waitingSlotRef}
                            className="w-9 h-9 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
                            {t.chat.receivingReply}
                          </span>
                        </motion.div>
                      )}

                      {/* Compact floating rounded images directly over the background, zero text labels */}
                      {msg.products && msg.products.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {msg.products.map((prod) => {
                            const imgBroken = failedImages[prod.id];
                            return (
                              <div
                                key={`${msg.id}-${prod.id}`}
                                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-[0_12px_28px_-10px_rgba(15,23,42,0.22),0_4px_12px_-4px_rgba(37,99,235,0.12)] shrink-0"
                              >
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
                                    className="w-full h-full object-cover block"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-white/70 flex items-center justify-center">
                                    <Package
                                      className="w-5 h-5 text-slate-300"
                                      aria-hidden="true"
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {msg.text ? (
                        <div
                          className={`text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                            msg.error
                              ? 'rounded-2xl border border-rose-200/80 bg-rose-50/85 px-3.5 py-2.5 text-rose-700 shadow-sm'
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

          {/* Floating Bottom Chat Input directly over the unified background */}
          <div className="relative z-10 px-4 sm:px-6 pb-5 pt-2 bg-transparent shrink-0 space-y-2">
            {dailyLimitUsed && (
              <p className="text-center text-[11.5px] font-medium text-rose-600">
                {t.chat.dailyLimitNoticeForLimit(dailyChatLimit, planTier)}
              </p>
            )}

            <form
              onSubmit={handleSubmit}
              className={`max-w-2xl mx-auto flex items-center gap-2 rounded-full border pl-4 pr-1.5 py-1.5 backdrop-blur-md transition-all ${
                dailyLimitUsed
                  ? 'border-slate-200/70 bg-white/60'
                  : 'border-white/95 bg-white/88 shadow-[0_14px_34px_-12px_rgba(37,99,235,0.20),0_4px_14px_-4px_rgba(15,23,42,0.08)] focus-within:bg-white focus-within:border-blue-500/45 focus-within:shadow-[0_16px_38px_-12px_rgba(37,99,235,0.28)]'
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
                className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white shadow-[0_6px_14px_-4px_rgba(37,99,235,0.42)] flex items-center justify-center transition-all cursor-pointer shrink-0 disabled:bg-slate-200/90 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed"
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
