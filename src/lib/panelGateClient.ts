import { resolveApiUrl } from './apiConfig';
import { getSupabaseAccessToken } from './supabaseClient';
import type { SuspendedServiceEntry } from '../../lib/suspendedServicesShared';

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

export async function lockPanelGateRequest(
  gateToken: string,
  vaultToken?: string | null,
): Promise<void> {
  const token = await getAccessToken();
  if (!token || (!gateToken && !vaultToken)) return;

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    };
    if (gateToken) headers['X-Panel-Gate-Token'] = gateToken;
    if (vaultToken) headers['X-Panel-Vault-Token'] = vaultToken;

    await fetch(resolveApiUrl('/api/account/panel-gate/lock'), {
      method: 'POST',
      headers,
      cache: 'no-store',
    });
  } catch {
    // Clearing local in-memory state still locks the UI immediately
  }
}

export interface PanelVaultStatusData {
  configured: boolean;
  locked: boolean;
  retryAfterSeconds: number;
  failedCount: number;
  is24hLock: boolean;
  unlocked: boolean;
  expiresAt: string | null;
}

export type PanelVaultStatusResult =
  | { ok: true; data: PanelVaultStatusData }
  | { ok: false; status: number; code?: string; error: string };

export type PanelVaultUnlockResult =
  | {
      ok: true;
      vaultToken: string;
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
      failedCount?: number;
      is24hLock?: boolean;
      missingVars?: string[];
    };

export async function fetchPanelVaultStatus(
  gateToken: string,
  vaultToken?: string | null,
): Promise<PanelVaultStatusResult> {
  const token = await getAccessToken();
  if (!token || !gateToken) {
    return { ok: false, status: 401, code: 'GATE_EXPIRED', error: 'Sesión expirada.' };
  }

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      'X-Panel-Gate-Token': gateToken,
      Accept: 'application/json',
    };
    if (vaultToken) headers['X-Panel-Vault-Token'] = vaultToken;

    const res = await fetch(resolveApiUrl('/api/account/panel-gate/vault'), {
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
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'Error de conexión.',
      };
    }

    return {
      ok: true,
      data: {
        configured: json.configured === true,
        locked: json.locked === true,
        retryAfterSeconds:
          typeof json.retryAfterSeconds === 'number'
            ? json.retryAfterSeconds
            : 0,
        failedCount:
          typeof json.failedCount === 'number' ? json.failedCount : 0,
        is24hLock: json.is24hLock === true,
        unlocked: json.unlocked === true,
        expiresAt: typeof json.expiresAt === 'string' ? json.expiresAt : null,
      },
    };
  } catch {
    return { ok: false, status: 0, error: 'Error de conexión.' };
  }
}

export async function unlockPanelVaultRequest(
  gateToken: string,
  accessKey: string,
): Promise<PanelVaultUnlockResult> {
  const token = await getAccessToken();
  if (!token || !gateToken) {
    return { ok: false, status: 401, code: 'GATE_EXPIRED', error: 'Sesión expirada.' };
  }

  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/vault'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Panel-Gate-Token': gateToken,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ accessKey }),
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
            : 'Clave incorrecta.',
        retryAfterSeconds:
          typeof json?.retryAfterSeconds === 'number'
            ? json.retryAfterSeconds
            : undefined,
        remainingAttempts:
          typeof json?.remainingAttempts === 'number'
            ? json.remainingAttempts
            : undefined,
        failedCount:
          typeof json?.failedCount === 'number' ? json.failedCount : undefined,
        is24hLock: json?.is24hLock === true,
        missingVars: Array.isArray(json?.missingVars)
          ? json.missingVars.filter((v): v is string => typeof v === 'string')
          : undefined,
      };
    }

    return {
      ok: true,
      vaultToken: typeof json.vaultToken === 'string' ? json.vaultToken : '',
      expiresAt: typeof json.expiresAt === 'string' ? json.expiresAt : '',
      expiresInSeconds:
        typeof json.expiresInSeconds === 'number' ? json.expiresInSeconds : 900,
    };
  } catch {
    return { ok: false, status: 0, error: 'Error de conexión.' };
  }
}

