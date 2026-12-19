import {
  DEFAULT_CORPORATE_PAUSES,
  resolveEffectiveCorporatePauses,
  type CorporatePausesState,
} from './corporatePausesShared.ts';
import { getSupabaseAdminClient } from './supabaseServer.ts';

export type { CorporatePausesState } from './corporatePausesShared.ts';
export {
  buildCorporatePauseNotice,
  buildSinglePauseError,
  DEFAULT_CORPORATE_PAUSES,
  resolveEffectiveCorporatePauses,
} from './corporatePausesShared.ts';

const PAUSES_ROW_ID = 'automation';
const PAUSES_CACHE_TTL_MS = 5000;

let cachedEntry: { expiresAt: number; state: CorporatePausesState } | null = null;
let tableMissingUntilMs = 0;

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: unknown; message?: unknown; details?: unknown };
  const code = typeof err.code === 'string' ? err.code : '';
  const msg = `${typeof err.message === 'string' ? err.message : ''} ${typeof err.details === 'string' ? err.details : ''}`.toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('corporate_pauses') &&
      (msg.includes('does not exist') ||
        msg.includes('schema cache') ||
        msg.includes('not find')))
  );
}

function normalizeEmail(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase();
}

function mapRowToState(row: Record<string, unknown>): CorporatePausesState {
  const effective = resolveEffectiveCorporatePauses(
    {
      pauseStorage: row.pause_storage === true,
      pauseUrl: row.pause_url === true,
      storageResumeAt:
        typeof row.storage_resume_at === 'string' ? row.storage_resume_at : null,
      urlResumeAt:
        typeof row.url_resume_at === 'string' ? row.url_resume_at : null,
      updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
    },
    Date.now(),
  );

  return {
    pauseStorage: effective.pauseStorage,
    pauseUrl: effective.pauseUrl,
    storageResumeAt: effective.storageResumeAt,
    urlResumeAt: effective.urlResumeAt,
    updatedAt: effective.updatedAt,
  };
}

export function invalidateCorporatePausesCache(): void {
  cachedEntry = null;
  tableMissingUntilMs = 0;
}

export async function getCorporatePauses(options?: {
  skipCache?: boolean;
}): Promise<CorporatePausesState> {
  const now = Date.now();

  if (!options?.skipCache && cachedEntry && cachedEntry.expiresAt > now) {
    // Re-evaluate expiration against current time even on cache hit.
    const effective = resolveEffectiveCorporatePauses(cachedEntry.state, now);
    if (effective.expiredStorage || effective.expiredUrl) {
      cachedEntry = null;
    } else {
      return {
        pauseStorage: effective.pauseStorage,
        pauseUrl: effective.pauseUrl,
        storageResumeAt: effective.storageResumeAt,
        urlResumeAt: effective.urlResumeAt,
        updatedAt: effective.updatedAt,
      };
    }
  }

  if (!options?.skipCache && tableMissingUntilMs > now) {
    return DEFAULT_CORPORATE_PAUSES;
  }

  const admin = getSupabaseAdminClient();
  if (!admin) return DEFAULT_CORPORATE_PAUSES;

  try {
    const { data, error } = await admin
      .from('corporate_pauses')
      .select(
        'id, pause_storage, pause_url, storage_resume_at, url_resume_at, updated_at',
      )
      .eq('id', PAUSES_ROW_ID)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        tableMissingUntilMs = now + 30_000;
      }
      return DEFAULT_CORPORATE_PAUSES;
    }

    if (!data || typeof data !== 'object') {
      cachedEntry = {
        expiresAt: now + PAUSES_CACHE_TTL_MS,
        state: DEFAULT_CORPORATE_PAUSES,
      };
      return DEFAULT_CORPORATE_PAUSES;
    }

    const row = data as Record<string, unknown>;
    const rawEffective = resolveEffectiveCorporatePauses(
      {
        pauseStorage: row.pause_storage === true,
        pauseUrl: row.pause_url === true,
        storageResumeAt:
          typeof row.storage_resume_at === 'string'
            ? row.storage_resume_at
            : null,
        urlResumeAt:
          typeof row.url_resume_at === 'string' ? row.url_resume_at : null,
        updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
      },
      now,
    );

    const state: CorporatePausesState = {
      pauseStorage: rawEffective.pauseStorage,
      pauseUrl: rawEffective.pauseUrl,
      storageResumeAt: rawEffective.storageResumeAt,
      urlResumeAt: rawEffective.urlResumeAt,
      updatedAt: rawEffective.updatedAt,
    };

    // Best-effort cleanup if a scheduled auto-resume timestamp already passed.
    if (rawEffective.expiredStorage || rawEffective.expiredUrl) {
      const cleanupPayload: Record<string, unknown> = {
        updated_at: new Date(now).toISOString(),
      };
      if (rawEffective.expiredStorage) {
        cleanupPayload.pause_storage = false;
        cleanupPayload.storage_resume_at = null;
      }
      if (rawEffective.expiredUrl) {
        cleanupPayload.pause_url = false;
        cleanupPayload.url_resume_at = null;
      }
      void admin
        .from('corporate_pauses')
        .update(cleanupPayload)
        .eq('id', PAUSES_ROW_ID)
        .then(
          () => undefined,
          () => undefined,
        );
    }

    cachedEntry = {
      expiresAt: now + PAUSES_CACHE_TTL_MS,
      state,
    };
    return state;
  } catch {
    return DEFAULT_CORPORATE_PAUSES;
  }
}

