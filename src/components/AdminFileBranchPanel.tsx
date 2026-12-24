import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Download,
  FileArchive,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  downloadPanelFileBranchRequest,
  fetchPanelFileBranchRequest,
  type PanelFileBranchItem,
} from '../lib/panelGateClient';
import { SearchLinkLogo } from './SearchLinkLogo';

interface AdminFileBranchPanelProps {
  gateToken: string;
  vaultToken: string;
  onSessionExpired: (kind: 'gate' | 'vault', error: string) => void;
  onBack?: () => void;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminFileBranchPanel({
  gateToken,
  vaultToken,
  onSessionExpired,
  onBack,
}: AdminFileBranchPanelProps) {
  const [files, setFiles] = useState<PanelFileBranchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  const loadFiles = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setLoadError(null);

    const res = await fetchPanelFileBranchRequest({ gateToken, vaultToken });
    if (reqId !== requestIdRef.current) return;
    setLoading(false);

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

    setFiles(res.files);
  }, [gateToken, vaultToken]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const handleDownload = async (item: PanelFileBranchItem) => {
    if (downloadingId) return;
    setDownloadingId(item.id);
    setDownloadError(null);

    const res = await downloadPanelFileBranchRequest({
      gateToken,
      vaultToken,
      fileId: item.id,
      fallbackFilename: item.filename,
    });
    setDownloadingId(null);

    if (!res.ok) {
      if (res.code === 'GATE_EXPIRED') {
        onSessionExpiredRef.current('gate', res.error);
        return;
      }
      if (res.code === 'VAULT_EXPIRED') {
        onSessionExpiredRef.current('vault', res.error);
        return;
      }
      setDownloadError(res.error);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white">
      {/* Subheader with logo + title */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 h-14 border-b border-slate-100 bg-white">
        <div className="flex items-center gap-2.5 min-w-0">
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
          <SearchLinkLogo showWordmark={false} size="sm" />
          <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-slate-950 truncate">
            Rama de archivos
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadFiles()}
          disabled={loading || Boolean(downloadingId)}
          aria-label="Actualizar rama de archivos"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Read-only download list */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white p-4 sm:p-6 flex flex-col gap-3">
        {loadError && (
          <p role="alert" className="text-[12.5px] font-medium text-rose-600">
            {loadError}
          </p>
        )}

        {downloadError && (
          <p role="alert" className="text-[12.5px] font-medium text-rose-600">
            {downloadError}
          </p>
        )}

        {loading && files.length === 0 ? (
          <div className="flex items-center py-6 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          </div>
        ) : files.length === 0 && !loadError ? (
          <p className="text-[13px] text-slate-500 py-4">
            No hay archivos disponibles para descargar.
          </p>
        ) : (
          <ul className="flex flex-col gap-2.5 max-w-[460px]">
            {files.map((item) => {
              const isBusy = downloadingId === item.id;
              return (
                <li
                  key={item.id}
                  className="rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 shrink-0 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-700">
                      <FileArchive className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-slate-950 truncate">
                        {item.filename}
                      </p>
                      <p className="text-[11.5px] text-slate-500 truncate">
                        {formatBytes(item.sizeBytes)}
                        {item.description ? ` · ${item.description}` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDownload(item)}
                    disabled={Boolean(downloadingId)}
                    aria-label={`Descargar ${item.filename}`}
                    title={`Descargar ${item.filename}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 hover:text-slate-950 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {isBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="w-4 h-4" aria-hidden="true" />
                    )}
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
