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

export function buildSinglePauseError(kind: 'storage' | 'url' | 'both'): string {
  if (kind === 'both') {
    return 'Los servicios están suspendidos temporalmente. Inténtalo de nuevo más tarde.';
  }
  return kind === 'storage'
    ? 'La carga de imágenes desde el almacenamiento está suspendida temporalmente.'
    : 'La extracción de imágenes por URL está suspendida temporalmente.';
}
