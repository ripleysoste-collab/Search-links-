import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Bot,
  Briefcase,
  Building2,
  Code2,
  Compass,
  Image as ImageIcon,
  Layers,
  Loader2,
  PlayCircle,
  Search,
  Share2,
  Store,
  User,
  UserCheck,
  Users,
  Workflow,
} from 'lucide-react';
import desktopDesertBg from '../assets/images/bg_desert_desktop_1794853953945.jpg';
import { useI18n } from '../lib/i18n';
import {
  WELCOME_SURVEY_QUESTIONS,
  getWelcomeSurveyStepProgress,
  validateWelcomeSurveyAnswers,
  type WelcomeSurveyCodes,
  type WelcomeSurveyIconKey,
} from '../lib/welcomeSurvey';

interface WelcomeSurveyOverlayProps {
  open: boolean;
  onSubmitAnswers: (
    codes: WelcomeSurveyCodes,
  ) => Promise<{ ok: boolean; reason?: string }>;
  onFinishTransition: () => void;
}

function renderSurveyOptionIcon(iconKey: WelcomeSurveyIconKey) {
  const cls = 'w-5 h-5 shrink-0';
  switch (iconKey) {
    case 'agency':
      return <Briefcase className={cls} aria-hidden="true" />;
    case 'founder':
      return <Store className={cls} aria-hidden="true" />;
    case 'entrepreneur':
      return <Compass className={cls} aria-hidden="true" />;
    case 'developer':
      return <Code2 className={cls} aria-hidden="true" />;
    case 'solo':
      return <User className={cls} aria-hidden="true" />;
    case 'small_team':
      return <Users className={cls} aria-hidden="true" />;
    case 'growing_team':
      return <Layers className={cls} aria-hidden="true" />;
    case 'enterprise':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'search':
      return <Search className={cls} aria-hidden="true" />;
    case 'social':
      return <Share2 className={cls} aria-hidden="true" />;
    case 'video':
      return <PlayCircle className={cls} aria-hidden="true" />;
    case 'referral':
      return <UserCheck className={cls} aria-hidden="true" />;
    case 'bot_catalog':
      return <Bot className={cls} aria-hidden="true" />;
    case 'automation':
      return <Workflow className={cls} aria-hidden="true" />;
    case 'agency_mode':
      return <Users className={cls} aria-hidden="true" />;
    case 'optimize_images':
      return <ImageIcon className={cls} aria-hidden="true" />;
  }
}