export type PanelUserPlanTier = 'free' | 'plus' | 'plus_max' | 'pro' | 'pro_max';

export type PanelModerationStatus = 'active' | 'review' | 'blocked';

export type PanelModerationAction = 'review' | 'restore' | 'block';

export interface PanelUserSummaryItem {
  id: string;
  email: string;
  displayName: string;
  planTier: PanelUserPlanTier;
  createdAt: string | null;
  moderationStatus: PanelModerationStatus;
  reasonCode: string | null;
  reviewStartedAt: string | null;
  blockedAt: string | null;
  hasRefund: boolean;
  refundedAt: string | null;
}

export type PanelUsersListResult =
  | {
      ok: true;
      users: PanelUserSummaryItem[];
      page: number;
      perPage: number;
      total: number | null;
      hasMore: boolean;
    }
  | { ok: false; status: number; code?: string; error: string };

const VALID_PLAN_TIERS = new Set<PanelUserPlanTier>([
  'free',
  'plus',
  'plus_max',
  'pro',
  'pro_max',
]);

export async function fetchPanelUsersRequest(input: {
  gateToken: string;
  vaultToken: string;
  page: number;
}): Promise<PanelUsersListResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  const safePage = Math.max(1, Math.floor(input.page || 1));

  try {
    const res = await fetch(
      resolveApiUrl(`/api/account/panel-gate/users?page=${safePage}`),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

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
            : 'No pudimos cargar los usuarios.',
      };
    }

    const rawUsers = Array.isArray(json.users) ? json.users : [];
    const users: PanelUserSummaryItem[] = rawUsers
      .filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object'),
      )
      .map((item) => {
        const tier =
          typeof item.planTier === 'string' &&
          VALID_PLAN_TIERS.has(item.planTier as PanelUserPlanTier)
            ? (item.planTier as PanelUserPlanTier)
            : 'free';
        const rawMod =
          typeof item.moderationStatus === 'string'
            ? item.moderationStatus.trim().toLowerCase()
            : '';
        const moderationStatus: PanelModerationStatus =
          rawMod === 'blocked'
            ? 'blocked'
            : rawMod === 'review'
              ? 'review'
              : 'active';
        return {
          id: typeof item.id === 'string' ? item.id : '',
          email: typeof item.email === 'string' ? item.email : '',
          displayName:
            typeof item.displayName === 'string' && item.displayName.trim()
              ? item.displayName.trim()
              : 'Usuario',
          planTier: tier,
          createdAt:
            typeof item.createdAt === 'string' ? item.createdAt : null,
          moderationStatus,
          reasonCode:
            typeof item.reasonCode === 'string' && item.reasonCode.trim()
              ? item.reasonCode.trim()
              : null,
          reviewStartedAt:
            typeof item.reviewStartedAt === 'string'
              ? item.reviewStartedAt
              : null,
          blockedAt:
            typeof item.blockedAt === 'string' ? item.blockedAt : null,
          hasRefund: item.hasRefund === true,
          refundedAt:
            typeof item.refundedAt === 'string' ? item.refundedAt : null,
        };
      })
      .filter((u) => u.id || u.email);

    return {
      ok: true,
      users,
      page: typeof json.page === 'number' ? json.page : safePage,
      perPage: typeof json.perPage === 'number' ? json.perPage : 15,
      total: typeof json.total === 'number' ? json.total : null,
      hasMore: json.hasMore === true,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export type PanelModerationMutationResult =
  | {
      ok: true;
      userId: string;
      email: string;
      moderation: {
        status: PanelModerationStatus;
        reasonCode: string | null;
        reviewStartedAt: string | null;
        blockedAt: string | null;
        purgedAt: string | null;
      };
      deletedR2Count?: number;
      emailSent?: boolean;
      emailError?: string;
    }
  | { ok: false; status: number; code?: string; error: string };

export async function applyPanelModerationRequest(input: {
  gateToken: string;
  vaultToken: string;
  userId: string;
  email: string;
  action: PanelModerationAction;
  reasonCode?: string;
}): Promise<PanelModerationMutationResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl('/api/account/panel-gate/moderation'),
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          userId: input.userId,
          email: input.email,
          action: input.action,
          ...(input.reasonCode ? { reasonCode: input.reasonCode } : {}),
        }),
        cache: 'no-store',
      },
    );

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
            : 'No pudimos actualizar el estado de la cuenta.',
      };
    }

    const modObj =
      json.moderation && typeof json.moderation === 'object'
        ? (json.moderation as Record<string, unknown>)
        : {};
    const rawStatus =
      typeof modObj.status === 'string' ? modObj.status.toLowerCase() : '';
    const status: PanelModerationStatus =
      rawStatus === 'blocked'
        ? 'blocked'
        : rawStatus === 'review'
          ? 'review'
          : 'active';

    return {
      ok: true,
      userId: typeof json.userId === 'string' ? json.userId : input.userId,
      email: typeof json.email === 'string' ? json.email : input.email,
      moderation: {
        status,
        reasonCode:
          typeof modObj.reasonCode === 'string' ? modObj.reasonCode : null,
        reviewStartedAt:
          typeof modObj.reviewStartedAt === 'string'
            ? modObj.reviewStartedAt
            : null,
        blockedAt:
          typeof modObj.blockedAt === 'string' ? modObj.blockedAt : null,
        purgedAt:
          typeof modObj.purgedAt === 'string' ? modObj.purgedAt : null,
      },
      deletedR2Count:
        typeof json.deletedR2Count === 'number'
          ? json.deletedR2Count
          : undefined,
      emailSent:
        typeof json.emailSent === 'boolean' ? json.emailSent : undefined,
      emailError:
        typeof json.emailError === 'string' && json.emailError.trim()
          ? json.emailError.trim()
          : undefined,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export interface PanelUserDetail {
  id: string;
  email: string;
  displayName: string;
  planTier: PanelUserPlanTier;
  createdAt: string | null;
  orgLogoUrl: string | null;
  activeServicesCount: number;
  apiRequestsLimit: number;
  apiRequestsUsed: number;
  apiRequestsRemaining: number;
  imagesLimit: number;
  imagesUsed: number;
  imagesRemaining: number;
}

export type PanelUserDetailResult =
  | { ok: true; detail: PanelUserDetail }
  | { ok: false; status: number; code?: string; error: string };

export async function fetchPanelUserDetailRequest(input: {
  gateToken: string;
  vaultToken: string;
  userId: string;
}): Promise<PanelUserDetailResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl(
        `/api/account/panel-gate/user-detail?userId=${encodeURIComponent(input.userId)}`,
      ),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true || !json.detail) {
      return {
        ok: false,
        status: res.status,
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos cargar el detalle del usuario.',
      };
    }

    const d = json.detail as Record<string, unknown>;
    const tier =
      typeof d.planTier === 'string' &&
      VALID_PLAN_TIERS.has(d.planTier as PanelUserPlanTier)
        ? (d.planTier as PanelUserPlanTier)
        : 'free';

    return {
      ok: true,
      detail: {
        id: typeof d.id === 'string' ? d.id : input.userId,
        email: typeof d.email === 'string' ? d.email : '',
        displayName:
          typeof d.displayName === 'string' && d.displayName.trim()
            ? d.displayName.trim()
            : 'Usuario',
        planTier: tier,
        createdAt: typeof d.createdAt === 'string' ? d.createdAt : null,
        orgLogoUrl:
          typeof d.orgLogoUrl === 'string' && d.orgLogoUrl.trim()
            ? d.orgLogoUrl.trim()
            : null,
        activeServicesCount:
          typeof d.activeServicesCount === 'number' ? d.activeServicesCount : 0,
        apiRequestsLimit:
          typeof d.apiRequestsLimit === 'number' ? d.apiRequestsLimit : 0,
        apiRequestsUsed:
          typeof d.apiRequestsUsed === 'number' ? d.apiRequestsUsed : 0,
        apiRequestsRemaining:
          typeof d.apiRequestsRemaining === 'number'
            ? d.apiRequestsRemaining
            : 0,
        imagesLimit: typeof d.imagesLimit === 'number' ? d.imagesLimit : 0,
        imagesUsed: typeof d.imagesUsed === 'number' ? d.imagesUsed : 0,
        imagesRemaining:
          typeof d.imagesRemaining === 'number' ? d.imagesRemaining : 0,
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

export interface PanelCorporatePausesState {
  pauseStorage: boolean;
  pauseUrl: boolean;
  storageResumeAt: string | null;
  urlResumeAt: string | null;
  updatedAt: string | null;
}

export type PanelCorporatePausesReadResult =
  | { ok: true; pauses: PanelCorporatePausesState; tableReady: boolean }
  | { ok: false; status: number; code?: string; error: string };

export type PanelCorporatePausesSaveResult =
  | { ok: true; pauses: PanelCorporatePausesState }
  | { ok: false; status: number; code?: string; error: string };

function normalizePausesPayload(raw: unknown): PanelCorporatePausesState {
  const obj =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    pauseStorage: obj.pauseStorage === true,
    pauseUrl: obj.pauseUrl === true,
    storageResumeAt:
      typeof obj.storageResumeAt === 'string' && obj.storageResumeAt.trim()
        ? obj.storageResumeAt.trim()
        : null,
    urlResumeAt:
      typeof obj.urlResumeAt === 'string' && obj.urlResumeAt.trim()
        ? obj.urlResumeAt.trim()
        : null,
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
        ? obj.updatedAt.trim()
        : null,
  };
}

export async function fetchPanelCorporatePausesRequest(input: {
  gateToken: string;
  vaultToken: string;
}): Promise<PanelCorporatePausesReadResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/pauses'), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Panel-Gate-Token': input.gateToken,
        'X-Panel-Vault-Token': input.vaultToken,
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
            : 'No pudimos cargar las pausas corporativas.',
      };
    }

    return {
      ok: true,
      pauses: normalizePausesPayload(json.pauses),
      tableReady: json.tableReady !== false,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function savePanelCorporatePausesRequest(input: {
  gateToken: string;
  vaultToken: string;
  pauseStorage: boolean;
  pauseUrl: boolean;
  storageResumeAt: string | null;
  urlResumeAt: string | null;
}): Promise<PanelCorporatePausesSaveResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/pauses'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Panel-Gate-Token': input.gateToken,
        'X-Panel-Vault-Token': input.vaultToken,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        pauseStorage: input.pauseStorage,
        pauseUrl: input.pauseUrl,
        storageResumeAt: input.storageResumeAt,
        urlResumeAt: input.urlResumeAt,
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
            : 'No pudimos guardar las pausas corporativas.',
      };
    }

    return {
      ok: true,
      pauses: normalizePausesPayload(json.pauses),
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export type PanelSuspendedServicesReadResult =
  | { ok: true; items: SuspendedServiceEntry[]; tableReady: boolean }
  | { ok: false; status: number; code?: string; error: string };

export type PanelSuspendedServicesMutationResult =
  | { ok: true; items: SuspendedServiceEntry[] }
  | { ok: false; status: number; code?: string; error: string };

function normalizeSuspendedItemsPayload(raw: unknown): SuspendedServiceEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const obj = entry as Record<string, unknown>;
      const targetKey = typeof obj.targetKey === 'string' ? obj.targetKey : '';
      const targetType =
        obj.targetType === 'platform' || obj.targetType === 'route'
          ? obj.targetType
          : null;
      const displayPath =
        typeof obj.displayPath === 'string' ? obj.displayPath : '';
      const originalInput =
        typeof obj.originalInput === 'string' ? obj.originalInput : displayPath;
      const routeKind =
        typeof obj.routeKind === 'string' ? obj.routeKind : 'route';
      const createdAt =
        typeof obj.createdAt === 'string' ? obj.createdAt : null;
      if (!targetKey || !targetType || !displayPath) return null;
      return {
        targetKey,
        targetType,
        displayPath,
        originalInput,
        routeKind,
        createdAt,
      };
    })
    .filter((item): item is SuspendedServiceEntry => item !== null);
}

