import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PlanTier } from '../lib/accountActionsClient';

export type PaidCrownSize = 'sm' | 'md' | 'lg';
export type PaidCrownTier = Exclude<PlanTier, 'free'>;

interface CrownPalette {
  stopTop: string;
  stopMid: string;
  stopBottom: string;
  strokeLight: string;
  strokeDark: string;
  bandHighlight: string;
  gemFill: string;
  shadowLight: string;
  shadowDark: string;
}

const CROWN_PALETTES: Record<PaidCrownTier, CrownPalette> = {
  // Plan Plus: classic warm gold
  plus: {
    stopTop: '#FEF08A',
    stopMid: '#F59E0B',
    stopBottom: '#B45309',
    strokeLight: '#92400E',
    strokeDark: '#FEF3C7',
    bandHighlight: '#FEF9C3',
    gemFill: '#FFFBEB',
    shadowLight: 'drop-shadow(0 1.5px 2px rgba(146, 64, 14, 0.34))',
    shadowDark:
      'drop-shadow(0 0 1.5px rgba(255, 255, 255, 0.55)) drop-shadow(0 1.5px 2.5px rgba(0, 0, 0, 0.55))',
  },
  // Plan Plus+: luminous sapphire / sky blue
  plus_max: {
    stopTop: '#BAE6FD',
    stopMid: '#0EA5E9',
    stopBottom: '#0369A1',
    strokeLight: '#075985',
    strokeDark: '#E0F2FE',
    bandHighlight: '#E0F2FE',
    gemFill: '#F0F9FF',
    shadowLight: 'drop-shadow(0 1.5px 2px rgba(7, 89, 133, 0.34))',
    shadowDark:
      'drop-shadow(0 0 1.5px rgba(224, 242, 254, 0.6)) drop-shadow(0 1.5px 2.5px rgba(0, 0, 0, 0.55))',
  },
  // Plan Pro: vibrant emerald jewel
  pro: {
    stopTop: '#A7F3D0',
    stopMid: '#10B981',
    stopBottom: '#047857',
    strokeLight: '#065F46',
    strokeDark: '#D1FAE5',
    bandHighlight: '#D1FAE5',
    gemFill: '#ECFDF5',
    shadowLight: 'drop-shadow(0 1.5px 2px rgba(6, 95, 70, 0.34))',
    shadowDark:
      'drop-shadow(0 0 1.5px rgba(209, 250, 229, 0.6)) drop-shadow(0 1.5px 2.5px rgba(0, 0, 0, 0.55))',
  },
  // Plan Pro+: imperial amethyst violet
  pro_max: {
    stopTop: '#DDD6FE',
    stopMid: '#8B5CF6',
    stopBottom: '#5B21B6',
    strokeLight: '#4C1D95',
    strokeDark: '#EDE9FE',
    bandHighlight: '#EDE9FE',
    gemFill: '#F5F3FF',
    shadowLight: 'drop-shadow(0 1.5px 2px rgba(76, 29, 149, 0.36))',
    shadowDark:
      'drop-shadow(0 0 1.5px rgba(237, 233, 254, 0.65)) drop-shadow(0 1.5px 2.5px rgba(0, 0, 0, 0.55))',
  },
};

const SIZE_POSITION_CLASS: Record<PaidCrownSize, string> = {
  sm: '-top-[8px] -left-[7px] sm:-top-[9px] sm:-left-[7px] w-[22px] h-[16px] sm:w-[24px] sm:h-[17px]',
  md: '-top-[9px] -left-[7px] w-[26px] h-[18px]',
  lg: '-top-[10px] -left-[6px] w-[32px] h-[23px]',
};

function normalizePaidTier(planTier?: PlanTier | null): PaidCrownTier {
  if (
    planTier === 'plus' ||
    planTier === 'plus_max' ||
    planTier === 'pro' ||
    planTier === 'pro_max'
  ) {
    return planTier;
  }
  return 'plus';
}

