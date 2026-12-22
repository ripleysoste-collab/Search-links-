import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Plus,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { getSupabaseAccessToken } from '../lib/supabaseClient';
import { resolveApiUrl } from '../lib/apiConfig';
import {
  readLocalUserInstructions,
  writeLocalUserInstructions,
} from '../lib/userInstructionsLocal';
import {
  USER_INSTRUCTIONS_MAX_CHARS,
  USER_INSTRUCTIONS_MAX_COUNT,
  USER_INSTRUCTIONS_MIN_CHARS,
  getCountryInstructionExample,
  validateInstructionBatch,
  type UserInstructionRecord,
} from '../../lib/userInstructionsShared';

interface InstructionsViewProps {
  userId: string;
  variant: 'mobile' | 'desktop';
  onCountryDetected?: (info: { countryCode: string; flag: string; countryName: string }) => void;
}

export function InstructionsView({
  userId,
  variant,
  onCountryDetected,
}: InstructionsViewProps) {
  const { t, locale, countryCode: i18nCountryCode } = useI18n();
  const [items, setItems] = useState<UserInstructionRecord[]>(() =>
    readLocalUserInstructions(userId),
  );
  const [detectedCountryCode, setDetectedCountryCode] = useState<string | null>(
    i18nCountryCode,
  );
  const [composerOpen, setComposerOpen] = useState(
    () => readLocalUserInstructions(userId).length === 0,
  );
  const [draft, setDraft] = useState('');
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

  // Reload local instructions when userId changes
  useEffect(() => {
    const localItems = readLocalUserInstructions(userId);
    setItems(localItems);
    setComposerOpen(localItems.length === 0);
    setErrorMessage(null);
    setSavedFeedback(null);
  }, [userId]);

  // Detect IP country quietly for the top-right flag and country example
  useEffect(() => {
    let active = true;
    const detectCountry = async () => {
      try {
        const token = await getSupabaseAccessToken();
        if (!token) return;
        const res = await fetch(resolveApiUrl('/api/account/instructions'), {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          countryCode?: string | null;
        } | null;
        if (active && res.ok && data?.countryCode) {
          setDetectedCountryCode(data.countryCode);
        }
      } catch {
        // Keep locale-detected country silently
      }
    };
    void detectCountry();
    return () => {
      active = false;
    };
  }, []);

  const limitReached = items.length >= USER_INSTRUCTIONS_MAX_COUNT;

  const handleSave = () => {
    setSavedFeedback(null);
    setErrorMessage(null);

    const validation = validateInstructionBatch(draft, items.length);
    if (!validation.ok) {
      if (validation.errorCode === 'too_short' || validation.errorCode === 'empty') {
        setErrorMessage(t.instructions.tooShortError(USER_INSTRUCTIONS_MIN_CHARS));
      } else if (validation.errorCode === 'too_long') {
        setErrorMessage(t.instructions.tooLongError(USER_INSTRUCTIONS_MAX_CHARS));
      } else if (validation.errorCode === 'limit_reached') {
        setErrorMessage(t.instructions.limitReachedNotice(USER_INSTRUCTIONS_MAX_COUNT));
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const appended: UserInstructionRecord[] = validation.items.map((text, idx) => ({
      id: `local-${Date.now()}-${idx}`,
      text,
      countryCode: countryInfo.countryCode,
      createdAt: nowIso,
    }));
    const nextItems = [...items, ...appended].slice(0, USER_INSTRUCTIONS_MAX_COUNT);
    setItems(nextItems);
    writeLocalUserInstructions(userId, nextItems);
    setDraft('');
    setComposerOpen(false);
    setSavedFeedback(t.instructions.savedToast);
    window.setTimeout(() => setSavedFeedback(null), 2400);
  };

  const handleDelete = (id: string) => {
    setErrorMessage(null);
    const nextItems = items.filter((item) => item.id !== id);
    setItems(nextItems);
    writeLocalUserInstructions(userId, nextItems);
    if (expandedId === id) setExpandedId(null);
  };

  const containerPadding = variant === 'desktop' ? 'px-7 py-6' : 'px-4 py-5';

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-white">
      <div className={`flex-1 min-h-0 overflow-y-auto ${containerPadding}`}>
        <div className="w-full max-w-[600px] mx-auto flex flex-col gap-5">
          {/* Compact top blue button */}
          <div className="flex items-center">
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
          </div>

          {/* Clean rounded composer with only the muted country example inside */}
          {composerOpen && (
            <textarea
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder={countryInfo.example}
              rows={6}
              maxLength={USER_INSTRUCTIONS_MAX_CHARS * 2}
              aria-label={t.instructions.title}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-[14px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none transition-colors"
            />
          )}

          {savedFeedback && (
            <p role="status" className="text-[13px] font-medium text-emerald-600 px-1">
              {savedFeedback}
            </p>
          )}

          {limitReached && !composerOpen && (
            <p className="text-[12.5px] text-slate-500 px-1">
              {t.instructions.limitReachedNotice(USER_INSTRUCTIONS_MAX_COUNT)}
            </p>
          )}

          {/* Saved instructions list (1-line rows with checkmark icon, expandable) */}
          {items.length === 0 ? (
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
                            onClick={() => handleDelete(item.id)}
                            aria-label={t.instructions.deleteAria}
                            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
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

      {/* Bottom-pinned blue Save button — always active blue, shows red error above when < 150 chars */}
      {composerOpen && (
        <div className="shrink-0 sticky bottom-0 bg-white border-t border-slate-200/80 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-7">
          <div className="w-full max-w-[600px] mx-auto flex flex-col gap-2">
            {errorMessage && (
              <p
                role="alert"
                className="text-[13px] font-medium text-rose-600 text-center"
              >
                {errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[14.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <span>{t.instructions.saveButton}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
