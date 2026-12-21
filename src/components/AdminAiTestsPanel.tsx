import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  Check,
  ChevronLeft,
  Copy,
  ImagePlus,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  fetchPanelAiModelsRequest,
  runPanelAiVisionTestRequest,
  type PanelAiTestModelItem,
  type PanelAiTestOutput,
  type PanelVisionAgentId,
} from '../lib/panelGateClient';

interface AdminAiTestsPanelProps {
  gateToken: string;
  vaultToken: string;
  onSessionExpired: (kind: 'gate' | 'vault', error: string) => void;
  onBack?: () => void;
}

function readFileAsBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const value = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = value.indexOf(',');
      if (!value || commaIdx === -1) {
        reject(new Error('No se pudo leer la imagen.'));
        return;
      }
      const header = value.slice(5, commaIdx);
      const detectedMime = header.split(';')[0]?.trim().toLowerCase() || '';
      const mimeType =
        (file.type && file.type.startsWith('image/')
          ? file.type.toLowerCase()
          : detectedMime) || 'image/jpeg';
      resolve({
        base64: value.slice(commaIdx + 1),
        mimeType,
      });
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

function formatJsonOutput(output: PanelAiTestOutput): string {
  if (output.rawJson !== undefined) {
    try {
      return JSON.stringify(output.rawJson, null, 2);
    } catch {
      return String(output.rawJson);
    }
  }
  return output.rawText || '';
}

function formatCostUsd(value: number | undefined): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  if (value < 0.0001) return `$${value.toFixed(6)}`;
  if (value < 0.01) return `$${value.toFixed(5)}`;
  return `$${value.toFixed(4)}`;
}

