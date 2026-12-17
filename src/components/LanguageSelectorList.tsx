import { Check } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLocale } from '../lib/i18n';
import { LanguageFlagIcon } from './LanguageFlagIcon';

interface LanguageSelectorListProps {
  locale: SupportedLocale;
  ariaLabel: string;
  onSelect: (code: SupportedLocale) => void;
  variant?: 'mobile' | 'desktop';
}

export function LanguageSelectorList({
  locale,
  ariaLabel,
  onSelect,
  variant = 'desktop',
}: LanguageSelectorListProps) {
  const isMobile = variant === 'mobile';

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="divide-y divide-slate-900/[0.08] border-y border-slate-900/[0.08]"
    >
      {LANGUAGE_OPTIONS.map((option) => {
        const isSelected = locale === option.code;
        return (
          <button
            key={option.code}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(option.code)}
            className={`w-full flex items-center justify-between gap-4 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600/60 ${
              isMobile ? 'min-h-[64px] py-3.5 px-1' : 'min-h-[60px] py-3.5 px-1'
            } ${
              isSelected
                ? 'text-slate-950'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <LanguageFlagIcon
                code={option.code}
                className="w-7 h-5"
              />
              <div className="min-w-0">
                <span
                  className={`block truncate tracking-tight ${
                    isMobile ? 'text-[15.5px]' : 'text-[15px]'
                  } ${
                    isSelected
                      ? 'font-semibold text-slate-950'
                      : 'font-medium text-slate-800'
                  }`}
                >
                  {option.nativeLabel}
                </span>
                <span className="block truncate text-[12px] text-slate-400 mt-0.5">
                  {option.regionLabel}
                </span>
              </div>
            </div>

            {isSelected && (
              <Check
                className="w-4.5 h-4.5 text-blue-600 stroke-[2.3] shrink-0"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
