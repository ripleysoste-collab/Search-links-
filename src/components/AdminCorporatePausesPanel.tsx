import { useState } from 'react';
import { ChevronDown, ChevronLeft, HardDrive, Link2 } from 'lucide-react';

interface AdminCorporatePausesPanelProps {
  onBack?: () => void;
}

export function AdminCorporatePausesPanel({
  onBack,
}: AdminCorporatePausesPanelProps) {
  // Visual preview state only — does NOT affect real users or server endpoints yet.
  const [automationOpen, setAutomationOpen] = useState(true);
  const [pauseStorage, setPauseStorage] = useState(false);
  const [pauseUrl, setPauseUrl] = useState(false);

  const previewMessage =
    pauseStorage && pauseUrl
      ? 'Por ahora está suspendido extraer imágenes por URL y subir desde el almacenamiento.'
      : pauseStorage
        ? 'Por ahora está suspendido subir imágenes desde el almacenamiento.'
        : pauseUrl
          ? 'Por ahora está suspendido extraer imágenes por URL.'
          : null;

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

        <span className="text-[11.5px] font-medium text-slate-400 shrink-0">
          Vista previa
        </span>
      </div>

      {/* Pauses list */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        <ul className="divide-y divide-slate-100">
          <li className="bg-white">
            <button
              type="button"
              onClick={() => setAutomationOpen((prev) => !prev)}
              aria-expanded={automationOpen}
              className="w-full flex items-center justify-between gap-4 px-4 sm:px-6 py-4 text-left hover:bg-slate-50/60 transition-colors cursor-pointer"
            >
              <span className="text-[14px] font-semibold text-slate-950 tracking-[-0.01em]">
                Pausas de automatización
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform ${
                  automationOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {automationOpen && (
              <div className="px-4 sm:px-6 pb-5 pt-1 flex flex-col gap-3 bg-white">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPauseStorage((prev) => !prev)}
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
                    onClick={() => setPauseUrl((prev) => !prev)}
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

                {/* Live visual preview of the notice shown under the public URL input */}
                {previewMessage && (
                  <div className="mt-2 pt-3 border-t border-slate-100">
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
              </div>
            )}
          </li>
        </ul>
      </div>
    </div>
  );
}
