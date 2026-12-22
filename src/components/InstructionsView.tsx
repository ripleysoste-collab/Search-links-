import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { getSupabaseAccessToken } from '../lib/supabaseClient';
import { resolveApiUrl } from '../lib/apiConfig';
import {
  USER_INSTRUCTIONS_MAX_CHARS,
  USER_INSTRUCTIONS_MAX_COUNT,
  USER_INSTRUCTIONS_MIN_CHARS,
  getCountryInstructionExample,
  parseSubmittedInstructions,
  validateInstructionBatch,
  type UserInstructionRecord,
} from '../../lib/userInstructionsShared';

interface InstructionsViewProps {
  userId: string;
  variant: 'mobile' | 'desktop';
  onCountryDetected?: (info: { countryCode: string; flag: string; countryName: string }) => void;
}

function getLocalFallbackKey(userId: string): string {
  return `botvex:user-instructions:v1:${userId}`;
}

function readLocalFallback(userId: string): UserInstructionRecord[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(getLocalFallbackKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is UserInstructionRecord =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.text === 'string' &&
          item.text.length >= USER_INSTRUCTIONS_MIN_CHARS,
      )
      .slice(0, USER_INSTRUCTIONS_MAX_COUNT);
  } catch {
    return [];
  }
}

function writeLocalFallback(userId: string, items: UserInstructionRecord[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(
      getLocalFallbackKey(userId),
      JSON.stringify(items.slice(0, USER_INSTRUCTIONS_MAX_COUNT)),
    );
  } catch {
    // Ignore storage errors
  }
}

