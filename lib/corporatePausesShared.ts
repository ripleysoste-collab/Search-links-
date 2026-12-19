export interface CorporatePausesState {
  pauseStorage: boolean;
  pauseUrl: boolean;
  storageResumeAt: string | null;
  urlResumeAt: string | null;
  updatedAt: string | null;
}

export const DEFAULT_CORPORATE_PAUSES: CorporatePausesState = {
  pauseStorage: false,
  pauseUrl: false,
  storageResumeAt: null,
  urlResumeAt: null,
  updatedAt: null,
};

export function resolveEffectiveCorporatePauses(
  input: Partial<CorporatePausesState> | null | undefined,
  nowMs: number = Date.now(),
): CorporatePausesState & { expiredStorage: boolean; expiredUrl: boolean } {
  if (!input) {
    return {
      ...DEFAULT_CORPORATE_PAUSES,
      expiredStorage: false,
      expiredUrl: false,
    };
  }

  let pauseStorage = input.pauseStorage === true;
  let storageResumeAt =
    typeof input.storageResumeAt === 'string' && input.storageResumeAt.trim()
      ? input.storageResumeAt.trim()
      : null;
  let expiredStorage = false;

  if (pauseStorage && storageResumeAt) {
    const resumeMs = Date.parse(storageResumeAt);
    if (!Number.isFinite(resumeMs) || resumeMs <= nowMs) {
      pauseStorage = false;
      storageResumeAt = null;
      expiredStorage = true;
    }
  } else if (!pauseStorage) {
    storageResumeAt = null;
  }

  let pauseUrl = input.pauseUrl === true;
  let urlResumeAt =
    typeof input.urlResumeAt === 'string' && input.urlResumeAt.trim()
      ? input.urlResumeAt.trim()
      : null;
  let expiredUrl = false;

  if (pauseUrl && urlResumeAt) {
    const resumeMs = Date.parse(urlResumeAt);
    if (!Number.isFinite(resumeMs) || resumeMs <= nowMs) {
      pauseUrl = false;
      urlResumeAt = null;
      expiredUrl = true;
    }
  } else if (!pauseUrl) {
    urlResumeAt = null;
  }

  return {
    pauseStorage,
    pauseUrl,
    storageResumeAt,
    urlResumeAt,
    updatedAt:
      typeof input.updatedAt === 'string' && input.updatedAt.trim()
        ? input.updatedAt.trim()
        : null,
    expiredStorage,
    expiredUrl,
  };
}

export function buildCorporatePauseNotice(
  pauses: Pick<CorporatePausesState, 'pauseStorage' | 'pauseUrl'>,
): string | null {
  if (pauses.pauseStorage && pauses.pauseUrl) {
    return 'Por ahora está suspendido extraer imágenes por URL y subir desde el almacenamiento.';
  }
  if (pauses.pauseStorage) {
    return 'Por ahora está suspendido subir imágenes desde el almacenamiento.';
  }
  if (pauses.pauseUrl) {
    return 'Por ahora está suspendido extraer imágenes por URL.';
  }
  return null;
}

export function buildSinglePauseError(kind: 'storage' | 'url'): string {
  return kind === 'storage'
    ? 'Por ahora está suspendido subir imágenes desde el almacenamiento.'
    : 'Por ahora está suspendido extraer imágenes por URL.';
}
