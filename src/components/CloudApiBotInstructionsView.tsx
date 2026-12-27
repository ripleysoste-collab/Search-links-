import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { DataPanelSpinner } from './DataPanelSpinner';
import {
  fetchCloudApiBotInstructions,
  MAX_BOT_INSTRUCTIONS_CHARS,
  saveCloudApiBotInstructions,
} from '../lib/cloudApiClient';
import { useI18n } from '../lib/i18n';

interface CloudApiBotInstructionsViewProps {
  variant: 'desktop' | 'mobile';
}

export function CloudApiBotInstructionsView({
  variant,
}: CloudApiBotInstructionsViewProps) {
  const { t } = useI18n();
  const [value, setValue] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    void fetchCloudApiBotInstructions()
      .then((res) => {
        if (!active) return;
        if (!res.ok) {
          setError(res.error || t.cloudApi.botInstructionsLoadError);
          return;
        }
        setValue((res.instructions || '').slice(0, MAX_BOT_INSTRUCTIONS_CHARS));
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
        savedTimerRef.current = null;
      }
    };
  }, [t.cloudApi.botInstructionsLoadError]);

  const handleSave = async () => {
    if (isSaving || isLoading) return;
    setIsSaving(true);
    setError(null);
    setSavedNotice(false);

    const res = await saveCloudApiBotInstructions(
      value.slice(0, MAX_BOT_INSTRUCTIONS_CHARS),
    );
    setIsSaving(false);

    if (!res.ok) {
      setError(res.error || t.cloudApi.botInstructionsSaveError);
      return;
    }

    setValue((res.instructions ?? value).slice(0, MAX_BOT_INSTRUCTIONS_CHARS));
    setSavedNotice(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedNotice(false);
    }, 1800);
  };

  const containerPadding = variant === 'desktop' ? 'px-8 py-6' : 'px-5 py-6';

  if (isLoading) {
    return (
      <div
        className={`flex-1 min-h-0 bg-white flex items-center justify-center ${containerPadding}`}
      >
        <DataPanelSpinner size="md" />
      </div>
    );
  }

  return (
    <div
      className={`flex-1 min-h-0 bg-white flex flex-col justify-between overflow-y-auto ${containerPadding}`}
    >
      <div className="flex-1 flex flex-col min-h-0">
        <textarea
          aria-label={t.cloudApi.botInstructionsTitle}
          value={value}
          onChange={(e) => {
            setValue(e.target.value.slice(0, MAX_BOT_INSTRUCTIONS_CHARS));
            if (error) setError(null);
            if (savedNotice) setSavedNotice(false);
          }}
          maxLength={MAX_BOT_INSTRUCTIONS_CHARS}
          spellCheck
          className={`w-full flex-1 rounded-2xl border border-slate-200/95 bg-white px-4 py-3.5 text-[14px] leading-relaxed text-slate-900 resize-none transition-colors focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 ${
            variant === 'desktop' ? 'min-h-[240px]' : 'min-h-[260px]'
          }`}
        />

        <div className="mt-2 flex items-center justify-between gap-3">
          <span
            data-testid="bot-instructions-char-limit"
            className="text-[11px] font-medium text-slate-400 tabular-nums select-none"
          >
            {value.length} / {MAX_BOT_INSTRUCTIONS_CHARS}
          </span>

          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
              {t.cloudApi.botInstructionsSaved}
            </span>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-rose-600">
            {error}
          </p>
        )}
      </div>

      <div className="pt-5 shrink-0 flex justify-end">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={isSaving}
          className={`rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
            variant === 'desktop' ? 'px-7 py-2.5 min-w-[132px]' : 'w-full py-3'
          }`}
        >
          {isSaving
            ? t.cloudApi.botInstructionsSaving
            : t.cloudApi.botInstructionsSave}
        </button>
      </div>
    </div>
  );
}
