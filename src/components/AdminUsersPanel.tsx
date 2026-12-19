import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  PanelUserDetail,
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
  selectedDetail: PanelUserDetail | null;
  detailLoading: boolean;
  detailError: string | null;
  onSelectUser: (user: PanelUserSummaryItem) => void;
  onCloseDetail: () => void;
  onRetryDetail: (user: PanelUserSummaryItem) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onRetry: () => void;
  onRefresh: () => void;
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

function formatCreatedDate(iso: string | null): string {
  if (!iso) return 'Fecha no disponible';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Fecha no disponible';
  try {
    return new Intl.DateTimeFormat('es', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsed);
  } catch {
    return parsed.toLocaleDateString();
  }
}

export function AdminUsersPanel({
  users,
  page,
  perPage,
  total,
  hasMore,
  loading,
  error,
  selectedDetail,
  detailLoading,
  detailError,
  onSelectUser,
  onCloseDetail,
  onRetryDetail,
  onPrevPage,
  onNextPage,
  onRetry,
  onRefresh,
  onBack,
}: AdminUsersPanelProps) {
  const [selectedUser, setSelectedUser] = useState<PanelUserSummaryItem | null>(
    null,
  );
  const [logoFailed, setLogoFailed] = useState(false);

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

  const handleOpenUser = (user: PanelUserSummaryItem) => {
    setLogoFailed(false);
    setSelectedUser(user);
    onSelectUser(user);
  };

  const handleCloseSheet = () => {
    setSelectedUser(null);
    setLogoFailed(false);
    onCloseDetail();
  };

  const activeDetail =
    selectedUser && selectedDetail && selectedDetail.id === selectedUser.id
      ? selectedDetail
      : null;

  return (
    <div className="relative flex flex-col h-full min-h-0 bg-white">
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
              <li key={user.id || user.email} className="bg-white">
                <button
                  type="button"
                  onClick={() => handleOpenUser(user)}
                  className="w-full flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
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
                </button>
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
            className="inline-flex items-center gap-1 h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Ver más</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Lazy-loaded half-sheet user detail */}
      {selectedUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detalle de usuario"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseSheet();
          }}
          className="fixed inset-0 z-[140] flex items-end sm:items-center justify-center bg-slate-950/35 backdrop-blur-sm sm:p-6"
        >
          <div className="flex flex-col w-full sm:max-w-[420px] max-h-[82dvh] bg-white rounded-t-[28px] sm:rounded-[28px] border border-slate-200/80 shadow-xl shadow-slate-950/10 overflow-hidden">
            {/* Sheet header */}
            <div className="shrink-0 flex items-center justify-between gap-3 px-5 sm:px-6 h-14 border-b border-slate-100 bg-white">
              <p className="text-[13.5px] font-medium text-slate-700 truncate min-w-0">
                {selectedUser.email || 'Sin correo'}
              </p>

              <button
                type="button"
                onClick={handleCloseSheet}
                aria-label="Cerrar"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5 bg-white">
              {detailLoading ? (
                <div className="py-12 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                </div>
              ) : detailError ? (
                <div className="py-10 flex flex-col items-center justify-center text-center gap-3">
                  <p className="text-[13px] text-rose-600 font-medium">
                    {detailError}
                  </p>
                  <button
                    type="button"
                    onClick={() => onRetryDetail(selectedUser)}
                    className="h-9 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    Reintentar
                  </button>
                </div>
              ) : activeDetail ? (
                <div className="flex flex-col gap-5">
                  {/* 4 compact metric tiles + borderless org logo */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-slate-50/80 px-4 py-3.5 flex flex-col justify-between min-h-[82px]">
                      <span className="text-[11.5px] font-medium text-slate-500">
                        Servicios activos
                      </span>
                      <span className="text-[22px] font-semibold tracking-[-0.025em] text-slate-950 tabular-nums leading-none mt-2">
                        {activeDetail.activeServicesCount}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-slate-50/80 px-4 py-3.5 flex flex-col justify-between min-h-[82px]">
                      <span className="text-[11.5px] font-medium text-slate-500">
                        Peticiones restantes
                      </span>
                      <span className="text-[22px] font-semibold tracking-[-0.025em] text-slate-950 tabular-nums leading-none mt-2">
                        {activeDetail.apiRequestsRemaining.toLocaleString('es')}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-slate-50/80 px-4 py-3.5 flex flex-col justify-between min-h-[82px]">
                      <span className="text-[11.5px] font-medium text-slate-500">
                        Imágenes restantes
                      </span>
                      <span className="text-[22px] font-semibold tracking-[-0.025em] text-slate-950 tabular-nums leading-none mt-2">
                        {activeDetail.imagesRemaining.toLocaleString('es')}
                      </span>
                    </div>

                    <div className="rounded-2xl bg-slate-50/80 flex items-center justify-center overflow-hidden min-h-[82px] p-2">
                      {activeDetail.orgLogoUrl && !logoFailed ? (
                        <img
                          src={activeDetail.orgLogoUrl}
                          alt=""
                          onError={() => setLogoFailed(true)}
                          className="max-h-[64px] max-w-full w-auto h-auto object-contain"
                        />
                      ) : (
                        <span className="text-[11.5px] font-medium text-slate-400">
                          Sin logo
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean text metadata lines below */}
                  <div className="flex flex-col gap-2.5 pt-1 text-[13.5px]">
                    <p className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-slate-900 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{formatCreatedDate(activeDetail.createdAt)}</span>
                    </p>

                    <p className="text-slate-950 font-medium leading-snug">
                      {activeDetail.displayName}
                    </p>

                    <p
                      className={`text-[13px] font-semibold ${PLAN_TEXT_CLASS[activeDetail.planTier]}`}
                    >
                      {PLAN_LABELS[activeDetail.planTier]}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
