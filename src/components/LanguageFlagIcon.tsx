import type { SupportedLocale } from '../lib/i18n';

interface LanguageFlagIconProps {
  code: SupportedLocale;
  className?: string;
}

export function LanguageFlagIcon({
  code,
  className = 'w-7 h-5',
}: LanguageFlagIconProps) {
  const frameClass = `${className} rounded-[5px] overflow-hidden shrink-0 ring-1 ring-inset ring-slate-900/12 shadow-[0_1px_2px_rgba(15,23,42,0.06)]`;

  if (code === 'es') {
    // Spain flag: 1:2:1 red-gold-red horizontal bands with clean minimalist coat silhouette
    return (
      <svg
        viewBox="0 0 28 20"
        className={frameClass}
        fill="none"
        aria-hidden="true"
      >
        <rect width="28" height="20" fill="#AA151B" />
        <rect y="5" width="28" height="10" fill="#F1BF00" />
        <rect x="6.5" y="7.2" width="3.6" height="5.2" rx="1.6" fill="#AA151B" />
        <rect x="7.2" y="6.2" width="2.2" height="1" rx="0.4" fill="#B45309" />
      </svg>
    );
  }

  if (code === 'pt') {
    // Brazil flag: green field, yellow diamond, navy globe with crisp white band
    return (
      <svg
        viewBox="0 0 28 20"
        className={frameClass}
        fill="none"
        aria-hidden="true"
      >
        <rect width="28" height="20" fill="#009B3A" />
        <polygon points="14,2.4 25.2,10 14,17.6 2.8,10" fill="#FEDF00" />
        <circle cx="14" cy="10" r="4.1" fill="#002776" />
        <path
          d="M10.1 9.5 C12.4 8.5 15.8 8.9 17.9 10.6"
          stroke="#FFFFFF"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // English (US flag): crisp 13-stripe geometry + navy canton with clean star dots
  return (
    <svg
      viewBox="0 0 28 20"
      className={frameClass}
      fill="none"
      aria-hidden="true"
    >
      <rect width="28" height="20" fill="#FFFFFF" />
      <rect y="0" width="28" height="1.54" fill="#B91C1C" />
      <rect y="3.08" width="28" height="1.54" fill="#B91C1C" />
      <rect y="6.15" width="28" height="1.54" fill="#B91C1C" />
      <rect y="9.23" width="28" height="1.54" fill="#B91C1C" />
      <rect y="12.31" width="28" height="1.54" fill="#B91C1C" />
      <rect y="15.38" width="28" height="1.54" fill="#B91C1C" />
      <rect y="18.46" width="28" height="1.54" fill="#B91C1C" />
      <rect width="12.5" height="10.77" fill="#1E3A8A" />
      <circle cx="2.7" cy="2.6" r="0.65" fill="#FFFFFF" />
      <circle cx="6.25" cy="2.6" r="0.65" fill="#FFFFFF" />
      <circle cx="9.8" cy="2.6" r="0.65" fill="#FFFFFF" />
      <circle cx="4.5" cy="5.35" r="0.65" fill="#FFFFFF" />
      <circle cx="8" cy="5.35" r="0.65" fill="#FFFFFF" />
      <circle cx="2.7" cy="8.1" r="0.65" fill="#FFFFFF" />
      <circle cx="6.25" cy="8.1" r="0.65" fill="#FFFFFF" />
      <circle cx="9.8" cy="8.1" r="0.65" fill="#FFFFFF" />
    </svg>
  );
}
