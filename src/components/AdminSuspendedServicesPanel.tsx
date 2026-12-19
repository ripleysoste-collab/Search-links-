import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  Loader2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { SuspendedServiceEntry } from '../../lib/suspendedServicesShared';
import {
  addPanelSuspendedServiceRequest,
  fetchPanelSuspendedServicesRequest,
  removePanelSuspendedServiceRequest,
} from '../lib/panelGateClient';

interface AdminSuspendedServicesPanelProps {
  gateToken: string;
  vaultToken: string;
  onSessionExpired: (kind: 'gate' | 'vault', error: string) => void;
  onSuspendedServicesChanged?: (items: SuspendedServiceEntry[]) => void;
  onBack?: () => void;
}

export function AdminSuspendedServicesPanel({
  gateToken,
  vaultToken,
  onSessionExpired,
  onSuspendedServicesChanged,
  onBack,
}: AdminSuspendedServicesPanelProps) {
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tableReady, setTableReady] = useState(true);
  const [items, setItems] = useState<SuspendedServiceEntry[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [inputOpen, setInputOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [removingKey, setRemovingKey] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;
  const onSuspendedChangedRef = useRef(onSuspendedServicesChanged);
  onSuspendedChangedRef.current = onSuspendedServicesChanged;
  const requestIdRef = useRef(0);

  const loadList = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setLoadError(null);

    const res = await fetchPanelSuspendedServicesRequest({
      gateToken,
      vaultToken,
    });

    if (reqId !== requestIdRef.current) return;

    setLoading(false);
    setHasLoadedOnce(true);

    if (!res.ok) {
      if (res.code === 'GATE_EXPIRED') {
        onSessionExpiredRef.current('gate', res.error);
        return;
      }
      if (res.code === 'VAULT_EXPIRED') {
        onSessionExpiredRef.current('vault', res.error);
        return;
      }
      setLoadError(res.error);
      return;
    }

    setTableReady(res.tableReady);
    setItems(res.items);
    onSuspendedChangedRef.current?.(res.items);
  }, [gateToken, vaultToken]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (inputOpen) {
      inputRef.current?.focus();
    }
  }, [inputOpen]);

  const handleOpenInput = () => {
    setSubmitError(null);
    setInputOpen((prev) => !prev);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setSubmitError('Ingresa la URL o ruta que deseas suspender.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const res = await addPanelSuspendedServiceRequest({
      gateToken,
      vaultToken,
      url: trimmed,
    });

    setSubmitting(false);

    if (!res.ok) {
      if (res.code === 'GATE_EXPIRED') {
        onSessionExpiredRef.current('gate', res.error);
        return;
      }
      if (res.code === 'VAULT_EXPIRED') {
        onSessionExpiredRef.current('vault', res.error);
        return;
      }
      if (res.code === 'TABLE_MISSING') {
        setTableReady(false);
      }
      setSubmitError(res.error);
      return;
    }

    setTableReady(true);
    setItems(res.items);
    onSuspendedChangedRef.current?.(res.items);
    setUrlInput('');
    setInputOpen(false);
  };

  const handleRemove = async (targetKey: string) => {
    if (removingKey) return;
    setRemovingKey(targetKey);
    setLoadError(null);

    const res = await removePanelSuspendedServiceRequest({
      gateToken,
      vaultToken,
      targetKey,
    });

    setRemovingKey(null);

    if (!res.ok) {
      if (res.code === 'GATE_EXPIRED') {
        onSessionExpiredRef.current('gate', res.error);
        return;
      }
      if (res.code === 'VAULT_EXPIRED') {
        onSessionExpiredRef.current('vault', res.error);
        return;
      }
      setLoadError(res.error);
      return;
    }

    setItems(res.items);
    onSuspendedChangedRef.current?.(res.items);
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
            Servicios suspendidos
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadList()}
          disabled={loading || submitting}
          aria-label="Actualizar servicios suspendidos"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white p-4 sm:p-6 flex flex-col gap-4">
        {!tableReady && (
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5 text-[12.5px] text-amber-800 leading-snug">
            Falta crear la tabla <span className="font-semibold">public.suspended_services</span> en Supabase.
          </div>
        )}

        {/* Top blue button */}
        <div className="flex flex-col items-start gap-2.5">
          <button
            type="button"
            onClick={handleOpenInput}
            aria-expanded={inputOpen}
            className="inline-flex items-center justify-center h-8 px-4 rounded-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Suspender
          </button>

          {/* Compact input box + small loading spinner beside it */}
          {inputOpen && (
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="w-full max-w-[380px] flex flex-col gap-1.5"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  disabled={submitting}
                  aria-label="URL del servicio a suspender"
                  spellCheck={false}
                  autoComplete="off"
                  className="h-9 flex-1 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-950 focus:outline-none focus:border-blue-600 disabled:bg-slate-50 disabled:text-slate-400"
                />

                {submitting ? (
                  <span
                    aria-label="Guardando"
                    className="inline-flex h-8 w-8 items-center justify-center shrink-0"
                  >
                    <Loader2
                      className="w-4 h-4 animate-spin text-blue-600"
                      aria-hidden="true"
                    />
                  </span>
                ) : (
                  <button
                    type="submit"
                    aria-label="Confirmar suspensión"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-blue-600 hover:text-blue-600 transition-colors cursor-pointer shrink-0"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="text-[12px] font-medium text-rose-600 leading-snug"
                >
                  {submitError}
                </p>
              )}
            </form>
          )}
        </div>

        {loadError && (
          <p role="alert" className="text-[12.5px] font-medium text-rose-600">
            {loadError}
          </p>
        )}

        {/* List of suspended URLs */}
        {loading && !hasLoadedOnce ? (
          <div className="flex items-center justify-center py-12 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-[13px] text-slate-400 pt-2">
            No hay URLs suspendidas en este momento.
          </p>
        ) : (
          <ul className="flex flex-col gap-2 max-w-[460px]">
            {items.map((item) => {
              const isBusy = removingKey === item.targetKey;
              return (
                <li
                  key={item.targetKey}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-slate-900 truncate font-mono">
                      {item.targetType === 'platform'
                        ? '/ (Toda la plataforma)'
                        : item.displayPath}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRemove(item.targetKey)}
                    disabled={Boolean(removingKey)}
                    aria-label={`Reactivar ${item.displayPath}`}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[12px] font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>Reactivar</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
