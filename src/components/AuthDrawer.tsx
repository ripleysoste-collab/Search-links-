import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import {
  completeDirectGoogleOAuthFromUrlParams,
  startDirectGoogleOAuthRequest,
} from '../lib/directGoogleOAuthClient';
import { useI18n, type TranslationDictionary } from '../lib/i18n';
import {
  fetchTurnstileConfig,
  preloadTurnstileScript,
  verifyTurnstileOnServer,
  type TurnstileConfig,
} from '../lib/turnstileClient';
import { SearchLinkLogo } from './SearchLinkLogo';
import { TurnstileWidget } from './TurnstileWidget';
import type { LegalDocId } from './LegalDocumentPage';
import authStudioProductsBackdrop from '../assets/images/auth_studio_backdrop_tall_1796912807788.webp';
import authMobileStudioBackdrop from '../assets/images/auth_mobile_studio_backdrop_1797178419252.webp';

interface AuthDrawerProps {
  open: boolean;
  onClose: () => void;
  onOpenLegalDoc?: (docId: LegalDocId) => void;
  externalAuthError?: string | null;
  onClearExternalAuthError?: () => void;
}

export function AuthDrawer({
  open,
  onClose,
  onOpenLegalDoc,
  externalAuthError,
  onClearExternalAuthError,
}: AuthDrawerProps) {
  const { t, locale } = useI18n();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsHighlight, setTermsHighlight] = useState(false);
  const [oauthFallbackUrl, setOauthFallbackUrl] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [turnstileConfig, setTurnstileConfig] = useState<TurnstileConfig | null>(null);
  const [turnstileStage, setTurnstileStage] = useState<
    'idle' | 'challenge' | 'verifying' | 'verified' | 'error'
  >('idle');
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const launchTimerRef = useRef<number | null>(null);

  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const processedPayloads = new Set<string>();

    const applyOAuthPayload = async (hash: string, search: string) => {
      if (!supabase) return;
      const dedupeKey = `${search}|${hash}`;
      if (!dedupeKey || dedupeKey === '|' || processedPayloads.has(dedupeKey)) {
        return;
      }
      processedPayloads.add(dedupeKey);

      const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
      const queryParams = new URLSearchParams(search.replace(/^\?/, ''));

      const oauthError =
        hashParams.get('error_description') ||
        queryParams.get('error_description') ||
        hashParams.get('error') ||
        queryParams.get('error');

      if (oauthError) {
        setGoogleLoading(false);
        setAuthError(translateSupabaseAuthError(oauthError, t));
        return;
      }

      const authCode = queryParams.get('code');
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');

      try {
        const directResult = await completeDirectGoogleOAuthFromUrlParams(
          search,
          hash,
          supabase,
        );
        if (directResult.handled) {
          if (directResult.ok) {
            setAuthSuccess(t.auth.googleSignedInSuccess);
            setOauthFallbackUrl(null);
          } else {
            setAuthError(translateSupabaseAuthError(directResult.error, t));
          }
          return;
        }

        if (authCode) {
          const { error } = await supabase.auth.exchangeCodeForSession(authCode);
          if (error) {
            const { data: sessionData } = await supabase.auth.getSession();
            if (sessionData.session) {
              setAuthSuccess(t.auth.googleSignedInSuccess);
              setOauthFallbackUrl(null);
            } else {
              setAuthError(translateSupabaseAuthError(error.message, t));
            }
          } else {
            setAuthSuccess(t.auth.googleSignedInSuccess);
            setOauthFallbackUrl(null);
          }
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) {
            setAuthError(translateSupabaseAuthError(error.message, t));
          } else {
            setAuthSuccess(t.auth.googleSignedInSuccess);
            setOauthFallbackUrl(null);
          }
        }
      } finally {
        setGoogleLoading(false);
      }
    };

    const handleWindowMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as
        | { type?: string; hash?: string; search?: string }
        | undefined;
      if (data?.type === 'SEARCHLINK_OAUTH_RESULT') {
        void applyOAuthPayload(data.hash || '', data.search || '');
      }
    };

    window.addEventListener('message', handleWindowMessage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel('searchlink-oauth');
        channel.onmessage = (event: MessageEvent) => {
          const data = event.data as
            | { type?: string; hash?: string; search?: string }
            | undefined;
          if (data?.type === 'SEARCHLINK_OAUTH_RESULT') {
            void applyOAuthPayload(data.hash || '', data.search || '');
          }
        };
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener('message', handleWindowMessage);
      channel?.close();
    };
  }, [t]);

  useEffect(() => {
    if (open) {
      if (externalAuthError) {
        setAuthError(translateSupabaseAuthError(externalAuthError, t));
      }
      void fetchTurnstileConfig().then((config) => {
        setTurnstileConfig(config);
        if (config.enabled) {
          void preloadTurnstileScript().catch(() => {});
        }
      });
      return;
    }
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    setAcceptedTerms(false);
    setTermsHighlight(false);
    setAuthError(null);
    setAuthSuccess(null);
    setGoogleLoading(false);
    setOauthFallbackUrl(null);
    setTurnstileStage('idle');
    setTurnstileError(null);
  }, [open, externalAuthError, t]);

  const launchGoogleOAuth = async () => {
    if (!supabase) {
      setAuthError(t.auth.supabaseMissingError);
      return;
    }

    onClearExternalAuthError?.();
    setAuthError(null);
    setAuthSuccess(null);
    setOauthFallbackUrl(null);
    setGoogleLoading(true);

    const isInsideIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    try {
      const directStart = await startDirectGoogleOAuthRequest();
      if (directStart.enabled) {
        if (!directStart.ok) {
          setGoogleLoading(false);
          setAuthError(directStart.error);
          return;
        }

        if (!isInsideIframe) {
          window.location.assign(directStart.url);
          return;
        }

        const width = 520;
        const height = 650;
        const left = Math.max(
          0,
          Math.round(window.screenX + (window.outerWidth - width) / 2),
        );
        const top = Math.max(
          0,
          Math.round(window.screenY + (window.outerHeight - height) / 2),
        );

        const popup = window.open(
          directStart.url,
          'searchlink_google_oauth',
          `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no`,
        );

        if (!popup) {
          setGoogleLoading(false);
          setOauthFallbackUrl(directStart.url);
          setAuthError(t.auth.popupBlockedError);
          return;
        }

        const closeWatcher = window.setInterval(() => {
          if (popup.closed) {
            window.clearInterval(closeWatcher);
            setGoogleLoading(false);
          }
        }, 500);
        return;
      }

      if (!isInsideIframe) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
          },
        });
        if (error) {
          setGoogleLoading(false);
          setAuthError(translateSupabaseAuthError(error.message, t));
        }
        return;
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          skipBrowserRedirect: true,
        },
      });

      if (error || !data?.url) {
        setGoogleLoading(false);
        setAuthError(
          error
            ? translateSupabaseAuthError(error.message, t)
            : t.auth.googleLinkError,
        );
        return;
      }

      const width = 520;
      const height = 650;
      const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - width) / 2));
      const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - height) / 2));

      const popup = window.open(
        data.url,
        'searchlink_google_oauth',
        `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no`,
      );

      if (!popup) {
        setGoogleLoading(false);
        setOauthFallbackUrl(data.url);
        setAuthError(t.auth.popupBlockedError);
        return;
      }

      const closeWatcher = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(closeWatcher);
          setGoogleLoading(false);
        }
      }, 500);
    } catch (err) {
      setGoogleLoading(false);
      setAuthError(
        err instanceof Error
          ? translateSupabaseAuthError(err.message, t)
          : t.auth.googleSignInError,
      );
    }
  };

  const handleGoogleSignIn = async () => {
    if (!acceptedTerms) {
      setTermsHighlight(true);
      setAuthError(t.auth.termsError);
      return;
    }

    if (!supabase) {
      setAuthError(t.auth.supabaseMissingError);
      return;
    }

    if (
      turnstileStage === 'challenge' ||
      turnstileStage === 'verifying' ||
      turnstileStage === 'verified'
    ) {
      return;
    }

    setAuthError(null);
    setAuthSuccess(null);
    setOauthFallbackUrl(null);
    setTurnstileError(null);

    const config = turnstileConfig ?? (await fetchTurnstileConfig());
    setTurnstileConfig(config);

    if (config.enabled && config.siteKey) {
      setTurnstileResetKey((prev) => prev + 1);
      setTurnstileStage('challenge');
      return;
    }

    await launchGoogleOAuth();
  };

  const handleTurnstileToken = async (token: string) => {
    setTurnstileStage('verifying');
    setTurnstileError(null);
    try {
      const result = await verifyTurnstileOnServer({
        token,
        mode: 'auth',
      });
      if (!result.verified) {
        setTurnstileStage('error');
        setTurnstileError(result.error || t.auth.turnstileBotDetectedError);
        return;
      }
      setTurnstileStage('verified');
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
      launchTimerRef.current = window.setTimeout(() => {
        launchTimerRef.current = null;
        setTurnstileStage('idle');
        void launchGoogleOAuth();
      }, shouldReduceMotion ? 60 : 380);
    } catch {
      setTurnstileStage('error');
      setTurnstileError(t.auth.turnstileBotDetectedError);
    }
  };

  const handleTurnstileRetry = () => {
    setTurnstileError(null);
    setTurnstileResetKey((prev) => prev + 1);
    setTurnstileStage('challenge');
  };

  const handleTurnstileCancel = () => {
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    setTurnstileError(null);
    setTurnstileStage('idle');
  };

  const panelInitial = shouldReduceMotion
    ? { opacity: 0 }
    : isDesktop
      ? { x: '100%' }
      : { opacity: 0, y: 18 };

  const panelAnimate = shouldReduceMotion
    ? { opacity: 1 }
    : isDesktop
      ? { x: 0 }
      : { opacity: 1, y: 0 };

  const panelExit = shouldReduceMotion
    ? { opacity: 0 }
    : isDesktop
      ? { x: '100%' }
      : { opacity: 0, y: 14 };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-stretch lg:justify-end">
          {/* Desktop dimmed scrim covering visible left half; mobile uses full-screen /login */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
            onClick={onClose}
            className="hidden lg:block fixed inset-y-0 left-0 w-1/2 bg-slate-950/55"
          />

          {/* Full-screen /login on mobile (same luminous phone background), right half-screen drawer on desktop */}
          <motion.section
            key={isDesktop ? 'desktop-auth-panel' : 'mobile-login-route'}
            role="dialog"
            aria-modal="true"
            aria-label={t.auth.drawerAriaGuest}
            initial={panelInitial}
            animate={panelAnimate}
            exit={panelExit}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: isDesktop ? 0.36 : 0.26, ease: [0.22, 1, 0.36, 1] }
            }
            className="relative z-10 w-full h-dvh lg:w-1/2 lg:h-full bg-[#f8fbff] lg:bg-white lg:shadow-[-24px_0_80px_-16px_rgba(15,23,42,0.35)] lg:border-l lg:border-slate-200/80 flex flex-col overflow-hidden"
          >
            {/* Mobile-only dedicated editorial studio product backdrop filling the mobile screen */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 lg:hidden overflow-hidden bg-white"
            >
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 1.03, y: -6 }
                }
                animate={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, y: 0 }
                }
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.7,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute inset-0 overflow-hidden"
              >
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          scale: [1, 1.025, 1],
                          y: [0, -4, 0],
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: 14,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                  className="w-full h-full will-change-transform"
                >
                  <img
                    src={authMobileStudioBackdrop}
                    alt=""
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-cover object-top"
                  />
                </motion.div>
              </motion.div>

              {/* Soft transparent-to-white scrim keeping mobile login typography crisp */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 26%, rgba(255,255,255,0.48) 46%, rgba(255,255,255,0.88) 68%, rgba(255,255,255,0.96) 100%)',
                }}
              />

              {/* Subtle cool-alabaster atmospheric glow drifting across the studio transition */}
              <motion.div
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        x: ['-10%', '10%', '-10%'],
                        opacity: [0.28, 0.56, 0.28],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: 12,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className="absolute left-1/2 top-[38%] -translate-x-1/2 w-[120%] h-[28%] will-change-transform"
                style={{
                  background:
                    'radial-gradient(ellipse 48% 52% at 50% 50%, rgba(219, 234, 254, 0.26) 0%, rgba(209, 250, 229, 0.14) 48%, transparent 76%)',
                }}
              />
            </div>

            {/* Desktop-only full-height studio product background filling 100% of the registration canvas */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 hidden lg:block overflow-hidden bg-white"
            >
              {/* Full-bleed 3:4 studio product photography covering the entire background */}
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 1.025, y: -6 }
                }
                animate={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, scale: 1, y: 0 }
                }
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.75,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute inset-x-0 -top-14 [@media(max-height:800px)]:-top-32 bottom-0 overflow-hidden"
              >
                <motion.div
                  animate={
                    shouldReduceMotion
                      ? undefined
                      : {
                          scale: [1, 1.024, 1],
                          y: [0, -5, 0],
                        }
                  }
                  transition={
                    shouldReduceMotion
                      ? undefined
                      : {
                          duration: 14,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }
                  }
                  className="w-full h-full will-change-transform"
                >
                  <img
                    src={authStudioProductsBackdrop}
                    alt=""
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-cover object-top"
                  />
                </motion.div>
              </motion.div>

              {/* Soft transparent-to-white whisper veil keeping form typography crisp over real studio paper */}
              <div
                className="absolute inset-x-0 top-[42%] [@media(max-height:800px)]:top-[35%] bottom-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.34) 36%, rgba(255,255,255,0.68) 100%)',
                }}
              />

              {/* Flowing subtle sage-pearl aurora wave breathing softly across the studio floor */}
              <motion.div
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        x: ['-12%', '12%', '-12%'],
                        scale: [0.97, 1.06, 0.97],
                        opacity: [0.36, 0.72, 0.36],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: 11,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className="absolute left-1/2 top-[38%] -translate-x-1/2 w-[115%] h-[34%] will-change-transform"
                style={{
                  background:
                    'radial-gradient(ellipse 46% 52% at 50% 50%, rgba(167, 243, 208, 0.22) 0%, rgba(209, 250, 229, 0.12) 42%, transparent 74%)',
                }}
              />

              {/* Secondary soft alabaster-blue breath drifting across the lower background */}
              <motion.div
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        x: ['10%', '-10%', '10%'],
                        opacity: [0.24, 0.54, 0.24],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: 14,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                className="absolute left-1/2 top-[48%] -translate-x-1/2 w-[110%] h-[34%] will-change-transform"
                style={{
                  background:
                    'radial-gradient(ellipse 44% 50% at 50% 50%, rgba(219, 234, 254, 0.24) 0%, rgba(236, 253, 245, 0.14) 44%, transparent 74%)',
                }}
              />
            </div>

            {/* Top bar */}
            <div className="relative z-10 flex items-center justify-between px-5 sm:px-8 lg:px-10 pt-4 lg:pt-6 pb-3 shrink-0">
              <SearchLinkLogo size="sm" onDarkBackground={false} />

              <button
                type="button"
                onClick={onClose}
                aria-label={t.auth.closePanelAria}
                className="w-10 h-10 lg:w-9 lg:h-9 rounded-full flex items-center justify-center bg-white/85 lg:bg-transparent backdrop-blur-sm lg:backdrop-blur-none border border-white/90 lg:border-transparent shadow-[0_6px_16px_-6px_rgba(15,23,42,0.18)] lg:shadow-none text-slate-800 lg:text-slate-500 hover:text-slate-950 hover:bg-white lg:hover:bg-slate-950/[0.06] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
              >
                <X className="w-4.5 h-4.5" aria-hidden="true" />
              </button>
            </div>

            {/* Google-only authentication floating directly on the connected canvas (no card container) */}
            <div className="relative z-10 flex-1 overflow-y-auto flex items-end justify-center px-6 sm:px-10 lg:px-14 pt-[33dvh] pb-8 sm:pt-[34dvh] sm:pb-10 lg:pt-[220px] [@media(max-height:800px)]:lg:pt-[235px] xl:pt-[245px] lg:pb-10 [@media(max-height:800px)]:lg:pb-5 xl:pb-12">
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: isDesktop ? 16 : 0 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.45,
                  delay: shouldReduceMotion || !isDesktop ? 0 : 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="w-full max-w-[420px] my-auto lg:my-0"
              >
                <div className="mb-7 [@media(max-height:800px)]:mb-4">
                  <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-tight text-slate-950 leading-[1.15] text-balance">
                    {t.auth.loginHeading}
                  </h2>
                  <p className="mt-2.5 [@media(max-height:800px)]:mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {t.auth.loginSubtitle}
                  </p>
                </div>

                <label
                  htmlFor="accept-legal-terms"
                  className={`mb-4 [@media(max-height:800px)]:mb-3 flex items-start gap-2.5 cursor-pointer select-none rounded-xl transition-colors ${
                    termsHighlight ? 'ring-2 ring-rose-400/70 bg-rose-50/40 p-2 -mx-2' : 'py-1'
                  }`}
                >
                  <input
                    id="accept-legal-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAcceptedTerms(checked);
                      if (checked) {
                        setTermsHighlight(false);
                        setAuthError((prev) =>
                          prev === t.auth.termsError ? null : prev,
                        );
                      }
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-slate-900 accent-slate-900 focus:ring-slate-400 shrink-0 cursor-pointer"
                  />
                  <span className="text-[13px] font-normal text-slate-700 leading-snug">
                    {onOpenLegalDoc ? (
                      <>
                        {t.auth.acceptTermsPrefix}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onOpenLegalDoc('terms');
                          }}
                          className="text-blue-600 hover:text-blue-700 hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:underline"
                        >
                          {t.auth.acceptTermsLinkLabel}
                        </button>
                        {t.auth.acceptTermsMiddle}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onOpenLegalDoc('privacy');
                          }}
                          className="text-blue-600 hover:text-blue-700 hover:underline font-medium cursor-pointer focus-visible:outline-none focus-visible:underline"
                        >
                          {t.auth.acceptPrivacyLinkLabel}
                        </button>
                        {t.auth.acceptTermsSuffix}
                      </>
                    ) : (
                      t.auth.acceptTermsLabel
                    )}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={
                    googleLoading ||
                    turnstileStage === 'verifying' ||
                    turnstileStage === 'verified'
                  }
                  aria-disabled={!acceptedTerms}
                  className={`w-full h-13 rounded-full bg-white border border-slate-200/95 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.09)] px-5 flex items-center justify-center gap-3 text-[15px] font-medium text-slate-800 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer ${
                    acceptedTerms
                      ? 'hover:border-slate-300 hover:bg-slate-50/85 active:scale-[0.99] opacity-100'
                      : 'opacity-60'
                  }`}
                >
                  {googleLoading || turnstileStage === 'verifying' ? (
                    <Loader2 className="w-4.5 h-4.5 animate-spin text-slate-600 shrink-0" />
                  ) : (
                    <GoogleLogoIcon />
                  )}
                  <span>
                    {googleLoading
                      ? t.auth.connectingGoogle
                      : turnstileStage === 'verifying'
                        ? t.auth.turnstileVerifyingLabel
                        : t.auth.continueWithGoogle}
                  </span>
                </button>

                {oauthFallbackUrl && (
                  <a
                    href={oauthFallbackUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 w-full h-10 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-800 flex items-center justify-center transition-colors"
                  >
                    {t.auth.openGoogleNewTab}
                  </a>
                )}

                {authError && (
                  <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
                    {authError}
                  </p>
                )}

                {authSuccess && (
                  <p role="status" className="mt-3 text-xs font-medium text-emerald-700">
                    {authSuccess}
                  </p>
                )}

                <div className="my-6 [@media(max-height:800px)]:my-3.5 border-t border-slate-200/80" />

                <div className="relative min-h-[108px] [@media(max-height:800px)]:min-h-[86px]">
                  <AnimatePresence mode="wait" initial={false}>
                    {turnstileStage === 'idle' ? (
                      <motion.ul
                        key="auth-feature-bullets"
                        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-3 [@media(max-height:800px)]:space-y-2 text-[13px] text-slate-600"
                      >
                        <li className="flex items-center gap-3">
                          <ShieldCheck className="w-4 h-4 text-slate-800 shrink-0" aria-hidden="true" />
                          <span>{t.auth.bullet1}</span>
                        </li>
                        <li className="flex items-center gap-3">
                          <Database className="w-4 h-4 text-slate-800 shrink-0" aria-hidden="true" />
                          <span>{t.auth.bullet2}</span>
                        </li>
                        <li className="flex items-center gap-3">
                          <KeyRound className="w-4 h-4 text-slate-800 shrink-0" aria-hidden="true" />
                          <span>{t.auth.bullet3}</span>
                        </li>
                      </motion.ul>
                    ) : (
                      <motion.div
                        key="auth-turnstile-slot"
                        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 26 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-col items-center gap-2 py-1"
                      >
                        {turnstileStage === 'verified' ? (
                          <div className="flex items-center justify-center gap-1.5 py-5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t.auth.turnstileVerifiedLabel}</span>
                          </div>
                        ) : turnstileStage === 'error' ? (
                          <div className="flex flex-col items-center gap-1.5 py-3 text-center">
                            <p role="alert" className="text-[11px] font-medium text-rose-600 leading-snug">
                              {turnstileError || t.auth.turnstileBotDetectedError}
                            </p>
                            <div className="flex items-center justify-center gap-3 text-[11px] font-medium">
                              <button
                                type="button"
                                onClick={handleTurnstileRetry}
                                className="text-slate-900 hover:text-slate-700 underline underline-offset-2 cursor-pointer"
                              >
                                {t.auth.turnstileRetryButton}
                              </button>
                              <button
                                type="button"
                                onClick={handleTurnstileCancel}
                                className="text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
                              >
                                {t.auth.turnstileCancelButton}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-full">
                              {turnstileConfig?.siteKey && (
                                <TurnstileWidget
                                  siteKey={turnstileConfig.siteKey}
                                  action="auth_google"
                                  language={locale}
                                  resetKey={turnstileResetKey}
                                  loadingLabel={t.auth.turnstileLoadingLabel}
                                  onToken={(token) => void handleTurnstileToken(token)}
                                  onError={() => {
                                    setTurnstileStage('error');
                                    setTurnstileError(t.auth.turnstileBotDetectedError);
                                  }}
                                  onExpire={() => {
                                    setTurnstileStage('error');
                                    setTurnstileError(t.auth.turnstileBotDetectedError);
                                  }}
                                />
                              )}
                            </div>

                            {turnstileStage === 'verifying' ? (
                              <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600">
                                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                                <span>{t.auth.turnstileVerifyingLabel}</span>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-500 text-center leading-snug">
                                {t.auth.turnstileCheckingSubtitle}{' '}
                                <button
                                  type="button"
                                  onClick={handleTurnstileCancel}
                                  className="text-slate-600 hover:text-slate-900 underline underline-offset-2 font-medium cursor-pointer"
                                >
                                  {t.auth.turnstileCancelButton}
                                </button>
                              </p>
                            )}
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

function translateSupabaseAuthError(
  message: string,
  t: TranslationDictionary,
): string {
  const lower = message.toLowerCase();
  if (lower.includes('provider is not enabled')) {
    return t.auth.errProviderNotEnabled;
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return t.auth.errRateLimit;
  }
  return message;
}

function GoogleLogoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.225 1.16-3.25 0-6.01-2.19-6.995-5.14H1.01v3.14C3.03 21.16 7.2 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.005 14.01a7.21 7.21 0 0 1 0-4.62V6.25H1.01a11.997 11.997 0 0 0 0 10.9l3.995-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.795 0 3.41.62 4.68 1.835l3.51-3.51C18.075 1.09 15.295 0 12 0 7.2 0 3.03 2.84 1.01 6.25l3.995 3.14c.985-2.95 3.745-5.14 6.995-5.14Z"
      />
    </svg>
  );
}