export function getPlanTierCrownLabel(
  baseLabel: string,
  planTier?: PlanTier | null,
): string {
  switch (planTier) {
    case 'plus':
      return `${baseLabel} · Plan Plus`;
    case 'plus_max':
      return `${baseLabel} · Plan Plus+`;
    case 'pro':
      return `${baseLabel} · Plan Pro`;
    case 'pro_max':
      return `${baseLabel} · Plan Pro+`;
    default:
      return baseLabel;
  }
}

export interface PlanCrownBadgeProps {
  planTier?: PlanTier | null;
  size?: PaidCrownSize;
  variant?: 'light' | 'dark';
  label: string;
}

export function PlanCrownBadge({
  planTier,
  size = 'sm',
  variant = 'light',
  label,
}: PlanCrownBadgeProps) {
  const shouldReduceMotion = useReducedMotion();
  const rawId = useId();
  const gradId = `crown-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const resolvedTier = normalizePaidTier(planTier);
  const palette = CROWN_PALETTES[resolvedTier];
  const fullLabel = getPlanTierCrownLabel(label, resolvedTier);

  return (
    <motion.span
      aria-label={fullLabel}
      title={fullLabel}
      initial={
        shouldReduceMotion
          ? false
          : { opacity: 0, scale: 0.72, rotate: -42 }
      }
      animate={{ opacity: 1, scale: 1, rotate: -33 }}
      transition={
        shouldReduceMotion
          ? { duration: 0.01 }
          : { type: 'spring', stiffness: 360, damping: 22 }
      }
      style={{
        filter: variant === 'dark' ? palette.shadowDark : palette.shadowLight,
      }}
      className={`absolute z-10 inline-flex items-center justify-center pointer-events-none select-none origin-bottom ${SIZE_POSITION_CLASS[size]}`}
    >
      <svg
        viewBox="0 0 40 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-visible origin-bottom transition-transform duration-200 group-hover:scale-110 group-hover:rotate-[7deg]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="20" y1="3" x2="20" y2="25" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={palette.stopTop} />
            <stop offset="52%" stopColor={palette.stopMid} />
            <stop offset="100%" stopColor={palette.stopBottom} />
          </linearGradient>
        </defs>

        {/* Sculpted crown body whose concave lower arc hugs the circular avatar rim */}
        <path
          d="M 4 24 L 2.8 10.2 L 11.6 14.8 L 20 5 L 28.4 14.8 L 37.2 10.2 L 36 24 Q 20 17.4 4 24 Z"
          fill={`url(#${gradId})`}
          stroke={variant === 'dark' ? palette.strokeDark : palette.strokeLight}
          strokeWidth="1.55"
          strokeLinejoin="round"
        />

        {/* Curved lower rim highlight mirroring the avatar edge */}
        <path
          d="M 6.2 21.8 Q 20 16.4 33.8 21.8"
          stroke={palette.bandHighlight}
          strokeOpacity="0.88"
          strokeWidth="1.15"
          strokeLinecap="round"
        />

        {/* Tip finials */}
        <circle
          cx="2.8"
          cy="9.2"
          r="1.8"
          fill={palette.stopTop}
          stroke={variant === 'dark' ? palette.strokeDark : palette.strokeLight}
          strokeWidth="1.1"
        />
        <circle
          cx="20"
          cy="4.3"
          r="2.1"
          fill={palette.stopTop}
          stroke={variant === 'dark' ? palette.strokeDark : palette.strokeLight}
          strokeWidth="1.1"
        />
        <circle
          cx="37.2"
          cy="9.2"
          r="1.8"
          fill={palette.stopTop}
          stroke={variant === 'dark' ? palette.strokeDark : palette.strokeLight}
          strokeWidth="1.1"
        />

        {/* Center jewel glint */}
        <path
          d="M 20 11.3 L 22.3 14.1 L 20 16.9 L 17.7 14.1 Z"
          fill={palette.gemFill}
          fillOpacity="0.92"
        />
      </svg>
    </motion.span>
  );
}