export type CorporatePausesReadResult =
  | { ok: true; pauses: CorporatePausesState; tableReady: boolean }
  | { ok: false; status: number; code?: string; error: string };

export async function readCorporatePausesForAdmin(): Promise<CorporatePausesReadResult> {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  try {
    const { data, error } = await admin
      .from('corporate_pauses')
      .select(
        'id, pause_storage, pause_url, storage_resume_at, url_resume_at, updated_at',
      )
      .eq('id', PAUSES_ROW_ID)
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return {
          ok: true,
          pauses: DEFAULT_CORPORATE_PAUSES,
          tableReady: false,
        };
      }
      return {
        ok: false,
        status: 500,
        error: 'No se pudo consultar el estado de las pausas.',
      };
    }

    const state =
      data && typeof data === 'object'
        ? mapRowToState(data as Record<string, unknown>)
        : DEFAULT_CORPORATE_PAUSES;

    cachedEntry = {
      expiresAt: Date.now() + PAUSES_CACHE_TTL_MS,
      state,
    };
    tableMissingUntilMs = 0;

    return { ok: true, pauses: state, tableReady: true };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo consultar el estado de las pausas.',
    };
  }
}

function parseOptionalFutureResumeAt(
  enabled: boolean,
  raw: unknown,
  label: string,
  nowMs: number,
): { ok: true; iso: string | null } | { ok: false; error: string } {
  if (!enabled) return { ok: true, iso: null };
  if (raw === null || raw === undefined || raw === '') {
    return { ok: true, iso: null };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: `Fecha de reanudación inválida para ${label}.` };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, iso: null };
  const parsedMs = Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) {
    return { ok: false, error: `Fecha de reanudación inválida para ${label}.` };
  }
  if (parsedMs <= nowMs + 15_000) {
    return {
      ok: false,
      error: `La reanudación automática de ${label} debe ser una fecha y hora futura.`,
    };
  }
  // Cap auto-resume at 1 year to avoid absurd dates.
  const maxMs = nowMs + 366 * 24 * 60 * 60 * 1000;
  if (parsedMs > maxMs) {
    return {
      ok: false,
      error: `La reanudación automática de ${label} no puede superar 1 año.`,
    };
  }
  return { ok: true, iso: new Date(parsedMs).toISOString() };
}

export type CorporatePausesMutationResult =
  | { ok: true; pauses: CorporatePausesState }
  | { ok: false; status: number; code?: string; error: string };

export async function saveCorporatePauses(input: {
  pauseStorage: unknown;
  pauseUrl: unknown;
  storageResumeAt?: unknown;
  urlResumeAt?: unknown;
  adminEmail: string;
}): Promise<CorporatePausesMutationResult> {
  if (typeof input.pauseStorage !== 'boolean' || typeof input.pauseUrl !== 'boolean') {
    return {
      ok: false,
      status: 400,
      error: 'Estado de pausas inválido.',
    };
  }

  const nowMs = Date.now();
  const storageResume = parseOptionalFutureResumeAt(
    input.pauseStorage,
    input.storageResumeAt,
    'almacenamiento',
    nowMs,
  );
  if (!storageResume.ok) {
    return { ok: false, status: 400, error: storageResume.error };
  }

  const urlResume = parseOptionalFutureResumeAt(
    input.pauseUrl,
    input.urlResumeAt,
    'URL',
    nowMs,
  );
  if (!urlResume.ok) {
    return { ok: false, status: 400, error: urlResume.error };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  const updatedAt = new Date(nowMs).toISOString();
  const payload = {
    id: PAUSES_ROW_ID,
    pause_storage: input.pauseStorage,
    pause_url: input.pauseUrl,
    storage_resume_at: storageResume.iso,
    url_resume_at: urlResume.iso,
    updated_by_email: normalizeEmail(input.adminEmail) || null,
    updated_at: updatedAt,
  };

  try {
    const { error } = await admin
      .from('corporate_pauses')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      if (isMissingTableError(error)) {
        tableMissingUntilMs = nowMs + 15_000;
        return {
          ok: false,
          status: 503,
          code: 'TABLE_MISSING',
          error:
            'Falta crear la tabla public.corporate_pauses en Supabase antes de guardar pausas en vivo.',
        };
      }
      return {
        ok: false,
        status: 500,
        error: 'No se pudo guardar el estado de las pausas.',
      };
    }

    const nextState: CorporatePausesState = {
      pauseStorage: input.pauseStorage,
      pauseUrl: input.pauseUrl,
      storageResumeAt: storageResume.iso,
      urlResumeAt: urlResume.iso,
      updatedAt,
    };

    tableMissingUntilMs = 0;
    cachedEntry = {
      expiresAt: nowMs + PAUSES_CACHE_TTL_MS,
      state: nextState,
    };

    return { ok: true, pauses: nextState };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo guardar el estado de las pausas.',
    };
  }
}
