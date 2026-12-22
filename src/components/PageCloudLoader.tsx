import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../lib/i18n';

export type PageCloudLoaderPlacement = 'full' | 'right-half' | 'left-half';

interface PageCloudLoaderProps {
  visible: boolean;
  placement?: PageCloudLoaderPlacement;
  errorMessage?: string | null;
  onRetry?: () => void;
}

interface FloatingFrameConfig {
  id: string;
  startX: number;
  midX: number;
  endX: number;
  delay: number;
  stroke: string;
}

const FLOATING_FRAMES: FloatingFrameConfig[] = [
  { id: 'frame-left', startX: -30, midX: -18, endX: -4, delay: 0, stroke: '#0f172a' },
  { id: 'frame-center-left', startX: -9, midX: -5, endX: 0, delay: 0.55, stroke: '#059669' },
  { id: 'frame-center-right', startX: 11, midX: 6, endX: 1, delay: 1.1, stroke: '#0f172a' },
  { id: 'frame-right', startX: 30, midX: 17, endX: 4, delay: 1.65, stroke: '#059669' },
];

function WireframeImageCard({ stroke }: { stroke: string }) {
  return (
    <svg
      width="20"
      height="16"
      viewBox="0 0 20 16"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
    >
      <rect
        x="1"
        y="1"
        width="18"
        height="14"
        rx="3"
        stroke={stroke}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="5.75" cy="5.25" r="1.2" stroke={stroke} strokeWidth="1.05" />
      <path
        d="M3.2 12.2 L7.4 8.2 L10.3 10.7 L12.9 7.8 L16.8 12.2"
        stroke={stroke}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PageCloudLoader({
  visible,
  placement = 'full',
  errorMessage = null,
  onRetry,
}: PageCloudLoaderProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const positionClass =
    placement === 'right-half'
      ? 'fixed inset-0 lg:inset-y-0 lg:left-auto lg:right-0 lg:w-1/2 lg:rounded-l-[28px] lg:border-l lg:border-slate-200/85 lg:shadow-[-18px_0_48px_-18px_rgba(15,23,42,0.20)] z-[120] flex flex-col items-center justify-center px-6 select-none overflow-hidden'
      : placement === 'left-half'
        ? 'fixed inset-0 lg:inset-y-0 lg:left-0 lg:right-auto lg:w-1/2 lg:rounded-r-[28px] lg:border-r lg:border-slate-200/85 lg:shadow-[18px_0_48px_-18px_rgba(15,23,42,0.20)] z-[120] flex flex-col items-center justify-center px-6 select-none overflow-hidden'
        : 'fixed inset-0 z-[120] flex flex-col items-center justify-center px-6 select-none overflow-hidden';

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="page-cloud-loader"
          role="status"
          aria-live="polite"
          aria-label={t.common.loading}
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          className={positionClass}
          style={{
            background:
              'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
          }}
        >
          <div className="relative w-[196px] h-[148px] flex flex-col items-center justify-start">
            {/* Wireframe cloud outline SVG (pure borders, no solid fills) */}
            <motion.svg
              viewBox="0 0 180 110"
              fill="none"
              aria-hidden="true"
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      scale: [1, 1.025, 1],
                    }
              }
              transition={
                shouldReduceMotion
                  ? undefined
                  : {
                      duration: 2.2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
              className="relative z-10 w-[164px] h-[100px] will-change-transform"
            >
              {/* Delicate subtle inner wireframe contour echo */}
              <path
                d="M52 72.5 C40.5 72.5 32.5 64.5 32.5 54.5 C32.5 45.8 38.8 38.5 47.4 37 C50.8 25.5 61.5 17.5 74.2 17.5 C86.5 17.5 96.8 24.4 101 34.4 C104.2 32.7 107.9 31.8 111.8 31.8 C124.2 31.8 134 41.2 134 53.2 C142.2 54.5 147.8 60.6 147.8 68.1 C147.8 76.2 141 82.4 132 82.4"
                stroke="#10b981"
                strokeOpacity="0.4"
                strokeWidth="1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Primary outer wireframe cloud contour with gentle bottom intake opening */}
              <path
                d="M66 86 H47.5 C33.5 86 24 76.2 24 63 C24 51.4 32.3 41.6 43.7 39.6 C47.3 24.8 60.6 14 76.5 14 C91.2 14 103.8 23.1 108.4 36.1 C111.9 34.4 115.9 33.4 120.2 33.4 C135.4 33.4 147.5 45.1 147.5 59.8 C154.6 62.1 159.5 68.7 159.5 76.5 C159.5 82.1 154.9 86 148.5 86 H114"
                stroke="#0f172a"
                strokeWidth="1.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Subtle dashed intake bridge across cloud bottom */}
              <path
                d="M71 86 Q90 83 109 86"
                stroke="#0f172a"
                strokeOpacity="0.28"
                strokeWidth="1.15"
                strokeDasharray="2.5 3.5"
                strokeLinecap="round"
              />

              {/* Minimalist corner framing marks on cloud crest for architectural sketch feel */}
              <path
                d="M72 23.5 C78 21.8 84.5 22.8 89.2 25.8"
                stroke="#0f172a"
                strokeOpacity="0.22"
                strokeWidth="1.05"
                strokeLinecap="round"
              />

              {/* Subtle vertical wireframe stream lines indicating absorption */}
              <line
                x1="74"
                y1="91"
                x2="78"
                y2="106"
                stroke="#0f172a"
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="2 3"
                strokeLinecap="round"
              />
              <line
                x1="90"
                y1="89"
                x2="90"
                y2="108"
                stroke="#10b981"
                strokeOpacity="0.3"
                strokeWidth="1"
                strokeDasharray="2 3"
                strokeLinecap="round"
              />
              <line
                x1="106"
                y1="91"
                x2="102"
                y2="106"
                stroke="#0f172a"
                strokeOpacity="0.14"
                strokeWidth="1"
                strokeDasharray="2 3"
                strokeLinecap="round"
              />
            </motion.svg>

            {/* Tiny wireframe image cards flowing upward and being absorbed into the cloud */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[74px] h-[74px] flex items-center justify-center"
            >
              {shouldReduceMotion ? (
                <div className="flex items-center gap-3 opacity-80">
                  <WireframeImageCard stroke="#0f172a" />
                  <WireframeImageCard stroke="#059669" />
                  <WireframeImageCard stroke="#0f172a" />
                </div>
              ) : (
                FLOATING_FRAMES.map((frame) => (
                  <motion.div
                    key={frame.id}
                    initial={{
                      x: frame.startX,
                      y: 44,
                      opacity: 0,
                      scale: 0.88,
                    }}
                    animate={{
                      x: [frame.startX, frame.midX, frame.endX],
                      y: [46, 22, -10],
                      opacity: [0, 0.92, 0],
                      scale: [0.88, 1, 0.45],
                    }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      delay: frame.delay,
                      times: [0, 0.48, 1],
                      ease: 'easeInOut',
                    }}
                    className="absolute top-0 will-change-transform"
                  >
                    <WireframeImageCard stroke={frame.stroke} />
                  </motion.div>
                ))
              )}
            </div>
          </div>

          {errorMessage ? (
            <div className="mt-3 max-w-[300px] text-center flex flex-col items-center gap-3">
              <p className="text-[13.5px] leading-snug text-slate-700">
                {errorMessage}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 min-h-[38px] rounded-full bg-slate-950 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  {t.common.retry}
                </button>
              )}
            </div>
          ) : (
            <p className="mt-2 text-[13.5px] font-medium tracking-[0.02em] text-slate-700">
              {t.common.loading}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
