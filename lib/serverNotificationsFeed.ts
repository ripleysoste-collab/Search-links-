import crypto from 'node:crypto';

export type ServerNotificationCategory =
  | 'image_edit_success'
  | 'image_edit_rejected'
  | 'image_edit_error'
  | 'traffic_first_request'
  | 'traffic_limit_hour'
  | 'traffic_limit_day'
  | 'traffic_limit_month'
  | 'traffic_quick_security'
  | 'traffic_burst_detected'
  | 'traffic_burst_persisted'
  | 'traffic_burst_stopped'
  | 'server_connected'
  | 'server_updated'
  | 'billing_plan_activated'
  | 'billing_downgrade_scheduled'
  | 'billing_cancel_scheduled'
  | 'billing_payment_failed'
  | 'billing_plan_expired'
  | 'billing_refund_requested'
  | 'billing_refund_processed';

export interface ServerNotificationMeta {
  serviceId?: string;
  serviceName?: string;
  serviceSlug?: string;
  productName?: string;
  reason?: string;
  decision?: string;
  limitValue?: number;
  cooldownSeconds?: number;
  serverHost?: string;
  syncedServices?: number;
  syncedProducts?: number;
  syncEventType?: 'manual' | 'resync' | 'service.created' | 'service.updated';
  jobId?: string;
  planTier?: string;
  previousPlanTier?: string;
  effectiveDate?: string;
  amountLabel?: string;
}

export interface EphemeralServerNotification {
  id: string;
  category: ServerNotificationCategory;
  createdAt: string;
  meta: ServerNotificationMeta;
}

interface BurstIncidentState {
  timer: NodeJS.Timeout | null;
  escalated: boolean;
  startedAt: number;
  userId: string;
  serviceId: string;
  serviceName?: string;
  serviceSlug?: string;
}

const MAX_USERS = 4000;
const MAX_PENDING_PER_USER = 80;
const EVENT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const BURST_QUIET_RESOLUTION_MS = 18_000;

const pendingFeedByUser = new Map<string, EphemeralServerNotification[]>();
const dedupeExpiryMap = new Map<string, number>();
const firstRequestNotifiedServices = new Set<string>();
const burstIncidentMap = new Map<string, BurstIncidentState>();

function pruneDedupeMap(now: number): void {
  if (dedupeExpiryMap.size <= 5000) return;
  for (const [key, expiresAt] of dedupeExpiryMap.entries()) {
    if (expiresAt <= now) {
      dedupeExpiryMap.delete(key);
    }
  }
}

function shouldSuppressByDedupe(
  userId: string,
  dedupeKey: string | undefined,
  cooldownMs: number,
): boolean {
  if (!dedupeKey) return false;
  const now = Date.now();
  pruneDedupeMap(now);
  const scopedKey = `${userId}:${dedupeKey}`;
  const existingExpiry = dedupeExpiryMap.get(scopedKey);
  if (existingExpiry && existingExpiry > now) {
    return true;
  }
  dedupeExpiryMap.set(scopedKey, now + Math.max(1000, cooldownMs));
  return false;
}

export function pushServerNotification(input: {
  userId?: string | null;
  category: ServerNotificationCategory;
  meta?: ServerNotificationMeta;
  dedupeKey?: string;
  dedupeCooldownMs?: number;
}): void {
  const userId = (input.userId || '').trim();
  if (!userId) return;

  if (
    input.dedupeKey &&
    shouldSuppressByDedupe(
      userId,
      input.dedupeKey,
      input.dedupeCooldownMs ?? 60_000,
    )
  ) {
    return;
  }

  if (pendingFeedByUser.size >= MAX_USERS && !pendingFeedByUser.has(userId)) {
    const oldestUser = pendingFeedByUser.keys().next().value;
    if (oldestUser) pendingFeedByUser.delete(oldestUser);
  }

  const now = Date.now();
  const cutoffIso = new Date(now - EVENT_TTL_MS).toISOString();
  const existingList = (pendingFeedByUser.get(userId) || []).filter(
    (item) => item.createdAt >= cutoffIso,
  );

  const event: EphemeralServerNotification = {
    id: `srvnotif_${crypto.randomUUID()}`,
    category: input.category,
    createdAt: new Date(now).toISOString(),
    meta: input.meta ? { ...input.meta } : {},
  };

  existingList.push(event);
  if (existingList.length > MAX_PENDING_PER_USER) {
    existingList.splice(0, existingList.length - MAX_PENDING_PER_USER);
  }
  pendingFeedByUser.set(userId, existingList);
}

