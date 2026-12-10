import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Bookmark, Loader2, PenLine, X } from 'lucide-react';
import type { ImageBankImageItem } from '../lib/imageBankClient';
import { useI18n } from '../lib/i18n';
import { ImageBankResultsGrid, ImageBankSavedGrid } from './ImageBankGrid';
import { ImageBankTurnstileBox } from './ImageBankTurnstileBox';

interface DesktopImageBankPanelProps {
  open: boolean;
  query: string;
  onChangeQuery: (next: string) => void;
  onSearchSubmit: () => void;
  results: ImageBankImageItem[];
  isSearching: boolean;
  hasSearched: boolean;
  searchError: string | null;
  cooldownMessage: string | null;
  plusNotice: string | null;
  guestIpBlockedNotice: string | null;
  aiGenerateError: string | null;
  onGenerateAi: () => void;
  isGeneratingAi: boolean;
  generatedAiImage: ImageBankImageItem | null;
  hasPlusAccess?: boolean;
  savedImages: ImageBankImageItem[];
  savedIds: Set<string>;
  onToggleSaveImage: (item: ImageBankImageItem) => void;
  onRemoveSavedImage: (id: string) => void;
  showSaved: boolean;
  onToggleSaved: () => void;
  onCloseSaved: () => void;
  backgroundUrl: string;
  onClose: () => void;
  turnstileOpen?: boolean;
  turnstileSiteKey?: string;
  turnstileIsSignedIn?: boolean;
  turnstileVerifying?: boolean;
  turnstileError?: string | null;
  turnstileResetKey?: number;
  onTurnstileToken?: (token: string) => void;
  onTurnstileWidgetError?: () => void;
  onTurnstileRetry?: () => void;
  onTurnstileCancel?: () => void;
}

