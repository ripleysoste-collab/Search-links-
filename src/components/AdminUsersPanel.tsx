import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  PanelUserPlanTier,
  PanelUserSummaryItem,
} from '../lib/panelGateClient';

interface AdminUsersPanelProps {
  users: PanelUserSummaryItem[];
  page: number;
  perPage: number;
  total: number | null;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  onPrevPage: () => void;
  onNextPage: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  /** Optional mobile back button handler; omitted on desktop split pane. */
  onBack?: () => void;
}

const PLAN_LABELS: Record<PanelUserPlanTier, string> = {
  free: 'Free',
  plus: 'Plus',
  plus_max: 'Plus+',
  pro: 'Pro',
  pro_max: 'Pro+',
};

const PLAN_TEXT_CLASS: Record<PanelUserPlanTier, string> = {
  free: 'text-slate-500',
  plus: 'text-blue-600',
  plus_max: 'text-blue-700',
  pro: 'text-slate-900',
  pro_max: 'text-blue-700',
};

export function AdminUsersPanel({
  users,
  page,
  perPage,
  total,
  hasMore,
  loading,
  error,
  onPrevPage,
  onNextPage,
  onRetry,
  onRefresh,
  onBack,
}: AdminUsersPanelProps) {
  const startIndex = users.length > 0 ? (page - 1) * perPage + 1 : 0;
  const endIndex = users.length > 0 ? (page - 1) * perPage + users.length : 0;
  const rangeLabel =
    users.length > 0
      ? total !== null
        ? `${startIndex}–${endIndex} de ${total}`
        : `${startIndex}–${endIndex}`
      : total !== null
        ? `0 de ${total}`
        : '';

  return (
    <div className="flex flex-col h-full min-h-0 bg-white">
      {/* Subheader bar */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 h-13 border-b border-slate-100 bg-white">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden inline-flex items-center gap-1 h-8 pl-1.5 pr-2.5 -ml-1.5 rounded-full text-[13px] font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span>Regresar</span>
            </button>
          )}
          <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-slate-950 truncate">
            Usuarios
          </h2>
          {!loading && rangeLabel && (
            <span className="text-[12px] font-medium text-slate-400 tabular-nums shrink-0">
              {rangeLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Scrollable user list */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
          </div>
        ) : error ? (
          <div className="px-6 py-16 flex flex-col items-center justify-center text-center gap-3">
            <p className="text-[13px] text-rose-600 font-medium">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="h-9 px-5 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-[13.5px] text-slate-500">
              No hay usuarios registrados en esta página.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {users.map((user) => (
              <li
                key={user.id || user.email}
                className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-white"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-slate-950 truncate leading-snug">
                    {user.displayName}
                  </p>
                  <p className="text-[12.5px] text-slate-500 truncate leading-snug mt-0.5">
                    {user.email || 'Sin correo'}
                  </p>
                </div>

                <span
                  className={`shrink-0 text-[12px] font-semibold tracking-[-0.01em] ${PLAN_TEXT_CLASS[user.planTier]}`}
                >
                  {PLAN_LABELS[user.planTier]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Pagination footer */}
      {!error && (users.length > 0 || page > 1) && (
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-slate-100 bg-white">
          <button
            type="button"
            onClick={onPrevPage}
            disabled={loading || page <= 1}
            className="inline-flex items-center gap-1 h-9 px-4 rounded-full border border-slate-200 bg-white text-[13px] font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Regresar</span>
          </button>

          <span className="text-[12px] font-medium text-slate-400 tabular-nums">
            Página {page}
          </span>

          <button
            type="button"
            onClick={onNextPage}
            disabled={loading || !hasMore}
            className="inline-flex items-center gap-1 h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-[13px] font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Ver más</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