export async function fetchPanelSuspendedServicesRequest(input: {
  gateToken: string;
  vaultToken: string;
}): Promise<PanelSuspendedServicesReadResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl('/api/account/panel-gate/suspended-services'),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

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
            : 'No pudimos cargar los servicios suspendidos.',
      };
    }

    return {
      ok: true,
      items: normalizeSuspendedItemsPayload(json.items),
      tableReady: json.tableReady !== false,
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function addPanelSuspendedServiceRequest(input: {
  gateToken: string;
  vaultToken: string;
  url: string;
}): Promise<PanelSuspendedServicesMutationResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl('/api/account/panel-gate/suspended-services'),
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ url: input.url }),
        cache: 'no-store',
      },
    );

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
            : 'No pudimos suspender ese servicio.',
      };
    }

    return {
      ok: true,
      items: normalizeSuspendedItemsPayload(json.items),
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function removePanelSuspendedServiceRequest(input: {
  gateToken: string;
  vaultToken: string;
  targetKey: string;
}): Promise<PanelSuspendedServicesMutationResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl('/api/account/panel-gate/suspended-services'),
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          action: 'remove',
          targetKey: input.targetKey,
        }),
        cache: 'no-store',
      },
    );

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
            : 'No pudimos reactivar ese servicio.',
      };
    }

    return {
      ok: true,
      items: normalizeSuspendedItemsPayload(json.items),
    };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export type PanelVisionAgentId =
  | 'openrouter_1'
  | 'openrouter_2'
  | 'openrouter_3'
  | 'gemini'
  | 'cloudflare';