export function InstructionsView({
  userId,
  variant,
  onCountryDetected,
}: InstructionsViewProps) {
  const { t, locale, countryCode: i18nCountryCode } = useI18n();
  const [items, setItems] = useState<UserInstructionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [storageReady, setStorageReady] = useState(true);
  const [detectedCountryCode, setDetectedCountryCode] = useState<string | null>(
    i18nCountryCode,
  );
  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const countryInfo = useMemo(
    () => getCountryInstructionExample(detectedCountryCode, locale),
    [detectedCountryCode, locale],
  );

  useEffect(() => {
    onCountryDetected?.({
      countryCode: countryInfo.countryCode,
      flag: countryInfo.flag,
      countryName: countryInfo.countryName,
    });
  }, [countryInfo.countryCode, countryInfo.flag, countryInfo.countryName, onCountryDetected]);

  const getAccessToken = async (): Promise<string | null> => {
    try {
      return await getSupabaseAccessToken();
    } catch {
      return null;
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          if (active) {
            setItems(readLocalFallback(userId));
            setStorageReady(false);
            setLoading(false);
          }
          return;
        }

        const res = await fetch(resolveApiUrl('/api/account/instructions'), {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          items?: UserInstructionRecord[];
          storageReady?: boolean;
          countryCode?: string | null;
          error?: string;
        } | null;

        if (!active) return;

        if (data?.countryCode) {
          setDetectedCountryCode(data.countryCode);
        }

        if (!res.ok || !data?.ok) {
          const fallbackItems = readLocalFallback(userId);
          setItems(fallbackItems);
          if (fallbackItems.length === 0) setComposerOpen(true);
          setStorageReady(false);
          setErrorMessage(data?.error || t.instructions.loadError);
          setLoading(false);
          return;
        }

        const ready = Boolean(data.storageReady);
        setStorageReady(ready);
        if (ready) {
          const serverItems = Array.isArray(data.items) ? data.items : [];
          setItems(serverItems);
          if (serverItems.length === 0) setComposerOpen(true);
        } else {
          const fallbackItems = readLocalFallback(userId);
          setItems(fallbackItems);
          if (fallbackItems.length === 0) setComposerOpen(true);
        }
      } catch {
        if (active) {
          setItems(readLocalFallback(userId));
          setStorageReady(false);
          setErrorMessage(t.instructions.loadError);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [userId, t.instructions.loadError]);

  const trimmedDraftLength = useMemo(() => {
    const parsed = parseSubmittedInstructions(draft);
    if (parsed.length === 0) return 0;
    return parsed[parsed.length - 1].length;
  }, [draft]);

  const limitReached = items.length >= USER_INSTRUCTIONS_MAX_COUNT;
  const validationPreview = useMemo(
    () => validateInstructionBatch(draft, items.length),
    [draft, items.length],
  );

  const handleSave = async () => {
    if (saving || limitReached) return;
    setSavedFeedback(null);
    setErrorMessage(null);

    if (!validationPreview.ok) {
      if (validationPreview.errorCode === 'too_short') {
        setErrorMessage(t.instructions.tooShortError(USER_INSTRUCTIONS_MIN_CHARS));
      } else if (validationPreview.errorCode === 'too_long') {
        setErrorMessage(t.instructions.tooLongError(USER_INSTRUCTIONS_MAX_CHARS));
      } else if (validationPreview.errorCode === 'limit_reached') {
        setErrorMessage(t.instructions.limitReachedNotice(USER_INSTRUCTIONS_MAX_COUNT));
      }
      return;
    }

    setSaving(true);
    try {
      const token = await getAccessToken();
      if (token && storageReady) {
        const res = await fetch(resolveApiUrl('/api/account/instructions'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text: draft }),
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          items?: UserInstructionRecord[];
          storageReady?: boolean;
          countryCode?: string | null;
          errorCode?: string;
          error?: string;
        } | null;

        if (data?.countryCode) {
          setDetectedCountryCode(data.countryCode);
        }

        if (res.ok && data?.ok && Array.isArray(data.items)) {
          setItems(data.items);
          setDraft('');
          setComposerOpen(false);
          setSavedFeedback(t.instructions.savedToast);
          window.setTimeout(() => setSavedFeedback(null), 2400);
          return;
        }

        if (data?.errorCode === 'storage_unavailable') {
          setStorageReady(false);
          const nowIso = new Date().toISOString();
          const appended = validationPreview.items.map((text, idx) => ({
            id: `local-${Date.now()}-${idx}`,
            text,
            countryCode: countryInfo.countryCode,
            createdAt: nowIso,
          }));
          const nextItems = [...items, ...appended].slice(0, USER_INSTRUCTIONS_MAX_COUNT);
          setItems(nextItems);
          writeLocalFallback(userId, nextItems);
          setDraft('');
          setComposerOpen(false);
          setSavedFeedback(t.instructions.savedToast);
          window.setTimeout(() => setSavedFeedback(null), 2400);
          return;
        }

        if (data?.errorCode === 'too_short') {
          setErrorMessage(t.instructions.tooShortError(USER_INSTRUCTIONS_MIN_CHARS));
        } else if (data?.errorCode === 'too_long') {
          setErrorMessage(t.instructions.tooLongError(USER_INSTRUCTIONS_MAX_CHARS));
        } else if (data?.errorCode === 'limit_reached') {
          setErrorMessage(t.instructions.limitReachedNotice(USER_INSTRUCTIONS_MAX_COUNT));
        } else {
          setErrorMessage(data?.error || t.instructions.saveError);
        }
        return;
      }

      // Fallback when SQL migration isn't applied yet
      const nowIso = new Date().toISOString();
      const appended = validationPreview.items.map((text, idx) => ({
        id: `local-${Date.now()}-${idx}`,
        text,
        countryCode: countryInfo.countryCode,
        createdAt: nowIso,
      }));
      const nextItems = [...items, ...appended].slice(0, USER_INSTRUCTIONS_MAX_COUNT);
      setItems(nextItems);
      writeLocalFallback(userId, nextItems);
      setDraft('');
      setComposerOpen(false);
      setSavedFeedback(t.instructions.savedToast);
      window.setTimeout(() => setSavedFeedback(null), 2400);
    } catch {
      setErrorMessage(t.instructions.saveError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setErrorMessage(null);
    setDeletingId(id);
    try {
      if (storageReady && !id.startsWith('local-')) {
        const token = await getAccessToken();
        if (token) {
          const res = await fetch(
            resolveApiUrl(`/api/account/instructions/${encodeURIComponent(id)}`),
            {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );
          const data = (await res.json().catch(() => null)) as {
            ok?: boolean;
            items?: UserInstructionRecord[];
            error?: string;
          } | null;
          if (!res.ok || !data?.ok) {
            setErrorMessage(data?.error || t.instructions.deleteError);
            return;
          }
          setItems(Array.isArray(data.items) ? data.items : []);
          if (expandedId === id) setExpandedId(null);
          return;
        }
      }

      const nextItems = items.filter((item) => item.id !== id);
      setItems(nextItems);
      writeLocalFallback(userId, nextItems);
      if (expandedId === id) setExpandedId(null);
    } catch {
      setErrorMessage(t.instructions.deleteError);
    } finally {
      setDeletingId(null);
    }
  };

  const containerPadding = variant === 'desktop' ? 'px-7 py-6' : 'px-4 py-5';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className={`flex-1 min-h-0 overflow-y-auto ${containerPadding}`}>
        <div className="w-full max-w-[600px] mx-auto flex flex-col gap-5">
          {/* Top action row: compact blue button + quiet counter */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setErrorMessage(null);
                setSavedFeedback(null);
                setComposerOpen((prev) => !prev);
              }}
              disabled={!composerOpen && limitReached}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-[13.5px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {composerOpen ? (
                <span>{t.instructions.cancelButton}</span>
              ) : (
                <>
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.instructions.addButton}</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 tabular-nums shrink-0">
              <span>{t.instructions.countLabel(items.length, USER_INSTRUCTIONS_MAX_COUNT)}</span>
            </div>
          </div>

          {/* Collapsible clean rounded composer */}
          {composerOpen && (
            <div className="flex flex-col gap-2">
              <textarea
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder={countryInfo.example}
                rows={5}
                maxLength={USER_INSTRUCTIONS_MAX_CHARS * 2}
                aria-label={t.instructions.title}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-[14px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none transition-colors"
              />
              <div className="flex items-center justify-between gap-3 px-1">
                <p className="text-[12px] text-slate-500 leading-snug">
                  {t.instructions.helperSplitHint}
                </p>
                <span
                  className={`text-[12px] font-medium tabular-nums whitespace-nowrap shrink-0 ${
                    trimmedDraftLength >= USER_INSTRUCTIONS_MIN_CHARS
                      ? 'text-emerald-600'
                      : 'text-slate-400'
                  }`}
                >
                  {t.instructions.minCharsLabel(
                    trimmedDraftLength,
                    USER_INSTRUCTIONS_MIN_CHARS,
                  )}
                </span>
              </div>
            </div>
          )}

          {errorMessage && (
            <p role="alert" className="text-[13px] font-medium text-rose-600 px-1">
              {errorMessage}
            </p>
          )}

          {savedFeedback && (
            <p role="status" className="text-[13px] font-medium text-emerald-600 px-1">
              {savedFeedback}
            </p>
          )}

          {!storageReady && !loading && (
            <p className="text-[12px] text-slate-500 px-1">
              {t.instructions.localFallbackNotice}
            </p>
          )}

          {limitReached && !composerOpen && (
            <p className="text-[12.5px] text-slate-500 px-1">
              {t.instructions.limitReachedNotice(USER_INSTRUCTIONS_MAX_COUNT)}
            </p>
          )}

          {/* Saved instructions list (1-line rows with checkmark icon, expandable) */}
          {loading ? (
            <div className="py-12 flex items-center justify-center">
              <Loader2
                className="w-5 h-5 text-slate-400 animate-spin"
                aria-hidden="true"
              />
            </div>
          ) : items.length === 0 ? (
            !composerOpen && (
              <div className="pt-12 pb-6 text-center px-4">
                <p className="text-[14.5px] font-medium text-slate-900">
                  {t.instructions.emptyTitle}
                </p>
                <p className="mt-1.5 text-[13px] text-slate-500 max-w-[360px] mx-auto leading-relaxed">
                  {t.instructions.emptyBody}
                </p>
              </div>
            )
          ) : (
            <ul className="divide-y divide-slate-200/80 border-t border-b border-slate-200/80">
              {items.map((item) => {
                const isExpanded = expandedId === item.id;
                return (
                  <li key={item.id} className="bg-white">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) => (prev === item.id ? null : item.id))
                      }
                      aria-expanded={isExpanded}
                      aria-label={
                        isExpanded
                          ? t.instructions.collapseAria
                          : t.instructions.expandAria
                      }
                      className="w-full py-3.5 flex items-center gap-3 text-left hover:bg-slate-50/80 transition-colors cursor-pointer px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
                    >
                      <Check
                        className="w-4 h-4 text-emerald-600 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="flex-1 min-w-0 text-[13.5px] font-medium text-slate-900 truncate">
                        {item.text}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    {isExpanded && (
                      <div className="pl-8 pr-2 pb-4 pt-0.5 flex flex-col gap-3">
                        <p className="text-[13.5px] text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                          {item.text}
                        </p>
                        <div>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            aria-label={t.instructions.deleteAria}
                            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-rose-600 hover:text-rose-700 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {deletingId === item.id ? (
                              <Loader2
                                className="w-3.5 h-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{t.instructions.deleteAria}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Bottom-pinned blue Save button when composer is open */}
      {composerOpen && (
        <div className="shrink-0 sticky bottom-0 bg-white border-t border-slate-200/80 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-7">
          <div className="w-full max-w-[600px] mx-auto">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving || !validationPreview.ok}
              className="w-full min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-[14.5px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{t.instructions.savingButton}</span>
                </>
              ) : (
                <span>{t.instructions.saveButton}</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
