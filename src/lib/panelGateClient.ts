import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';

export interface PanelGateStatusData {
  eligible: boolean;
  passwordConfigured: boolean;
  totpConfigured: boolean;
  ready: boolean;
  missingVars: string[];
  unlocked: boolean;
  expiresAt: string | null;
  locked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

export type PanelGateStatusResult =
  | { ok: true; data: PanelGateStatusData }
  | { ok: false; status: number; error: string };

export type PanelGateUnlockResult =
  | {
      ok: true;
      gateToken: string;
      expiresAt: string;
      expiresInSeconds: number;
    }
  | {
      ok: false;
      status: number;
      code?: string;
      error: string;
      retryAfterSeconds?: number;
      remainingAttempts?: number;
      missingVars?: string[];
    };

export type PanelGateVerifyResult =
  | { ok: true; unlocked: true; expiresAt: string; email: string }
  | { ok: false; status: number; code?: string; error: string };

async function getAccessToken(): Promise<string> {
  return (await getSupabaseAccessToken()) || '';
}

export async function fetchPanelGateStatus(
  gateToken?: string | null,
): Promise<PanelGateStatusResult> {
  const token = await getAccessToken();
  if (!token) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    };
    if (gateToken) {
      headers['X-Panel-Gate-Token'] = gateToken;
    }

    const res = await fetch(resolveApiUrl('/api/account/panel-gate'), {
      method: 'GET',
      headers,
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true) {
      return {
        ok: false,
        status: res.status,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos verificar el estado de acceso.',
      };
    }

    return {
      ok: true,
      data: {
        eligible: json.eligible === true,
        passwordConfigured: json.passwordConfigured === true,
        totpConfigured: json.totpConfigured === true,
        ready: json.ready === true,
        missingVars: Array.isArray(json.missingVars)
          ? json.missingVars.filter((v): v is string => typeof v === 'string')
          : [],
        unlocked: json.unlocked === true,
        expiresAt: typeof json.expiresAt === 'string' ? json.expiresAt : null,
        locked: json.locked === true,
        retryAfterSeconds:
          typeof json.retryAfterSeconds === 'number'
            ? json.retryAfterSeconds
            : 0,
        remainingAttempts:
          typeof json.remainingAttempts === 'number'
            ? json.remainingAttempts
            : 5,
      },
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function unlockPanelGateRequest(input: {
  password: string;
  totpCode: string;
}): Promise<PanelGateUnlockResult> {
  const token = await getAccessToken();
  if (!token) {
    return { ok: false, status: 401, error: 'Inicia sesión para continuar.' };
  }

  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/unlock'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        password: input.password,
        totpCode: input.totpCode,
      }),
      cache: 'no-store',
    });

    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true) {
      return {
        ok: false,
        status: res.status,
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos validar tu acceso.',
        retryAfterSeconds:
          typeof json?.retryAfterSeconds === 'number'
            ? json.retryAfterSeconds
            : undefined,
        remainingAttempts:
          typeof json?.remainingAttempts === 'number'
            ? json.remainingAttempts
            : undefined,
        missingVars: Array.isArray(json?.missingVars)
          ? json.missingVars.filter((v): v is string => typeof v === 'string')
          : undefined,
      };
    }

    return {
      ok: true,
      gateToken: typeof json.gateToken === 'string' ? json.gateToken : '',
      expiresAt: typeof json.expiresAt === 'string' ? json.expiresAt : '',
      expiresInSeconds:
        typeof json.expiresInSeconds === 'number' ? json.expiresInSeconds : 900,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function verifyPanelGateRequest(
  gateToken: string,
): Promise<PanelGateVerifyResult> {
  const token = await getAccessToken();
  if (!token || !gateToken) {
    return { ok: false, status: 401, error: 'Sesión protegida no válida.' };
  }

  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/verify'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Panel-Gate-Token': gateToken,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true) {
      return {
        ok: false,
        status: res.status,
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'La sesión protegida expiró.',
      };
    }

    return {
      ok: true,
      unlocked: true,
      expiresAt: typeof json.expiresAt === 'string' ? json.expiresAt : '',
      email: typeof json.email === 'string' ? json.email : '',
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function lockPanelGateRequest(gateToken: string): Promise<void> {
  const token = await getAccessToken();
  if (!token || !gateToken) return;

  try {
    await fetch(resolveApiUrl('/api/account/panel-gate/lock'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Panel-Gate-Token': gateToken,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
  } catch {
    // Clearing local in-memory state still locks the UI immediately
  }
}