export function AdminAiTestsPanel({
  gateToken,
  vaultToken,
  onSessionExpired,
  onBack,
}: AdminAiTestsPanelProps) {
  const [models, setModels] = useState<PanelAiTestModelItem[]>([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] =
    useState<PanelVisionAgentId>('openrouter_1');

  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [testOutput, setTestOutput] = useState<PanelAiTestOutput | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const testRunIdRef = useRef(0);
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  const revokePreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokePreview();
    };
  }, [revokePreview]);

  const loadModels = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoadingModels(true);
    setLoadError(null);

    const res = await fetchPanelAiModelsRequest({ gateToken, vaultToken });
    if (reqId !== requestIdRef.current) return;
    setLoadingModels(false);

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

    setModels(res.models);
    setSelectedAgentId((prev) =>
      res.models.some((m) => m.id === prev)
        ? prev
        : (res.models[0]?.id ?? 'openrouter_1'),
    );
  }, [gateToken, vaultToken]);

  useEffect(() => {
    void loadModels();
  }, [loadModels]);

  const primaryModels = useMemo(
    () => models.filter((m) => m.role === 'primary'),
    [models],
  );
  const standbyModels = useMemo(
    () => models.filter((m) => m.role === 'standby'),
    [models],
  );

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedAgentId) ?? null,
    [models, selectedAgentId],
  );

  const handleSelectModel = (id: PanelVisionAgentId) => {
    setSelectedAgentId(id);
    setTestError(null);
    setCopied(false);
  };

  const handlePickImage = () => {
    if (testing) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const runId = ++testRunIdRef.current;
    revokePreview();
    const nextPreview = URL.createObjectURL(file);
    previewUrlRef.current = nextPreview;
    setPreviewUrl(nextPreview);

    setTesting(true);
    setTestError(null);
    setTestOutput(null);
    setCopied(false);

    let encoded: { base64: string; mimeType: string };
    try {
      encoded = await readFileAsBase64(file);
    } catch (err) {
      if (runId !== testRunIdRef.current) return;
      setTesting(false);
      setTestError(
        err instanceof Error ? err.message : 'No se pudo leer la imagen.',
      );
      return;
    }

    const res = await runPanelAiVisionTestRequest({
      gateToken,
      vaultToken,
      agentId: selectedAgentId,
      dataBase64: encoded.base64,
      mimeType: encoded.mimeType,
    });

    if (runId !== testRunIdRef.current) return;
    setTesting(false);

    if (!res.ok) {
      if (res.code === 'GATE_EXPIRED') {
        onSessionExpiredRef.current('gate', res.error);
        return;
      }
      if (res.code === 'VAULT_EXPIRED') {
        onSessionExpiredRef.current('vault', res.error);
        return;
      }
      setTestError(res.error);
      return;
    }

    setTestOutput(res.result);
    if (!res.result.ok && res.result.error) {
      setTestError(res.result.error);
    }
  };

  const formattedJson = useMemo(
    () => (testOutput ? formatJsonOutput(testOutput) : ''),
    [testOutput],
  );

  const handleCopyJson = async () => {
    if (!formattedJson) return;
    try {
      await navigator.clipboard.writeText(formattedJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context
    }
  };

  const costText = testOutput?.usage ? formatCostUsd(testOutput.usage.costUsd) : null;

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
            Pruebas IA
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadModels()}
          disabled={loadingModels || testing}
          aria-label="Actualizar modelos de IA"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors disabled:opacity-40 cursor-pointer shrink-0"
        >
          <RefreshCw
            className={`w-4 h-4 ${loadingModels ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Main white canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white p-4 sm:p-6 flex flex-col gap-5">
        {loadError && (
          <p role="alert" className="text-[12.5px] font-medium text-rose-600">
            {loadError}
          </p>
        )}

        {/* Vertical stack selector: 3 primary OpenRouter + 2 standby insurgents */}
        {loadingModels && models.length === 0 ? (
          <div className="flex items-center py-6 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Seleccionar modelo de IA"
            className="flex flex-col gap-2 max-w-[440px]"
          >
            {primaryModels.map((item) => {
              const selected = item.id === selectedAgentId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectModel(item.id)}
                  className={`w-full text-left flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/40 text-slate-950'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-medium leading-tight truncate">
                      {item.label}
                    </div>
                    <div className="text-[11.5px] text-slate-500 font-mono truncate mt-0.5">
                      {item.model}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!item.configured && (
                      <span className="text-[11px] font-medium text-amber-700">
                        Sin clave
                      </span>
                    )}
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-blue-600 bg-blue-600'
                          : 'border-slate-300 bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                </button>
              );
            })}

            {standbyModels.length > 0 && (
              <div className="pt-2 pb-0.5 flex items-center gap-2">
                <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
                <span className="text-[11px] font-medium text-slate-400">
                  Insurgentes (respaldo)
                </span>
                <span className="h-px flex-1 bg-slate-100" aria-hidden="true" />
              </div>
            )}

            {standbyModels.map((item) => {
              const selected = item.id === selectedAgentId;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectModel(item.id)}
                  className={`w-full text-left flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50/40 text-slate-950'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] font-medium leading-tight truncate">
                      {item.label}
                    </div>
                    <div className="text-[11.5px] text-slate-500 font-mono truncate mt-0.5">
                      {item.model}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!item.configured && (
                      <span className="text-[11px] font-medium text-amber-700">
                        Sin clave
                      </span>
                    )}
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-blue-600 bg-blue-600'
                          : 'border-slate-300 bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Small clean rounded tappable upload box */}
        <div className="flex items-center gap-3 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
            data-testid="ai-test-file-input"
          />
          <button
            type="button"
            onClick={handlePickImage}
            disabled={testing || !selectedModel}
            className="inline-flex flex-col items-center justify-center gap-1.5 w-28 h-28 rounded-2xl border border-dashed border-slate-300 bg-white hover:border-blue-500 hover:bg-blue-50/20 transition-colors disabled:opacity-50 cursor-pointer shrink-0 overflow-hidden"
          >
            {testing ? (
              <Loader2
                className="w-5 h-5 animate-spin text-blue-600"
                aria-hidden="true"
              />
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt="Vista previa"
                className="w-full h-full object-cover"
              />
            ) : (
              <>
                <ImagePlus className="w-5 h-5 text-slate-400" aria-hidden="true" />
                <span className="text-[11.5px] font-medium text-slate-500">
                  Subir imagen
                </span>
              </>
            )}
          </button>

          {selectedModel && !testing && (
            <div className="text-[12px] text-slate-500 min-w-0">
              <div className="font-medium text-slate-800 truncate">
                {selectedModel.label}
              </div>
              <button
                type="button"
                onClick={handlePickImage}
                className="mt-1 text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
              >
                {previewUrl ? 'Probar otra imagen' : 'Elegir archivo'}
              </button>
            </div>
          )}

          {testing && (
            <span className="text-[12.5px] text-slate-500">
              Probando {selectedModel?.label || selectedAgentId}…
            </span>
          )}
        </div>

        {/* Error feedback (directly on white canvas) */}
        {testError && (
          <p role="alert" className="text-[12.5px] font-medium text-rose-600 leading-snug max-w-[680px]">
            {testError}
          </p>
        )}

        {/* Raw JSON output rendered directly on the white interface */}
        {testOutput && (
          <div className="flex flex-col gap-2 max-w-[760px] pt-1">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="text-[12px] text-slate-500 font-mono break-words leading-snug min-w-0">
                {testOutput.model}
                {testOutput.provider ? ` · ${testOutput.provider}` : ''}
                {` · ${testOutput.durationMs} ms`}
                {testOutput.usage?.promptTokens !== undefined &&
                testOutput.usage?.completionTokens !== undefined
                  ? ` · ${testOutput.usage.promptTokens}/${testOutput.usage.completionTokens} tok`
                  : ''}
                {costText ? ` · ${costText}` : ''}
              </div>

              {formattedJson && (
                <button
                  type="button"
                  onClick={() => void handleCopyJson()}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[12px] font-medium text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copiar JSON</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {formattedJson && (
              <pre
                data-testid="ai-test-json-output"
                className="w-full overflow-x-auto bg-white text-[12px] leading-relaxed font-mono text-slate-900 whitespace-pre-wrap break-words py-2 border-t border-slate-100"
              >
                {formattedJson}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
