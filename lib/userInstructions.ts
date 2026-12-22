import { getPrivilegedSupabaseServerClient } from './supabaseServer.ts';
import {
  USER_INSTRUCTIONS_MAX_COUNT,
  type UserInstructionRecord,
  validateInstructionBatch,
} from './userInstructionsShared.ts';

const TABLE_NAME = 'instrucciones_usuario';
const CACHE_TTL_MS = 30_000;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface CacheEntry {
  items: UserInstructionRecord[];
  storageReady: boolean;
  expiresAt: number;
}

const instructionsCache = new Map<string, CacheEntry>();

function isMissingTableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { code?: string; message?: string };
  const code = String(record.code || '').toUpperCase();
  const message = String(record.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    message.includes('does not exist') ||
    message.includes('could not find the table') ||
    message.includes('schema cache')
  );
}

export function invalidateUserInstructionsCache(userId?: string): void {
  if (userId) {
    instructionsCache.delete(userId);
    return;
  }
  instructionsCache.clear();
}

export function pruneUserInstructionsCache(): void {
  const now = Date.now();
  for (const [key, entry] of instructionsCache.entries()) {
    if (entry.expiresAt <= now) {
      instructionsCache.delete(key);
    }
  }
}

export async function listUserInstructions(
  userId: string,
  options?: { bypassCache?: boolean },
): Promise<{ items: UserInstructionRecord[]; storageReady: boolean }> {
  const safeUserId = String(userId || '').trim();
  if (!safeUserId) {
    return { items: [], storageReady: false };
  }

  const now = Date.now();
  if (!options?.bypassCache) {
    const cached = instructionsCache.get(safeUserId);
    if (cached && cached.expiresAt > now) {
      return { items: cached.items, storageReady: cached.storageReady };
    }
  }

  const supabase = getPrivilegedSupabaseServerClient();
  if (!supabase) {
    return { items: [], storageReady: false };
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('id, texto, pais_codigo, created_at')
    .eq('user_id', safeUserId)
    .order('created_at', { ascending: true })
    .limit(USER_INSTRUCTIONS_MAX_COUNT);

  if (error) {
    if (isMissingTableError(error)) {
      const entry: CacheEntry = {
        items: [],
        storageReady: false,
        expiresAt: now + CACHE_TTL_MS,
      };
      instructionsCache.set(safeUserId, entry);
      return { items: [], storageReady: false };
    }
    throw new Error(error.message || 'No se pudieron cargar las instrucciones.');
  }

  const items: UserInstructionRecord[] = (Array.isArray(data) ? data : []).map(
    (row: {
      id: string;
      texto: string;
      pais_codigo?: string | null;
      created_at: string;
    }) => ({
      id: String(row.id),
      text: String(row.texto || ''),
      countryCode:
        typeof row.pais_codigo === 'string' && /^[A-Z]{2}$/.test(row.pais_codigo)
          ? row.pais_codigo
          : null,
      createdAt: String(row.created_at || new Date().toISOString()),
    }),
  );

  instructionsCache.set(safeUserId, {
    items,
    storageReady: true,
    expiresAt: now + CACHE_TTL_MS,
  });

  return { items, storageReady: true };
}

export async function addUserInstructions(params: {
  userId: string;
  rawText: string;
  countryCode: string | null;
}): Promise<{
  ok: boolean;
  items: UserInstructionRecord[];
  addedCount: number;
  storageReady: boolean;
  errorCode?: 'empty' | 'too_short' | 'too_long' | 'limit_reached' | 'storage_unavailable';
  invalidLength?: number;
}> {
  const safeUserId = String(params.userId || '').trim();
  const current = await listUserInstructions(safeUserId, { bypassCache: true });

  const validation = validateInstructionBatch(
    params.rawText,
    current.items.length,
  );
  if (!validation.ok) {
    return {
      ok: false,
      items: current.items,
      addedCount: 0,
      storageReady: current.storageReady,
      errorCode: validation.errorCode,
      invalidLength: validation.invalidLength,
    };
  }

  if (!current.storageReady) {
    return {
      ok: false,
      items: [],
      addedCount: 0,
      storageReady: false,
      errorCode: 'storage_unavailable',
    };
  }

  const supabase = getPrivilegedSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      items: [],
      addedCount: 0,
      storageReady: false,
      errorCode: 'storage_unavailable',
    };
  }

  const safeCountry =
    typeof params.countryCode === 'string' &&
    /^[A-Z]{2}$/.test(params.countryCode.trim().toUpperCase())
      ? params.countryCode.trim().toUpperCase()
      : null;

  const rows = validation.items.map((texto) => ({
    user_id: safeUserId,
    texto,
    pais_codigo: safeCountry,
  }));

  const { error } = await supabase.from(TABLE_NAME).insert(rows);
  if (error) {
    if (isMissingTableError(error)) {
      invalidateUserInstructionsCache(safeUserId);
      return {
        ok: false,
        items: [],
        addedCount: 0,
        storageReady: false,
        errorCode: 'storage_unavailable',
      };
    }
    if (
      String(error.message || '').toLowerCase().includes('límite máximo de 10') ||
      error.code === 'P0001'
    ) {
      return {
        ok: false,
        items: current.items,
        addedCount: 0,
        storageReady: true,
        errorCode: 'limit_reached',
      };
    }
    throw new Error(error.message || 'No se pudieron guardar las instrucciones.');
  }

  invalidateUserInstructionsCache(safeUserId);
  const refreshed = await listUserInstructions(safeUserId, { bypassCache: true });
  return {
    ok: true,
    items: refreshed.items,
    addedCount: rows.length,
    storageReady: refreshed.storageReady,
  };
}

export async function deleteUserInstruction(params: {
  userId: string;
  instructionId: string;
}): Promise<{
  ok: boolean;
  items: UserInstructionRecord[];
  storageReady: boolean;
  errorCode?: 'invalid_id' | 'storage_unavailable';
}> {
  const safeUserId = String(params.userId || '').trim();
  const safeId = String(params.instructionId || '').trim();
  if (!UUID_RE.test(safeId)) {
    const current = await listUserInstructions(safeUserId);
    return {
      ok: false,
      items: current.items,
      storageReady: current.storageReady,
      errorCode: 'invalid_id',
    };
  }

  const supabase = getPrivilegedSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      items: [],
      storageReady: false,
      errorCode: 'storage_unavailable',
    };
  }

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', safeId)
    .eq('user_id', safeUserId);

  if (error) {
    if (isMissingTableError(error)) {
      invalidateUserInstructionsCache(safeUserId);
      return {
        ok: false,
        items: [],
        storageReady: false,
        errorCode: 'storage_unavailable',
      };
    }
    throw new Error(error.message || 'No se pudo eliminar la instrucción.');
  }

  invalidateUserInstructionsCache(safeUserId);
  const refreshed = await listUserInstructions(safeUserId, { bypassCache: true });
  return {
    ok: true,
    items: refreshed.items,
    storageReady: refreshed.storageReady,
  };
}

export async function getUserInstructionTextsForMapper(
  userId: string,
): Promise<string[]> {
  try {
    const res = await listUserInstructions(userId);
    return res.items.map((item) => item.text).filter(Boolean);
  } catch {
    return [];
  }
}
