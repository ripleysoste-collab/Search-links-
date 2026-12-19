import { getSupabaseAdminClient } from './supabaseServer.ts';
import {
  parseSuspendTargetInput,
  type SuspendedServiceEntry,
} from './suspendedServicesShared.ts';

export type { SuspendedServiceEntry } from './suspendedServicesShared.ts';

const CACHE_TTL_MS = 5000;

let cachedEntry: { expiresAt: number; items: SuspendedServiceEntry[] } | null =
  null;
let tableMissingUntilMs = 0;

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: unknown; message?: unknown; details?: unknown };
  const code = typeof err.code === 'string' ? err.code : '';
  const msg = `${typeof err.message === 'string' ? err.message : ''} ${typeof err.details === 'string' ? err.details : ''}`.toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('suspended_services') &&
      (msg.includes('does not exist') ||
        msg.includes('schema cache') ||
        msg.includes('not find')))
  );
}

function mapRow(row: Record<string, unknown>): SuspendedServiceEntry | null {
  const targetKey =
    typeof row.target_key === 'string' ? row.target_key.trim() : '';
  const targetType =
    row.target_type === 'platform' || row.target_type === 'route'
      ? row.target_type
      : null;
  const displayPath =
    typeof row.display_path === 'string' ? row.display_path.trim() : '';
  const originalInput =
    typeof row.original_input === 'string' ? row.original_input.trim() : displayPath;
  const routeKind =
    typeof row.route_kind === 'string' ? row.route_kind.trim() : 'route';
  const createdAt =
    typeof row.created_at === 'string' ? row.created_at : null;

  if (!targetKey || !targetType || !displayPath) {
    return null;
  }

  return {
    targetKey,
    targetType,
    displayPath,
    originalInput,
    routeKind,
    createdAt,
  };
}

export function invalidateSuspendedServicesCache(): void {
  cachedEntry = null;
  tableMissingUntilMs = 0;
}

export async function getSuspendedServices(options?: {
  skipCache?: boolean;
}): Promise<SuspendedServiceEntry[]> {
  const now = Date.now();
  if (!options?.skipCache && cachedEntry && cachedEntry.expiresAt > now) {
    return cachedEntry.items;
  }
  if (!options?.skipCache && tableMissingUntilMs > now) {
    return [];
  }

  const admin = getSupabaseAdminClient();
  if (!admin) return [];

  try {
    const { data, error } = await admin
      .from('suspended_services')
      .select(
        'target_key, target_type, display_path, original_input, route_kind, created_at',
      )
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingTableError(error)) {
        tableMissingUntilMs = now + 30_000;
      }
      return [];
    }

    const items = Array.isArray(data)
      ? data
          .map((row) =>
            row && typeof row === 'object'
              ? mapRow(row as Record<string, unknown>)
              : null,
          )
          .filter((entry): entry is SuspendedServiceEntry => entry !== null)
      : [];

    cachedEntry = {
      expiresAt: now + CACHE_TTL_MS,
      items,
    };
    return items;
  } catch {
    return [];
  }
}

export type SuspendedServicesReadResult =
  | { ok: true; items: SuspendedServiceEntry[]; tableReady: boolean }
  | { ok: false; status: number; code?: string; error: string };

export async function readSuspendedServicesForAdmin(): Promise<SuspendedServicesReadResult> {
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
      .from('suspended_services')
      .select(
        'target_key, target_type, display_path, original_input, route_kind, created_at',
      )
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingTableError(error)) {
        return {
          ok: true,
          items: [],
          tableReady: false,
        };
      }
      return {
        ok: false,
        status: 500,
        error: 'No se pudo consultar la lista de servicios suspendidos.',
      };
    }

    const items = Array.isArray(data)
      ? data
          .map((row) =>
            row && typeof row === 'object'
              ? mapRow(row as Record<string, unknown>)
              : null,
          )
          .filter((entry): entry is SuspendedServiceEntry => entry !== null)
      : [];

    cachedEntry = {
      expiresAt: Date.now() + CACHE_TTL_MS,
      items,
    };
    tableMissingUntilMs = 0;

    return { ok: true, items, tableReady: true };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo consultar la lista de servicios suspendidos.',
    };
  }
}

export type SuspendedServicesMutationResult =
  | { ok: true; items: SuspendedServiceEntry[] }
  | { ok: false; status: number; code?: string; error: string };

export async function addSuspendedService(input: {
  rawUrl: unknown;
  adminEmail: string;
}): Promise<SuspendedServicesMutationResult> {
  if (typeof input.rawUrl !== 'string') {
    return {
      ok: false,
      status: 400,
      error: 'Ingresa la URL o ruta que deseas suspender.',
    };
  }

  const parsed = parseSuspendTargetInput(input.rawUrl);
  if (!parsed.ok) {
    return {
      ok: false,
      status: 400,
      error: parsed.error,
    };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  const createdAt = new Date().toISOString();
  const payload = {
    target_key: parsed.targetKey,
    target_type: parsed.targetType,
    display_path: parsed.displayPath,
    original_input: parsed.originalInput,
    route_kind: parsed.routeKind,
    created_by_email: input.adminEmail.trim().toLowerCase() || null,
    created_at: createdAt,
  };

  try {
    const { error } = await admin
      .from('suspended_services')
      .upsert(payload, { onConflict: 'target_key' });

    if (error) {
      if (isMissingTableError(error)) {
        tableMissingUntilMs = Date.now() + 15_000;
        return {
          ok: false,
          status: 503,
          code: 'TABLE_MISSING',
          error:
            'Falta crear la tabla public.suspended_services en Supabase.',
        };
      }
      return {
        ok: false,
        status: 500,
        error: 'No se pudo suspender el servicio en la base de datos.',
      };
    }

    invalidateSuspendedServicesCache();
    const refreshed = await readSuspendedServicesForAdmin();
    if (!refreshed.ok) {
      return refreshed;
    }
    return { ok: true, items: refreshed.items };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo suspender el servicio en la base de datos.',
    };
  }
}

export async function removeSuspendedService(input: {
  targetKey: unknown;
}): Promise<SuspendedServicesMutationResult> {
  const key = typeof input.targetKey === 'string' ? input.targetKey.trim() : '';
  if (!key || key.length > 512) {
    return {
      ok: false,
      status: 400,
      error: 'Identificador de servicio inválido.',
    };
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return {
      ok: false,
      status: 500,
      error: 'Configuración administrativa de Supabase no disponible.',
    };
  }

  try {
    const { error } = await admin
      .from('suspended_services')
      .delete()
      .eq('target_key', key);

    if (error) {
      if (isMissingTableError(error)) {
        return {
          ok: false,
          status: 503,
          code: 'TABLE_MISSING',
          error:
            'Falta crear la tabla public.suspended_services en Supabase.',
        };
      }
      return {
        ok: false,
        status: 500,
        error: 'No se pudo reactivar el servicio en la base de datos.',
      };
    }

    invalidateSuspendedServicesCache();
    const refreshed = await readSuspendedServicesForAdmin();
    if (!refreshed.ok) {
      return refreshed;
    }
    return { ok: true, items: refreshed.items };
  } catch {
    return {
      ok: false,
      status: 500,
      error: 'No se pudo reactivar el servicio en la base de datos.',
    };
  }
}
