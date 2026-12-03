import { useI18n } from '../lib/i18n';

interface DataPanelSpinnerProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  inline?: boolean;
}

export function DataPanelSpinner({
  className,
  size = 'md',
  inline = false,
}: DataPanelSpinnerProps) {
  const { t } = useI18n();
  const dimClass =
    size === 'xs'
      ? 'w-3.5 h-3.5 border-[2px]'
      : size === 'sm'
        ? 'w-5 h-5 border-2'
        : size === 'lg'
          ? 'w-9 h-9 border-[3px]'
          : 'w-7 h-7 border-[2.5px]';

  const containerClass =
    className ??
    (inline
      ? 'inline-flex items-center justify-center align-middle'
      : 'flex-1 min-h-[220px] bg-white flex items-center justify-center');

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={t.common.loading}
      className={containerClass}
    >
      <span
        aria-hidden="true"
        className={`${dimClass} inline-block rounded-full border-slate-200/90 border-t-slate-900 animate-spin motion-reduce:animate-none`}
      />
    </span>
  );
}