export function pullServerNotifications(
  userId: string,
): EphemeralServerNotification[] {
  const cleanUser = userId.trim();
  if (!cleanUser) return [];
  const items = pendingFeedByUser.get(cleanUser);
  if (!items || items.length === 0) {
    return [];
  }
  pendingFeedByUser.delete(cleanUser);
  const cutoffIso = new Date(Date.now() - EVENT_TTL_MS).toISOString();
  return items.filter((item) => item.createdAt >= cutoffIso);
}

export function notifyServiceFirstApiRequestOnce(input: {
  userId?: string | null;
  serviceId: string;
  serviceName?: string;
  serviceSlug?: string;
}): void {
  const userId = (input.userId || '').trim();
  const serviceId = input.serviceId.trim();
  if (!userId || !serviceId) return;
  if (firstRequestNotifiedServices.has(serviceId)) return;
  if (firstRequestNotifiedServices.size >= 10_000) {
    const oldest = firstRequestNotifiedServices.values().next().value;
    if (oldest) firstRequestNotifiedServices.delete(oldest);
  }
  firstRequestNotifiedServices.add(serviceId);

  pushServerNotification({
    userId,
    category: 'traffic_first_request',
    dedupeKey: `first_request:${serviceId}`,
    dedupeCooldownMs: 365 * 24 * 60 * 60 * 1000,
    meta: {
      serviceId,
      serviceName: input.serviceName,
      serviceSlug: input.serviceSlug,
    },
  });
}

export function markServiceAlreadyHadRequests(serviceId: string): void {
  const clean = serviceId.trim();
  if (!clean) return;
  if (firstRequestNotifiedServices.size >= 10_000 && !firstRequestNotifiedServices.has(clean)) {
    const oldest = firstRequestNotifiedServices.values().next().value;
    if (oldest) firstRequestNotifiedServices.delete(oldest);
  }
  firstRequestNotifiedServices.add(clean);
}

export function reportAntiBurstDetected(input: {
  userId?: string | null;
  serviceId: string;
  serviceName?: string;
  serviceSlug?: string;
  decision: 'speed_pause' | 'identical_loop';
}): void {
  const userId = (input.userId || '').trim();
  const serviceId = input.serviceId.trim();
  if (!userId || !serviceId) return;

  const incidentKey = `${userId}:${serviceId}`;
  const existing = burstIncidentMap.get(incidentKey);
  if (existing?.timer) {
    clearTimeout(existing.timer);
  }

  pushServerNotification({
    userId,
    category: 'traffic_burst_detected',
    dedupeKey: `burst_detected:${serviceId}`,
    dedupeCooldownMs: 45_000,
    meta: {
      serviceId,
      serviceName: input.serviceName,
      serviceSlug: input.serviceSlug,
      decision: input.decision,
    },
  });

  const timer = setTimeout(() => {
    const current = burstIncidentMap.get(incidentKey);
    if (!current) return;
    burstIncidentMap.delete(incidentKey);
    if (!current.escalated) {
      pushServerNotification({
        userId: current.userId,
        category: 'traffic_burst_stopped',
        dedupeKey: `burst_stopped:${current.serviceId}`,
        dedupeCooldownMs: 35_000,
        meta: {
          serviceId: current.serviceId,
          serviceName: current.serviceName,
          serviceSlug: current.serviceSlug,
        },
      });
    }
  }, BURST_QUIET_RESOLUTION_MS);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  burstIncidentMap.set(incidentKey, {
    timer,
    escalated: existing?.escalated ?? false,
    startedAt: existing?.startedAt ?? Date.now(),
    userId,
    serviceId,
    serviceName: input.serviceName,
    serviceSlug: input.serviceSlug,
  });
}

