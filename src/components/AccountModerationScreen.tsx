import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { getModerationReasonByCode } from '../../lib/moderationReasons';
import type { AccountModerationInfo } from '../lib/accountActionsClient';
import { SearchLinkLogo } from './SearchLinkLogo';

export const APPEALS_EMAIL = 'appeals@botvexapi.com';

interface AccountModerationScreenProps {
  email: string;
  moderation: AccountModerationInfo;
  onSignOut: () => void;
}

function formatModerationDateTime(iso: string | null): string {
  if (!iso) return 'momento reciente';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'momento reciente';
  try {
    return new Intl.DateTimeFormat('es', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(parsed);
  } catch {
    return parsed.toLocaleString();
  }
}

export function AccountModerationScreen({
  email,
  moderation,
  onSignOut,
}: AccountModerationScreenProps) {
  const [showMoreInfo, setShowMoreInfo] = useState(false);
  const isBlocked = moderation.status === 'blocked';
  const reasonDef = getModerationReasonByCode(moderation.reasonCode);
  const formattedReviewStart = formatModerationDateTime(
    moderation.reviewStartedAt,
  );
  const appealSubject = encodeURIComponent(
    `Appeal - Account Review (${email || 'BotVex API'})`,
  );
  const appealHref = `mailto:${APPEALS_EMAIL}?subject=${appealSubject}`;

  return (
    <div className="min-h-dvh w-full bg-white flex flex-col">
      {/* Minimal centered content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[420px] flex flex-col items-center text-center">
          <div className="mb-8">
            <SearchLinkLogo size="md" />
          </div>

          {isBlocked ? (
            <>
              <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] text-slate-950 leading-snug">
                Su cuenta ha sido bloqueada
              </h1>

              <p className="mt-4 text-[14.5px] text-slate-600 leading-relaxed">
                En representación de <span className="font-medium text-slate-900">Search Link Corp</span>, empresa matriz de la plataforma, le informamos que su cuenta{' '}
                {email ? (
                  <span className="font-medium text-slate-900 break-all">
                    ({email})
                  </span>
                ) : null}{' '}
                ha sido bloqueada de forma definitiva. Todos sus servicios y archivos han sido eliminados en su totalidad de R2 y de la base de datos. No se aceptan apelaciones.
              </p>

              <button
                type="button"
                onClick={() => setShowMoreInfo((prev) => !prev)}
                className="mt-6 text-[13.5px] font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
              >
                Ver más
              </button>

              {showMoreInfo && (
                <div className="mt-4 w-full max-w-[380px] rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-4 text-left">
                  {reasonDef ? (
                    <>
                      <p className="text-[13px] font-semibold text-slate-900">
                        {reasonDef.titleEs}
                      </p>
                      <p className="mt-1.5 text-[12.5px] text-slate-600 leading-relaxed">
                        {reasonDef.summaryEs}
                      </p>
                    </>
                  ) : (
                    <p className="text-[12.5px] text-slate-600 leading-relaxed">
                      Esta medida responde al incumplimiento de las políticas de uso y seguridad de Search Link Corp.
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] text-slate-950 leading-snug">
                Su cuenta está en revisión
              </h1>

              <p className="mt-4 text-[14.5px] text-slate-600 leading-relaxed">
                Su cuenta{' '}
                {email ? (
                  <span className="font-medium text-slate-900 break-all">
                    {email}
                  </span>
                ) : null}{' '}
                se encuentra en revisión desde el{' '}
                <span className="font-medium text-slate-900">
                  {formattedReviewStart}
                </span>{' '}
                por parte del equipo de{' '}
                <span className="font-medium text-slate-900">
                  Search Link Corp
                </span>
                , empresa matriz de la plataforma. Mientras finaliza el proceso no es posible acceder a sus servicios.
              </p>

              <a
                href={appealHref}
                className="mt-7 inline-flex items-center justify-center h-10 px-7 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13.5px] font-semibold transition-colors"
              >
                Apelación
              </a>

              <button
                type="button"
                onClick={() => setShowMoreInfo((prev) => !prev)}
                className="mt-4 text-[13px] font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
              >
                Ver más
              </button>

              {showMoreInfo && (
                <div className="mt-4 w-full max-w-[380px] rounded-2xl border border-slate-100 bg-slate-50/70 px-5 py-4 text-left space-y-2">
                  {reasonDef && (
                    <>
                      <p className="text-[13px] font-semibold text-slate-900">
                        {reasonDef.titleEs}
                      </p>
                      <p className="text-[12.5px] text-slate-600 leading-relaxed">
                        {reasonDef.summaryEs}
                      </p>
                    </>
                  )}
                  <p className="text-[12.5px] text-slate-500 leading-relaxed">
                    Para apelar escribe a{' '}
                    <a
                      href={appealHref}
                      className="font-medium text-blue-600 hover:text-blue-700"
                    >
                      {APPEALS_EMAIL}
                    </a>
                    . El tiempo de respuesta es indefinido según la complejidad del caso.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Subtle sign-out option */}
      <footer className="shrink-0 py-6 px-6 flex items-center justify-center">
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Cerrar sesión</span>
        </button>
      </footer>
    </div>
  );
}