export function WelcomeSurveyOverlay({
  open,
  onSubmitAnswers,
  onFinishTransition,
}: WelcomeSurveyOverlayProps) {
  const { t } = useI18n();
  const shouldReduceMotion = useReducedMotion();

  const [stepIndex, setStepIndex] = useState(0);
  const [selectedCodes, setSelectedCodes] = useState<Partial<WelcomeSurveyCodes>>({});
  const [pendingCode, setPendingCode] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'questions' | 'thanks'>('questions');

  const advanceTimerRef = useRef<number | null>(null);
  const thanksTimerRef = useRef<number | null>(null);
  const onFinishRef = useRef(onFinishTransition);
  onFinishRef.current = onFinishTransition;

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      setSelectedCodes({});
      setPendingCode(null);
      setIsSubmitting(false);
      setSubmitError(null);
      setPhase('questions');
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      if (thanksTimerRef.current !== null) {
        window.clearTimeout(thanksTimerRef.current);
        thanksTimerRef.current = null;
      }
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
      if (thanksTimerRef.current !== null) {
        window.clearTimeout(thanksTimerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const totalSteps = WELCOME_SURVEY_QUESTIONS.length;
  const activeSpec =
    WELCOME_SURVEY_QUESTIONS[Math.min(stepIndex, totalSteps - 1)];
  const questionCopy = t.welcomeSurvey.questions[activeSpec.key];
  const progressPercent = getWelcomeSurveyStepProgress(stepIndex);
  const isWideSlim = activeSpec.desktopLayout === 'wide_slim';

  const currentSelectionForStep =
    stepIndex === 0
      ? selectedCodes.c1
      : stepIndex === 1
        ? selectedCodes.c2
        : stepIndex === 2
          ? selectedCodes.c3
          : selectedCodes.c4;

  const handleSelectOption = async (code: number) => {
    if (isSubmitting || phase !== 'questions') return;
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    setSubmitError(null);
    setPendingCode(code);

    const nextAnswers: Partial<WelcomeSurveyCodes> = { ...selectedCodes };
    if (stepIndex === 0) nextAnswers.c1 = code;
    if (stepIndex === 1) nextAnswers.c2 = code;
    if (stepIndex === 2) nextAnswers.c3 = code;
    if (stepIndex === 3) nextAnswers.c4 = code;
    setSelectedCodes(nextAnswers);

    if (stepIndex < totalSteps - 1) {
      const delay = shouldReduceMotion ? 40 : 145;
      advanceTimerRef.current = window.setTimeout(() => {
        setPendingCode(null);
        setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
      }, delay);
      return;
    }

    const validPayload = validateWelcomeSurveyAnswers(nextAnswers);
    if (!validPayload) {
      setPendingCode(null);
      setSubmitError(t.welcomeSurvey.saveErrorNotice);
      return;
    }

    setIsSubmitting(true);
    const result = await onSubmitAnswers(validPayload);
    setIsSubmitting(false);

    if (!result.ok) {
      setPendingCode(null);
      setSubmitError(t.welcomeSurvey.saveErrorNotice);
      return;
    }

    setPendingCode(null);
    setPhase('thanks');
    const holdMs = shouldReduceMotion ? 800 : 1650;
    thanksTimerRef.current = window.setTimeout(() => {
      onFinishRef.current();
    }, holdMs);
  };

  const handleBack = () => {
    if (isSubmitting || stepIndex <= 0 || phase !== 'questions') return;
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    setPendingCode(null);
    setSubmitError(null);
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.welcomeSurvey.dialogAria}
      data-testid="welcome-survey-overlay"
      className="fixed inset-0 z-[110] flex flex-col justify-between overflow-y-auto px-5 py-7 sm:px-8 sm:py-10 lg:px-12 lg:py-12"
    >
      {/* Mobile-only ambient mint backdrop identical to mobile home */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 lg:hidden"
        style={{
          background:
            'radial-gradient(circle at 85% 88%, rgba(16,185,129,0.13) 0%, transparent 56%), radial-gradient(circle at 16% 18%, rgba(16,185,129,0.08) 0%, transparent 54%), linear-gradient(180deg, #f8fcfa 0%, #f4fbf7 52%, #f2fbf6 100%)',
        }}
      />

      {/* Desktop-only daytime desert backdrop identical to desktop home */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 z-0 hidden lg:block overflow-hidden bg-[#0e1013]"
      >
        <img
          src={desktopDesertBg}
          alt=""
          decoding="sync"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-black/50" />
      </div>

      {/* Main full-viewport content layer */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center w-full">
        <AnimatePresence mode="wait">
          {phase === 'thanks' ? (
            <motion.div
              key="survey-thanks"
              data-testid="welcome-survey-thanks"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0.05 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-2xl text-center px-4"
            >
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-slate-900 lg:text-white [text-wrap:balance] lg:drop-shadow-[0_2px_18px_rgba(0,0,0,0.45)]">
                {t.welcomeSurvey.thanksMessage}
              </h1>
            </motion.div>
          ) : (
            <motion.div
              key={`survey-step-${activeSpec.key}`}
              data-testid={`welcome-survey-step-${activeSpec.stepNumber}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: shouldReduceMotion ? 0.05 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`w-full mx-auto flex flex-col items-center ${
                isWideSlim ? 'max-w-[1120px]' : 'max-w-[1000px]'
              }`}
            >
              {/* Slim top progress row (unboxed tabular counter + hairline bar) */}
              <div className="w-full max-w-md mb-8 sm:mb-10 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-600 lg:text-white/80">
                  <div className="min-w-[68px]">
                    {stepIndex > 0 && (
                      <button
                        type="button"
                        onClick={handleBack}
                        disabled={isSubmitting}
                        className="inline-flex items-center gap-1.5 min-h-[36px] -ml-1 px-1.5 rounded-lg text-slate-700 hover:text-slate-950 lg:text-white/85 lg:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 lg:focus-visible:ring-white"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.welcomeSurvey.backLabel}</span>
                      </button>
                    )}
                  </div>
                  <span className="tabular-nums tracking-tight lg:drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)]">
                    {t.welcomeSurvey.stepProgress(activeSpec.stepNumber, totalSteps)}
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="h-1 w-full rounded-full bg-slate-900/10 lg:bg-white/25 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-slate-900 lg:bg-white transition-all duration-200 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Question header */}
              <div className="w-full max-w-2xl text-center mb-7 sm:mb-9 lg:mb-10 px-1">
                <h1 className="text-2xl sm:text-3xl lg:text-[2.35rem] lg:leading-[1.15] font-semibold tracking-tight text-slate-900 lg:text-white [text-wrap:balance] lg:drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
                  {questionCopy.title}
                </h1>
                <p className="mt-2.5 text-sm sm:text-base text-slate-600 lg:text-white/85 [text-wrap:balance] lg:drop-shadow-[0_1px_10px_rgba(0,0,0,0.4)]">
                  {questionCopy.subtitle}
                </p>
              </div>

              {/* Options: horizontal side-by-side grid on desktop; Q3 uses wider & slimmer proportions */}
              <div
                data-layout={activeSpec.desktopLayout}
                className={
                  isWideSlim
                    ? 'w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 lg:gap-4'
                    : 'w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 lg:gap-4'
                }
              >
                {activeSpec.options.map((opt) => {
                  const copy = questionCopy.options[opt.optionKey] ?? {
                    label: opt.optionKey,
                    hint: '',
                  };
                  const isSelected =
                    pendingCode === opt.code || currentSelectionForStep === opt.code;

                  return (
                    <button
                      key={opt.code}
                      type="button"
                      disabled={isSubmitting}
                      data-testid={`welcome-survey-option-${opt.code}`}
                      onClick={() => void handleSelectOption(opt.code)}
                      className={`group relative w-full text-left rounded-2xl transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 lg:focus-visible:ring-white disabled:opacity-65 disabled:cursor-wait ${
                        isWideSlim
                          ? 'min-h-[58px] lg:min-h-[64px] px-4 py-3.5 lg:px-5 lg:py-3.5 flex flex-row items-center gap-3.5'
                          : 'min-h-[72px] lg:min-h-[168px] px-4 py-4 lg:p-6 flex flex-row lg:flex-col items-center lg:items-start justify-start lg:justify-between gap-3.5 lg:gap-4'
                      } ${
                        isSelected
                          ? 'bg-slate-900 text-white shadow-[0_14px_30px_rgba(15,23,42,0.22)] lg:bg-white lg:text-slate-950 lg:ring-2 lg:ring-white lg:scale-[1.01]'
                          : 'bg-white text-slate-900 border border-slate-200/80 shadow-[0_8px_22px_rgba(15,23,42,0.06)] hover:border-slate-300 hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)] lg:border-white/70 lg:bg-white/95 lg:hover:bg-white lg:shadow-[0_14px_32px_rgba(15,23,42,0.24)] active:scale-[0.99]'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center rounded-xl shrink-0 transition-colors ${
                          isWideSlim ? 'w-9 h-9' : 'w-10 h-10'
                        } ${
                          isSelected
                            ? 'bg-white/15 text-white lg:bg-slate-900 lg:text-white'
                            : 'bg-slate-100 text-slate-800 group-hover:bg-slate-900 group-hover:text-white'
                        }`}
                      >
                        {isSubmitting && pendingCode === opt.code ? (
                          <Loader2 className="w-4.5 h-4.5 animate-spin" aria-hidden="true" />
                        ) : (
                          renderSurveyOptionIcon(opt.icon)
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div
                          className={`font-semibold tracking-tight leading-snug ${
                            isWideSlim
                              ? 'text-[14.5px] sm:text-[15px] whitespace-nowrap truncate'
                              : 'text-[15px] sm:text-base'
                          }`}
                        >
                          {copy.label}
                        </div>
                        {copy.hint ? (
                          <div
                            className={`mt-1 text-xs leading-relaxed ${
                              isSelected
                                ? 'text-white/75 lg:text-slate-600'
                                : 'text-slate-500'
                            }`}
                          >
                            {copy.hint}
                          </div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-5 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 lg:bg-red-950/85 lg:text-red-100 lg:border-red-400/40"
                >
                  {submitError}
                </p>
              )}

              {isSubmitting && (
                <p className="mt-4 text-xs font-medium text-slate-600 lg:text-white/80">
                  {t.welcomeSurvey.savingLabel}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