export function reportAntiBurstPersisted(input: {
  userId?: string | null;
  serviceId: string;
  serviceName?: string;
  serviceSlug?: string;
  cooldownSeconds?: number;
}): void {
  const userId = (input.userId || '').trim();
  const serviceId = input.serviceId.trim();
  if (!userId || !serviceId) return;

  const incidentKey = `${userId}:${serviceId}`;
  const existing = burstIncidentMap.get(incidentKey);
  if (existing?.timer) {
    clearTimeout(existing.timer);
  }
  burstIncidentMap.set(incidentKey, {
    timer: null,
    escalated: true,
    startedAt: existing?.startedAt ?? Date.now(),
    userId,
    serviceId,
    serviceName: input.serviceName,
    serviceSlug: input.serviceSlug,
  });

  // Schedule post-cooldown cleanup so future separate incidents work cleanly
  const cleanupTimer = setTimeout(() => {
    burstIncidentMap.delete(incidentKey);
  }, ((input.cooldownSeconds ?? 30) + 10) * 1000);
  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  pushServerNotification({
    userId,
    category: 'traffic_burst_persisted',
    dedupeKey: `burst_persisted:${serviceId}`,
    dedupeCooldownMs: 45_000,
    meta: {
      serviceId,
      serviceName: input.serviceName,
      serviceSlug: input.serviceSlug,
      cooldownSeconds: input.cooldownSeconds ?? 30,
    },
  });
}

export function classifyTrafficRejectionMessage(
  errorText: string,
  status?: number,
):
  | 'minute'
  | 'hour'
  | 'day'
  | 'month'
  | 'burst_speed'
  | 'burst_loop'
  | 'burst_cooldown'
  | 'suspended'
  | 'quick_security'
  | 'other' {
  const lower = (errorText || '').toLowerCase();
  if (status === 503 || lower.includes('suspendid')) return 'suspended';
  if (lower.includes('enfriamiento')) return 'burst_cooldown';
  if (lower.includes('bucle de peticiones')) return 'burst_loop';
  if (lower.includes('anti-ráfagas') || lower.includes('anti-rafagas')) return 'burst_speed';
  if (lower.includes('límite mensual') || lower.includes('limite mensual')) return 'month';
  if (lower.includes('límite diario') || lower.includes('limite diario')) return 'day';
  if (lower.includes('límite por hora') || lower.includes('limite por hora')) return 'hour';
  if (lower.includes('límite por minuto') || lower.includes('limite por minuto')) return 'minute';
  if (lower.includes('seguridad rápida') || lower.includes('seguridad rapida')) {
    return 'quick_security';
  }
  return 'other';
}

export function pruneNotificationCaches(): void {
  const now = Date.now();
  for (const [key, expiresAt] of dedupeExpiryMap.entries()) {
    if (expiresAt <= now) {
      dedupeExpiryMap.delete(key);
    }
  }
  const cutoffIso = new Date(now - EVENT_TTL_MS).toISOString();
  for (const [userId, items] of pendingFeedByUser.entries()) {
    const fresh = items.filter((item) => item.createdAt >= cutoffIso);
    if (fresh.length === 0) {
      pendingFeedByUser.delete(userId);
    } else if (fresh.length !== items.length) {
      pendingFeedByUser.set(userId, fresh);
    }
  }
}

export type BillingNotificationCategory = Extract<
  ServerNotificationCategory,
  | 'billing_plan_activated'
  | 'billing_downgrade_scheduled'
  | 'billing_cancel_scheduled'
  | 'billing_payment_failed'
  | 'billing_plan_expired'
  | 'billing_refund_requested'
  | 'billing_refund_processed'
>;

export function pushBillingNotification(input: {
  userId?: string | null;
  category: BillingNotificationCategory;
  meta?: Pick<
    ServerNotificationMeta,
    'planTier' | 'previousPlanTier' | 'effectiveDate' | 'amountLabel' | 'reason'
  >;
  dedupeKey?: string;
  dedupeCooldownMs?: number;
}): void {
  const userId = (input.userId || '').trim();
  if (!userId) return;
  pushServerNotification({
    userId,
    category: input.category,
    meta: input.meta,
    dedupeKey: input.dedupeKey,
    dedupeCooldownMs: input.dedupeCooldownMs ?? 10 * 60_000,
  });
}