export interface PanelAiTestModelItem {
  id: PanelVisionAgentId;
  label: string;
  providerLabel: string;
  role: 'primary' | 'standby';
  model: string;
  configured: boolean;
}

export interface PanelAiTestUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number;
}

export interface PanelAiTestOutput {
  ok: boolean;
  agentId: PanelVisionAgentId;
  role: 'primary' | 'standby';
  model: string;
  provider?: string;
  durationMs: number;
  usage?: PanelAiTestUsage;
  rawJson?: unknown;
  rawText?: string;
  error?: string;
  status?: number;
}

export type PanelAiModelsReadResult =
  | { ok: true; models: PanelAiTestModelItem[] }
  | { ok: false; status: number; code?: string; error: string };

export type PanelAiTestRunResult =
  | { ok: true; result: PanelAiTestOutput }
  | { ok: false; status: number; code?: string; error: string };

const VALID_AI_AGENT_IDS = new Set<PanelVisionAgentId>([
  'openrouter_1',
  'openrouter_2',
  'openrouter_3',
  'gemini',
  'cloudflare',
]);

export async function fetchPanelAiModelsRequest(input: {
  gateToken: string;
  vaultToken: string;
}): Promise<PanelAiModelsReadResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl('/api/account/panel-gate/ai-models'),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          Accept: 'application/json',
        },
        cache: 'no-store',
      },
    );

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
            : 'No pudimos cargar la lista de modelos de IA.',
      };
    }

    const rawModels = Array.isArray(json.models) ? json.models : [];
    const models: PanelAiTestModelItem[] = rawModels
      .map((entry): PanelAiTestModelItem | null => {
        if (!entry || typeof entry !== 'object') return null;
        const obj = entry as Record<string, unknown>;
        const id = typeof obj.id === 'string' ? obj.id : '';
        if (!VALID_AI_AGENT_IDS.has(id as PanelVisionAgentId)) return null;
        const role = obj.role === 'standby' ? 'standby' : 'primary';
        return {
          id: id as PanelVisionAgentId,
          label: typeof obj.label === 'string' ? obj.label : id,
          providerLabel:
            typeof obj.providerLabel === 'string' ? obj.providerLabel : '',
          role,
          model: typeof obj.model === 'string' ? obj.model : '',
          configured: obj.configured === true,
        };
      })
      .filter((item): item is PanelAiTestModelItem => item !== null);

    return { ok: true, models };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function runPanelAiVisionTestRequest(input: {
  gateToken: string;
  vaultToken: string;
  agentId: PanelVisionAgentId;
  dataBase64: string;
  mimeType: string;
}): Promise<PanelAiTestRunResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(
      resolveApiUrl('/api/account/panel-gate/ai-test'),
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          agentId: input.agentId,
          dataBase64: input.dataBase64,
          mimeType: input.mimeType,
        }),
        cache: 'no-store',
      },
    );

    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true || !json.result) {
      return {
        ok: false,
        status: res.status,
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos ejecutar la prueba de IA.',
      };
    }

    const r = json.result as Record<string, unknown>;
    const rawId = typeof r.agentId === 'string' ? r.agentId : input.agentId;
    const agentId: PanelVisionAgentId = VALID_AI_AGENT_IDS.has(
      rawId as PanelVisionAgentId,
    )
      ? (rawId as PanelVisionAgentId)
      : input.agentId;

    const usageObj =
      r.usage && typeof r.usage === 'object'
        ? (r.usage as Record<string, unknown>)
        : null;
    const usage: PanelAiTestUsage | undefined = usageObj
      ? {
          promptTokens:
            typeof usageObj.promptTokens === 'number'
              ? usageObj.promptTokens
              : undefined,
          completionTokens:
            typeof usageObj.completionTokens === 'number'
              ? usageObj.completionTokens
              : undefined,
          totalTokens:
            typeof usageObj.totalTokens === 'number'
              ? usageObj.totalTokens
              : undefined,
          costUsd:
            typeof usageObj.costUsd === 'number' ? usageObj.costUsd : undefined,
        }
      : undefined;

    return {
      ok: true,
      result: {
        ok: r.ok === true,
        agentId,
        role: r.role === 'standby' ? 'standby' : 'primary',
        model: typeof r.model === 'string' ? r.model : '',
        provider: typeof r.provider === 'string' ? r.provider : undefined,
        durationMs: typeof r.durationMs === 'number' ? r.durationMs : 0,
        usage,
        rawJson: r.rawJson,
        rawText: typeof r.rawText === 'string' ? r.rawText : undefined,
        error: typeof r.error === 'string' ? r.error : undefined,
        status: typeof r.status === 'number' ? r.status : undefined,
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

export interface PanelFileBranchItem {
  id: string;
  filename: string;
  description: string;
  contentType: string;
  sizeBytes: number;
  updatedAt: string;
  sha256: string;
}

export type PanelFileBranchListResult =
  | { ok: true; files: PanelFileBranchItem[] }
  | { ok: false; status: number; code?: string; error: string };

export type PanelFileBranchDownloadResult =
  | { ok: true; filename: string }
  | { ok: false; status: number; code?: string; error: string };

export async function fetchPanelFileBranchRequest(input: {
  gateToken: string;
  vaultToken: string;
}): Promise<PanelFileBranchListResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/files'), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Panel-Gate-Token': input.gateToken,
        'X-Panel-Vault-Token': input.vaultToken,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true || !Array.isArray(json.files)) {
      return {
        ok: false,
        status: res.status,
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos cargar los archivos.',
      };
    }

    const files: PanelFileBranchItem[] = json.files
      .filter((item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && !Array.isArray(item)),
      )
      .map((item) => ({
        id: typeof item.id === 'string' ? item.id : '',
        filename: typeof item.filename === 'string' ? item.filename : '',
        description:
          typeof item.description === 'string' ? item.description : '',
        contentType:
          typeof item.contentType === 'string'
            ? item.contentType
            : 'application/octet-stream',
        sizeBytes: typeof item.sizeBytes === 'number' ? item.sizeBytes : 0,
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
        sha256: typeof item.sha256 === 'string' ? item.sha256 : '',
      }))
      .filter((item) => item.id && item.filename);

    return { ok: true, files };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

export async function downloadPanelFileBranchRequest(input: {
  gateToken: string;
  vaultToken: string;
  fileId: string;
  fallbackFilename: string;
}): Promise<PanelFileBranchDownloadResult> {
  const token = await getAccessToken();
  if (!token || !input.gateToken) {
    return {
      ok: false,
      status: 401,
      code: 'GATE_EXPIRED',
      error: 'Sesión expirada.',
    };
  }
  if (!input.vaultToken) {
    return {
      ok: false,
      status: 401,
      code: 'VAULT_EXPIRED',
      error: 'La verificación de 15 dígitos expiró.',
    };
  }

  try {
    const query = new URLSearchParams({ id: input.fileId }).toString();
    const res = await fetch(
      resolveApiUrl(`/api/account/panel-gate/files/download?${query}`),
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Panel-Gate-Token': input.gateToken,
          'X-Panel-Vault-Token': input.vaultToken,
        },
        cache: 'no-store',
      },
    );

    if (!res.ok) {
      const json = (await res.json().catch(() => null)) as Record<
        string,
        unknown
      > | null;
      return {
        ok: false,
        status: res.status,
        code: typeof json?.code === 'string' ? json.code : undefined,
        error:
          typeof json?.error === 'string' && json.error.trim()
            ? json.error.trim()
            : 'No pudimos descargar el archivo.',
      };
    }

    const blob = await res.blob();
    const disposition = res.headers.get('content-disposition') || '';
    const match = /filename="([^"]+)"/i.exec(disposition);
    const filename = match?.[1] || input.fallbackFilename;

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

    return { ok: true, filename };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'No pudimos conectar con el servidor.',
    };
  }
}

const RECOVERY_TOKEN_STORAGE_KEY = 'botvex_admin_recovery_token_v1';

export function readStoredPanelRecoveryToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(RECOVERY_TOKEN_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function storePanelRecoveryToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = token.trim();
    if (clean) {
      window.sessionStorage.setItem(RECOVERY_TOKEN_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function clearStoredPanelRecoveryToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RECOVERY_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export async function verifyPanelRecoveryRouteRequest(input: {
  pathname?: string;
  recoveryToken?: string;
}): Promise<{ ok: true; matched: boolean; recoveryToken?: string } | { ok: false; status: number }> {
  try {
    const res = await fetch(resolveApiUrl('/api/account/panel-gate/recovery'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...(input.pathname ? { pathname: input.pathname } : {}),
        ...(input.recoveryToken ? { recoveryToken: input.recoveryToken } : {}),
      }),
      cache: 'no-store',
    });

    const json = (await res.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!res.ok || !json || json.ok !== true) {
      return { ok: false, status: res.status };
    }

    return {
      ok: true,
      matched: json.matched === true,
      recoveryToken:
        typeof json.recoveryToken === 'string' ? json.recoveryToken : undefined,
    };
  } catch {
    return { ok: false, status: 0 };
  }
}

