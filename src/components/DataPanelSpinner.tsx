import { useI18n } from '../lib/i18n';

interface DataPanelSpinnerProps {
  className?: string;
  size?: 'sm' | 'md';
}

export function DataPanelSpinner({
  className = 'flex-1 min-h-[220px] bg-white flex items-center justify-center',
  size = 'md',
}: DataPanelSpinnerProps) {
  const { t } = useI18n();
  const dimClass = size === 'sm' ? 'w-5 h-5 border-2' : 'w-7 h-7 border-[2.5px]';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t.common.loading}
      className={className}
    >
      <span
        aria-hidden="true"
        className={`${dimClass} rounded-full border-slate-200 border-t-slate-900 animate-spin motion-reduce:animate-none`}
      />
    </div>
  );
}
