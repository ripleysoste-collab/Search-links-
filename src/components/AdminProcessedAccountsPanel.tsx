import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import type {
  PanelModerationAction,
  PanelModerationStatus,
  PanelUserSummaryItem,
} from '../lib/panelGateClient';

interface AdminProcessedAccountsPanelProps {
  users: PanelUserSummaryItem[];
  adminEmail: string;
  page: number;
  perPage: number;
  total: number | null;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  busyUserId: string | null;
  actionError: string | null;
  actionNotice: string | null;
  onAction: (user: PanelUserSummaryItem, action: PanelModerationAction) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onRetry: () => void;
  onRefresh: () => void;
  onBack?: () => void;
}

const STATUS_LABEL: Record<PanelModerationStatus, string> = {
  active: '',
  review: 'En revisión',
  blocked: 'Bloqueada',
};

const STATUS_TEXT_CLASS: Record<PanelModerationStatus, string> = {
  active: '',
  review: 'text-amber-700',
  blocked: 'text-rose-600',
};

export function AdminProcessedAccountsPanel({
  users,
  adminEmail,
  page,
  perPage,
  total,
  hasMore,
  loading,
  error,
  busyUserId,
  actionError,
  actionNotice,
  onAction,
  onPrevPage,
  onNextPage,
  onRetry,
  onRefresh,
  onBack,
}: AdminProcessedAccountsPanelProps) {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [confirmBlockUserId, setConfirmBlockUserId] = useState<string | null>(
    null,
  );

  const normalizedAdminEmail = adminEmail.trim().toLowerCase();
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

  const toggleUserRow = (userId: string) => {
    setConfirmBlockUserId(null);
    setSelectedUserId((prev) => (prev === userId ? null : userId));
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white">
      {/* Subheader */}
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
            Cuentas procesadas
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

      {/* Inline feedback banner */}
      {(actionError || actionNotice) && (
        <div
          className={`shrink-0 px-4 sm:px-6 py-2.5 border-b text-[12.5px] font-medium ${
            actionError
              ? 'border-rose-100 bg-rose-50/60 text-rose-700'
              : 'border-slate-100 bg-slate-50/80 text-slate-700'
          }`}
        >
          {actionError || actionNotice}
        </div>
      )}

      {/* Email list with expandable actions */}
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
              No hay cuentas en esta página.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {users.map((user) => {
              const isSelected = selectedUserId === user.id;
              const isBusy = busyUserId === user.id;
              const isConfirmingBlock = confirmBlockUserId === user.id;
              const isAdminRow =
                normalizedAdminEmail &&
                user.email.trim().toLowerCase() === normalizedAdminEmail;
              const status = user.moderationStatus;

              return (
                <li key={user.id || user.email} className="bg-white">
                  <button
                    type="button"
                    onClick={() => toggleUserRow(user.id)}
                    aria-expanded={isSelected}
                    className={`w-full flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-50/70' : 'hover:bg-slate-50/50'
                    }`}
                  >
                    <span className="text-[13.5px] font-medium text-slate-900 truncate min-w-0 flex-1">
                      {user.email || 'Sin correo'}
                    </span>

                    {status !== 'active' && (
                      <span
                        className={`shrink-0 text-[12px] font-semibold ${STATUS_TEXT_CLASS[status]}`}
                      >
                        {STATUS_LABEL[status]}
                      </span>
                    )}
                  </button>

                  {isSelected && (
                    <div className="px-4 sm:px-6 pb-4 pt-1 bg-slate-50/70 flex flex-col gap-2.5">
                      {isAdminRow ? (
                        <p className="text-[12.5px] text-slate-500">
                          Cuenta administrativa principal.
                        </p>
                      ) : status === 'blocked' ? (
                        <p className="text-[12.5px] text-rose-600 font-medium">
                          Bloqueada definitivamente. No admite cambios ni apelaciones.
                        </p>
                      ) : isConfirmingBlock ? (
                        <div className="flex flex-col gap-2.5">
                          <p className="text-[12.5px] text-slate-700 leading-relaxed">
                            Esto bloquea el correo definitivamente y elimina todos sus servicios y archivos de R2. ¿Confirmar?
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setConfirmBlockUserId(null);
                                onAction(user, 'block');
                              }}
                              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {isBusy && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Confirmar bloqueo</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmBlockUserId(null)}
                              className="inline-flex items-center justify-center h-9 px-4 rounded-full border border-slate-200 bg-white text-[13px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          {status === 'review' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onAction(user, 'restore')}
                              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full border border-blue-200 bg-white text-[13px] font-medium text-blue-700 hover:bg-blue-50/70 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {isBusy && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Quitar revisión</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => onAction(user, 'review')}
                              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full border border-blue-200 bg-white text-[13px] font-medium text-blue-700 hover:bg-blue-50/70 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              {isBusy && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              )}
                              <span>Revisión</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmBlockUserId(user.id)}
                            className="inline-flex items-center justify-center h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-semibold disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            Bloquear
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pagination footer */}
      {!error && (users.length > 0 || page > 1) && (
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-slate-100 bg-white">
          <button
            type="button"
            onClick={() => {
              setSelectedUserId(null);
              setConfirmBlockUserId(null);
              onPrevPage();
            }}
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
            onClick={() => {
              setSelectedUserId(null);
              setConfirmBlockUserId(null);
              onNextPage();
            }}
            disabled={loading || !hasMore}
            className="inline-flex items-center gap-1 h-9 px-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[13px] font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Ver más</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
