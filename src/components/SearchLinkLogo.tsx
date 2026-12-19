interface SearchLinkLogoProps {
  onDarkBackground?: boolean | 'desktop';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  monochrome?: boolean;
  showWordmark?: boolean;
}

export function SearchLinkLogo({
  onDarkBackground = false,
  size = 'md',
  monochrome = false,
  showWordmark = true,
}: SearchLinkLogoProps) {
  const iconClass =
    size === 'xs'
      ? 'w-3.5 h-3.5 shrink-0'
      : size === 'sm'
        ? 'w-5 h-5 shrink-0 drop-shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
        : size === 'lg'
          ? 'w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-[0_2px_4px_rgba(15,23,42,0.08)]'
          : 'w-6 h-6 sm:w-7 sm:h-7 shrink-0 drop-shadow-[0_1px_2px_rgba(15,23,42,0.08)]';

  const textSizeClass =
    size === 'xs'
      ? 'text-[13.5px] font-medium tracking-[-0.015em] leading-none transition-colors duration-300'
      : size === 'sm'
        ? 'text-[15px] font-semibold tracking-[-0.025em] leading-none transition-colors duration-300'
        : size === 'lg'
          ? 'text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] leading-none transition-colors duration-300'
          : 'text-[17px] sm:text-[18px] font-semibold tracking-[-0.025em] leading-none transition-colors duration-300';

  const textToneClass =
    onDarkBackground === true
      ? 'text-white drop-shadow-[0_1px_10px_rgba(15,23,42,0.55)]'
      : onDarkBackground === 'desktop'
        ? 'text-slate-950 lg:text-white lg:drop-shadow-[0_1px_10px_rgba(15,23,42,0.55)]'
        : monochrome
          ? 'text-[#171717]'
          : 'text-slate-950';

  const strokeColors = monochrome
    ? {
        topLeft: '#171717',
        topRight: '#171717',
        bottomLeft: '#525252',
        linkLoop: '#171717',
      }
    : {
        topLeft: '#EA4335',
        topRight: '#2563EB',
        bottomLeft: '#F59E0B',
        linkLoop: '#16A34A',
      };

  return (
    <span
      {...(!showWordmark ? { role: 'img', 'aria-label': 'BotVex API' } : {})}
      className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 select-none"
    >
      {/* Pure geometric mark with tight viewBox so the wordmark sits snugly beside it */}
      <svg
        viewBox="2.5 2.5 26.5 26.5"
        className={iconClass}
        fill="none"
        aria-hidden="true"
      >
        {/* Top-left search arc */}
        <path
          d="M 5.2 12.1 A 8.8 8.8 0 0 1 13.4 4.7"
          stroke={strokeColors.topLeft}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Top-right search arc */}
        <path
          d="M 17.5 5.4 A 8.8 8.8 0 0 1 22.3 13.8"
          stroke={strokeColors.topRight}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Bottom-left search arc */}
        <path
          d="M 12.2 22.2 A 8.8 8.8 0 0 1 5.1 16.2"
          stroke={strokeColors.bottomLeft}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Interlocking link loop extending cleanly through the lower-right */}
        <path
          d="M 18.6 13.3 L 25.4 20.1 A 3.75 3.75 0 0 1 20.1 25.4 L 13.3 18.6"
          stroke={strokeColors.linkLoop}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className={`${textSizeClass} ${textToneClass}`}>BotVex API</span>
      )}
    </span>
  );
}