export function DesktopImageBankPanel({
  open,
  query,
  onChangeQuery,
  onSearchSubmit,
  results,
  isSearching,
  hasSearched,
  searchError,
  cooldownMessage,
  plusNotice,
  guestIpBlockedNotice,
  aiGenerateError,
  onGenerateAi,
  isGeneratingAi,
  generatedAiImage,
  hasPlusAccess = false,
  savedImages,
  savedIds,
  onToggleSaveImage,
  onRemoveSavedImage,
  showSaved,
  onToggleSaved,
  onCloseSaved,
  backgroundUrl,
  onClose,
  turnstileOpen = false,
  turnstileSiteKey = '',
  turnstileIsSignedIn = false,
  turnstileVerifying = false,
  turnstileError = null,
  turnstileResetKey = 0,
  onTurnstileToken,
  onTurnstileWidgetError,
  onTurnstileRetry,
  onTurnstileCancel,
}: DesktopImageBankPanelProps) {
  const shouldReduceMotion = useReducedMotion();
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      if (!showSaved) {
        inputRef.current?.focus();
      }
    }, 180);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (showSaved) {
          onCloseSaved();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, showSaved, onCloseSaved, onClose]);

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.aside
          role="dialog"
          aria-modal="false"
          aria-label={t.imageBank.panelAria}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : {
                  width: 0,
                  opacity: 0.9,
                  borderTopRightRadius: 0,
                  borderBottomRightRadius: 0,
                }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : {
                  width: '50%',
                  opacity: 1,
                  borderTopRightRadius: 28,
                  borderBottomRightRadius: 28,
                }
          }
          exit={
            shouldReduceMotion
              ? { opacity: 0 }
              : {
                  width: 0,
                  opacity: 0.9,
                  borderTopRightRadius: 0,
                  borderBottomRightRadius: 0,
                }
          }
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
          }
          className="hidden lg:flex shrink-0 h-dvh sticky top-0 overflow-hidden z-20 bg-white border-r border-slate-200/85 shadow-[18px_0_48px_-18px_rgba(15,23,42,0.18)] flex-col"
        >
          {/* Avoid unused prop lint while panel stays clean white */}
          {void backgroundUrl}

          <div className="relative z-10 w-full min-w-[360px] h-full flex flex-col">
            {/* Top search input + Saved icon beside input + X close button */}
            <div className="flex items-center gap-2.5 px-6 pt-5 pb-3 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSearchSubmit();
                }}
                role="search"
                aria-label={t.imageBank.panelAria}
                className="flex-1 min-w-0"
              >
                <div className="group flex items-center gap-2.5 h-11 w-full rounded-full px-4 bg-slate-50/90 border border-slate-200/90 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.1)] transition-all duration-150 focus-within:bg-white focus-within:border-slate-300 focus-within:shadow-[0_6px_22px_-6px_rgba(15,23,42,0.14)]">
                  <PenLine
                    className="w-4 h-4 text-slate-400 shrink-0 transition-colors duration-150 group-focus-within:text-slate-700"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    enterKeyHint="search"
                    value={query}
                    onChange={(e) => onChangeQuery(e.target.value)}
                    placeholder={t.imageBank.placeholder}
                    aria-label={t.imageBank.inputAria}
                    spellCheck={false}
                    className="flex-1 min-w-0 bg-transparent text-[14px] font-normal text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  {isSearching ? (
                    <Loader2
                      className="w-4 h-4 text-slate-700 animate-spin shrink-0"
                      aria-label={t.imageBank.searchingAria}
                    />
                  ) : (
                    query.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChangeQuery('')}
                        aria-label={t.imageBank.clearQueryAria}
                        className="flex items-center justify-center w-6 h-6 -mr-1 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )
                  )}
                </div>
              </form>

              <button
                type="button"
                onClick={onToggleSaved}
                aria-pressed={showSaved}
                aria-label={t.imageBank.savedAria}
                title={t.imageBank.savedTitle}
                className={`relative w-11 h-11 rounded-full flex items-center justify-center border shadow-2xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer shrink-0 ${
                  showSaved
                    ? 'bg-slate-950 text-white border-slate-950'
                    : 'bg-slate-50/90 hover:bg-slate-100 border-slate-200/90 text-slate-600 hover:text-slate-950'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${showSaved ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                {savedImages.length > 0 && !showSaved && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-slate-950 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums shadow"
                  >
                    {savedImages.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.imageBank.closeAria}
                className="w-11 h-11 rounded-full flex items-center justify-center bg-slate-100/85 hover:bg-slate-200/85 border border-slate-200/90 text-slate-500 hover:text-slate-950 shadow-2xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Search Link Pexels title & public bank notice crediting Pexels + Pixabay side by side */}
            <div className="px-6 pb-3 shrink-0 space-y-2">
              {guestIpBlockedNotice ? (
                <p
                  role="alert"
                  className="px-2 text-[11px] font-medium leading-snug text-red-600 text-center"
                >
                  {guestIpBlockedNotice}
                </p>
              ) : plusNotice ? (
                <p
                  role="status"
                  className="px-2 text-[11px] font-medium leading-snug text-red-600 text-center"
                >
                  {plusNotice}
                </p>
              ) : aiGenerateError ? (
                <p
                  role="alert"
                  className="px-2 text-[11px] font-medium leading-snug text-red-600 text-center"
                >
                  {aiGenerateError}
                </p>
              ) : (
                cooldownMessage && (
                  <p
                    role="status"
                    className="px-2 text-[11px] font-medium leading-snug text-red-600 text-center tabular-nums"
                  >
                    {cooldownMessage}
                  </p>
                )
              )}
              <div className="rounded-2xl bg-slate-50/90 border border-slate-200/85 px-4 py-2.5 shadow-2xs">
                <p className="text-xs font-semibold tracking-tight text-black">
                  {t.imageBank.brandTitle}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug font-normal text-slate-700">
                  {t.imageBank.publicBankNotice}{' '}
                  <a
                    href="https://www.pexels.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
                  >
                    {t.imageBank.publicBankLinkLabel}
                  </a>
                  {' · '}
                  <a
                    href="https://pixabay.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-700 hover:underline font-medium"
                  >
                    {t.imageBank.publicBankSecondLinkLabel}
                  </a>
                </p>
              </div>

              <ImageBankTurnstileBox
                open={turnstileOpen}
                siteKey={turnstileSiteKey}
                isSignedIn={turnstileIsSignedIn}
                isVerifying={turnstileVerifying}
                error={turnstileError}
                resetKey={turnstileResetKey}
                variant="desktop"
                onToken={(token) => onTurnstileToken?.(token)}
                onWidgetError={() => onTurnstileWidgetError?.()}
                onRetry={() => onTurnstileRetry?.()}
                onCancel={() => onTurnstileCancel?.()}
              />
            </div>

            {/* Clean gallery area on the white canvas */}
            <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-6">
              <ImageBankResultsGrid
                items={results}
                savedIds={savedIds}
                isSearching={isSearching}
                hasSearched={hasSearched}
                error={searchError}
                onToggleSave={onToggleSaveImage}
                onGenerateAi={onGenerateAi}
                isGeneratingAi={isGeneratingAi}
                generatedAiImage={generatedAiImage}
                hasPlusAccess={hasPlusAccess}
                variant="desktop"
              />
            </div>
          </div>

          {/* Full white Guardado interface opened from the saved icon */}
          <AnimatePresence initial={false}>
            {showSaved && (
              <motion.div
                key="desktop-image-bank-saved-view"
                role="dialog"
                aria-modal="false"
                aria-label={t.imageBank.savedFullTitle}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 z-20 bg-white flex flex-col"
              >
                <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200/75 bg-white shrink-0">
                  <h2 className="text-sm font-semibold tracking-tight text-slate-950">
                    {t.imageBank.savedFullTitle}
                  </h2>
                  <button
                    type="button"
                    onClick={onCloseSaved}
                    aria-label={t.imageBank.closeSavedAria}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
                  <ImageBankSavedGrid
                    items={savedImages}
                    onRemove={onRemoveSavedImage}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
