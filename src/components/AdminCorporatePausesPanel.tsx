import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  Clock,
  HardDrive,
  Link2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  buildCorporatePauseNotice,
  type CorporatePausesState,
} from '../../lib/corporatePausesShared';
import {
  fetchPanelCorporatePausesRequest,
  savePanelCorporatePausesRequest,
} from '../lib/panelGateClient';

interface AdminCorporatePausesPanelProps {
  gateToken: string;
  vaultToken: string;
  onSessionExpired: (kind: 'gate' | 'vault', error: string) => void;
  onPausesChanged?: (pauses: CorporatePausesState) => void;
  onBack?: () => void;
}

function isoToLocalDatetimeInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localDatetimeInputToIso(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  if (!Number.isFinite(d.getTime())) return null;
  return d.toISOString();
}

export function AdminCorporatePausesPanel({
  gateToken,
  vaultToken,
  onSessionExpired,
  onPausesChanged,
  onBack,
}: AdminCorporatePausesPanelProps) {
  const [automationOpen, setAutomationOpen] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tableReady, setTableReady] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [savedState, setSavedState] = useState<CorporatePausesState>({
    pauseStorage: false,
    pauseUrl: false,
    storageResumeAt: null,
    urlResumeAt: null,
    updatedAt: null,
  });

  const [pauseStorage, setPauseStorage] = useState(false);
  const [pauseUrl, setPauseUrl] = useState(false);
  const [storageResumeInput, setStorageResumeInput] = useState('');
  const [urlResumeInput, setUrlResumeInput] = useState('');

  // Keep latest parent callbacks in refs so inline parent handlers never re-trigger data fetching.
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;
  const onPausesChangedRef = useRef(onPausesChanged);
  onPausesChangedRef.current = onPausesChanged;
  const requestIdRef = useRef(0);

  const applyServerState = useCallback(
    (next: CorporatePausesState, notifyParent = false) => {
      setSavedState(next);
      setPauseStorage(next.pauseStorage);
      setPauseUrl(next.pauseUrl);
      setStorageResumeInput(isoToLocalDatetimeInput(next.storageResumeAt));
      setUrlResumeInput(isoToLocalDatetimeInput(next.urlResumeAt));
      if (notifyParent) {
        onPausesChangedRef.current?.(next);
      }
    },
    [],
  );

  const loadPauses = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setNotice(null);

    const res = await fetchPanelCorporatePausesRequest({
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
      setError(res.error);
      return;
    }

    setTableReady(res.tableReady);
    applyServerState(res.pauses, true);
  }, [gateToken, vaultToken, applyServerState]);

  useEffect(() => {
    void loadPauses();
  }, [loadPauses]);

  const savedStorageInput = isoToLocalDatetimeInput(savedState.storageResumeAt);
  const savedUrlInput = isoToLocalDatetimeInput(savedState.urlResumeAt);
  const isDirty =
    pauseStorage !== savedState.pauseStorage ||
    pauseUrl !== savedState.pauseUrl ||
    (pauseStorage ? storageResumeInput : '') !==
      (savedState.pauseStorage ? savedStorageInput : '') ||
    (pauseUrl ? urlResumeInput : '') !==
      (savedState.pauseUrl ? savedUrlInput : '');

  const hasAnySavedPause = savedState.pauseStorage || savedState.pauseUrl;
  const previewMessage = buildCorporatePauseNotice({ pauseStorage, pauseUrl });

  const handleSave = async (overrides?: {
    pauseStorage: boolean;
    pauseUrl: boolean;
    storageResumeAt: string | null;
    urlResumeAt: string | null;
  }) => {
    if (saving) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    const nextPauseStorage = overrides ? overrides.pauseStorage : pauseStorage;
    const nextPauseUrl = overrides ? overrides.pauseUrl : pauseUrl;
    const nextStorageResumeAt = overrides
      ? overrides.storageResumeAt
      : nextPauseStorage
        ? localDatetimeInputToIso(storageResumeInput)
        : null;
    const nextUrlResumeAt = overrides
      ? overrides.urlResumeAt
      : nextPauseUrl
        ? localDatetimeInputToIso(urlResumeInput)
        : null;

    const res = await savePanelCorporatePausesRequest({
      gateToken,
      vaultToken,
      pauseStorage: nextPauseStorage,
      pauseUrl: nextPauseUrl,
      storageResumeAt: nextStorageResumeAt,
      urlResumeAt: nextUrlResumeAt,
    });

    setSaving(false);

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
      setError(res.error);
      return;
    }

    setTableReady(true);
    applyServerState(res.pauses, true);
    setNotice(
      res.pauses.pauseStorage || res.pauses.pauseUrl
        ? 'Cambios guardados. La pausa ya está activa.'
        : 'Todo reanudado. Los usuarios pueden usar el servicio normalmente.',
    );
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
            Pausas corporativas
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadPauses()}
          disabled={loading || saving}
          aria-label="Actualizar estado"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        {!tableReady && (
          <div className="px-4 sm:px-6 py-3 bg-amber-50/70 border-b border-amber-200/70 text-[12.5px] text-amber-800 leading-snug">
            Falta crear la tabla <span className="font-semibold">public.corporate_pauses</span> en Supabase para activar el guardado en vivo.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="px-4 sm:px-6 py-3 bg-rose-50/80 border-b border-rose-200/70 text-[12.5px] text-rose-700 leading-snug"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="px-4 sm:px-6 py-3 bg-emerald-50/70 border-b border-emerald-200/70 text-[12.5px] text-emerald-800 leading-snug"
          >
            {notice}
          </div>
        )}

        {loading && !hasLoadedOnce ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            <li className="bg-white">
              <button
                type="button"
                onClick={() => setAutomationOpen((prev) => !prev)}
                aria-expanded={automationOpen}
                className="w-full flex items-center justify-between gap-4 px-4 sm:px-6 py-4 text-left hover:bg-slate-50/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[14px] font-semibold text-slate-950 tracking-[-0.01em] truncate">
                    Pausas de automatización
                  </span>
                  {hasAnySavedPause && (
                    <span className="text-[11.5px] font-semibold text-amber-600 shrink-0">
                      Activa
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
                    automationOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {automationOpen && (
                <div className="px-4 sm:px-6 pb-6 pt-1 flex flex-col gap-4 bg-white">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPauseStorage((prev) => {
                          const next = !prev;
                          if (!next) setStorageResumeInput('');
                          return next;
                        });
                        setNotice(null);
                      }}
                      aria-pressed={pauseStorage}
                      className={`inline-flex items-center gap-2 h-10 px-4 rounded-full border text-[13px] font-medium transition-colors cursor-pointer ${
                        pauseStorage
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <HardDrive className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Pausar por almacenamiento</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPauseUrl((prev) => {
                          const next = !prev;
                          if (!next) setUrlResumeInput('');
                          return next;
                        });
                        setNotice(null);
                      }}
                      aria-pressed={pauseUrl}
                      className={`inline-flex items-center gap-2 h-10 px-4 rounded-full border text-[13px] font-medium transition-colors cursor-pointer ${
                        pauseUrl
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Pausar por URL</span>
                    </button>
                  </div>

                  {/* Optional scheduled auto-resume timestamps */}
                  {(pauseStorage || pauseUrl) && (
                    <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
                      <p className="text-[11.5px] font-medium text-slate-500 inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        <span>Reanudación automática (opcional)</span>
                      </p>

                      {pauseStorage && (
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="pause-storage-resume-at"
                            className="text-[12px] font-medium text-slate-700"
                          >
                            Almacenamiento
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              id="pause-storage-resume-at"
                              type="datetime-local"
                              value={storageResumeInput}
                              onChange={(e) => {
                                setStorageResumeInput(e.target.value);
                                setNotice(null);
                              }}
                              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-900 focus:outline-none focus:border-blue-500 flex-1 min-w-0 max-w-[260px]"
                            />
                            {storageResumeInput && (
                              <button
                                type="button"
                                onClick={() => setStorageResumeInput('')}
                                aria-label="Quitar fecha de almacenamiento"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {pauseUrl && (
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="pause-url-resume-at"
                            className="text-[12px] font-medium text-slate-700"
                          >
                            Extracción por URL
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              id="pause-url-resume-at"
                              type="datetime-local"
                              value={urlResumeInput}
                              onChange={(e) => {
                                setUrlResumeInput(e.target.value);
                                setNotice(null);
                              }}
                              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-900 focus:outline-none focus:border-blue-500 flex-1 min-w-0 max-w-[260px]"
                            />
                            {urlResumeInput && (
                              <button
                                type="button"
                                onClick={() => setUrlResumeInput('')}
                                aria-label="Quitar fecha de URL"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Notice preview shown under the public URL input */}
                  {previewMessage && (
                    <div className="pt-3 border-t border-slate-100">
                      <p className="text-[11.5px] font-medium text-slate-400 mb-2">
                        Así se verá debajo del input de URL:
                      </p>
                      <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-2.5">
                        <p className="text-[12.5px] font-medium text-amber-800 leading-snug">
                          {previewMessage}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleSave()}
                      disabled={!isDirty || saving}
                      className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-slate-950 text-white text-[13px] font-semibold hover:bg-slate-800 transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {saving && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      )}
                      <span>Guardar cambios</span>
                    </button>

                    {hasAnySavedPause && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleSave({
                            pauseStorage: false,
                            pauseUrl: false,
                            storageResumeAt: null,
                            urlResumeAt: null,
                          })
                        }
                        disabled={saving}
                        className="inline-flex items-center justify-center h-10 px-4 rounded-full border border-slate-200 bg-white text-[13px] font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        Despausar todo
                      </button>
                    )}
                  </div>
                </div>
              )}
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
