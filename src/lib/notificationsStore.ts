import { useCallback, useEffect, useState } from 'react';
import {
  getLocalizedReleaseCopy,
  PLATFORM_RELEASES,
} from '../data/platformReleases';
import { resolveApiUrl } from './apiConfig';
import type { SupportedLocale, TranslationDictionary } from './i18n';
import {
  CUSTOMER_PAYMENTS_DOC_PATH,
  IMAGE_EDIT_DOC_PATH,
  PLANS_PATH,
  PRIVACY_POLICY_PATH,
  TRAFFIC_DOC_PATH,
} from './appRoutes';
import { getSupabaseAccessToken } from './supabaseClient';

export type NotificationCategory =
  | 'welcome'
  | 'service_created'
  | 'service_first'
  | 'service_rejected'
  | 'service_error'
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
  | 'billing_refund_processed'
  | 'platform_release';

export interface AppNotification {
  id: string;
  dedupeId?: string;
  category: NotificationCategory;
  emoji: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  pinnedUnread?: boolean;
  pinnedAt?: number;
  actionRoute?: string;
}

export interface ServerFeedItem {
  id: string;
  category: Exclude<NotificationCategory, 'welcome' | 'platform_release'>;
  createdAt: string | number;
  dedupeKey?: string;
  meta: {
    serviceId?: string;
    serviceName?: string;
    serviceSlug?: string;
    productName?: string;
    reason?: string;
    limitValue?: number;
    cooldownSeconds?: number;
    syncedServices?: number;
    syncedProducts?: number;
    syncedServicesCount?: number;
    syncedProductsCount?: number;
    planTier?: string;
    previousPlanTier?: string;
    effectiveDate?: string;
    amountLabel?: string;
  };
}

export const NOTIFICATIONS_UPDATED_EVENT = 'searchlink:notifications-updated';

const MAX_STORED_NOTIFICATIONS = 120;
const MAX_TRACKED_JOB_IDS = 80;

function notificationsStorageKey(userId: string): string {
  return `searchlink_notifications_${userId}`;
}

function welcomeSentStorageKey(userId: string): string {
  return `searchlink_notif_welcome_${userId}`;
}

function releasesSeenStorageKey(userId: string): string {
  return `searchlink_notif_releases_${userId}`;
}

function handledJobsStorageKey(userId: string): string {
  return `searchlink_notif_jobs_${userId}`;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function sortNotifications(items: AppNotification[]): AppNotification[] {
  return [...items].sort((a, b) => {
    const aPinned = Boolean(a.pinnedUnread && !a.read);
    const bPinned = Boolean(b.pinnedUnread && !b.read);
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    if (aPinned && bPinned) {
      return (b.pinnedAt ?? b.createdAt) - (a.pinnedAt ?? a.createdAt);
    }
    return b.createdAt - a.createdAt;
  });
}

function emitNotificationsUpdated(userId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(NOTIFICATIONS_UPDATED_EVENT, { detail: { userId } }),
  );
}

export function loadNotifications(userId: string | null | undefined): AppNotification[] {
  if (!userId || !isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(notificationsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed.filter(
      (item): item is AppNotification =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as AppNotification).id === 'string' &&
        typeof (item as AppNotification).title === 'string' &&
        typeof (item as AppNotification).body === 'string',
    );
    return sortNotifications(cleaned);
  } catch {
    return [];
  }
}

function saveNotifications(userId: string, items: AppNotification[]): AppNotification[] {
  const sorted = sortNotifications(items).slice(0, MAX_STORED_NOTIFICATIONS);
  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        notificationsStorageKey(userId),
        JSON.stringify(sorted),
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  emitNotificationsUpdated(userId);
  return sorted;
}

export function addNotification(
  userId: string | null | undefined,
  input: Omit<AppNotification, 'id' | 'createdAt' | 'read'> & {
    id?: string;
    createdAt?: number;
    read?: boolean;
  },
): AppNotification[] {
  if (!userId || !isBrowser()) return [];
  const current = loadNotifications(userId);

  if (
    input.dedupeId &&
    current.some((existing) => existing.dedupeId === input.dedupeId)
  ) {
    return current;
  }

  const nextItem: AppNotification = {
    id:
      input.id ??
      `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    dedupeId: input.dedupeId,
    category: input.category,
    emoji: input.emoji,
    title: input.title,
    body: input.body,
    createdAt: input.createdAt ?? Date.now(),
    read: input.read ?? false,
    pinnedUnread: input.read ? false : input.pinnedUnread,
    pinnedAt: input.read ? undefined : input.pinnedAt,
    actionRoute: input.actionRoute,
  };

  // New arrivals are inserted unpinned, so sortNotifications keeps any pinnedUnread items above at #1.
  return saveNotifications(userId, [nextItem, ...current]);
}

export function markNotificationAsRead(
  userId: string | null | undefined,
  notificationId: string,
): AppNotification[] {
  if (!userId || !isBrowser()) return [];
  const current = loadNotifications(userId);
  let changed = false;
  const updated = current.map((item) => {
    if (item.id !== notificationId) return item;
    if (item.read && !item.pinnedUnread) return item;
    changed = true;
    return {
      ...item,
      read: true,
      pinnedUnread: false,
      pinnedAt: undefined,
    };
  });
  return changed ? saveNotifications(userId, updated) : current;
}

export function markNotificationAsUnreadAndPin(
  userId: string | null | undefined,
  notificationId: string,
): AppNotification[] {
  if (!userId || !isBrowser()) return [];
  const current = loadNotifications(userId);
  const targetExists = current.some((item) => item.id === notificationId);
  if (!targetExists) return current;

  const pinTimestamp = Date.now();
  const updated = current.map((item) => {
    if (item.id !== notificationId) return item;
    return {
      ...item,
      read: false,
      pinnedUnread: true,
      pinnedAt: pinTimestamp,
    };
  });
  return saveNotifications(userId, updated);
}

export function deleteNotification(
  userId: string | null | undefined,
  notificationId: string,
): AppNotification[] {
  if (!userId || !isBrowser()) return [];
  const current = loadNotifications(userId);
  const filtered = current.filter((item) => item.id !== notificationId);
  if (filtered.length === current.length) return current;
  return saveNotifications(userId, filtered);
}

export function ensureWelcomeNotification(
  userId: string | null | undefined,
  t: TranslationDictionary,
): void {
  if (!userId || !isBrowser()) return;
  try {
    if (window.localStorage.getItem(welcomeSentStorageKey(userId)) === '1') {
      return;
    }
    window.localStorage.setItem(welcomeSentStorageKey(userId), '1');
  } catch {
    return;
  }

  addNotification(userId, {
    dedupeId: `welcome:${userId}`,
    category: 'welcome',
    emoji: '👋',
    title: t.notifications.welcomeTitle,
    body: t.notifications.welcomeBody,
    actionRoute: PRIVACY_POLICY_PATH,
  });
}

export function syncPlatformReleaseNotifications(
  userId: string | null | undefined,
  locale: SupportedLocale,
): void {
  if (!userId || !isBrowser()) return;
  try {
    const rawSeen = window.localStorage.getItem(releasesSeenStorageKey(userId));
    const hasExistingHistory = rawSeen !== null;
    const seenIds = new Set<string>(
      hasExistingHistory ? (JSON.parse(rawSeen) as string[]) : [],
    );

    const unseen = PLATFORM_RELEASES.filter((rel) => !seenIds.has(rel.id));
    if (unseen.length === 0) return;

    const currentNotifications = loadNotifications(userId);
    const toAdd: AppNotification[] = [];

    unseen.forEach((rel, index) => {
      seenIds.add(rel.id);
      const copy = getLocalizedReleaseCopy(rel, locale);
      const isLatestInInitialSeed =
        !hasExistingHistory && index === unseen.length - 1;
      const shouldStartUnread = hasExistingHistory || isLatestInInitialSeed;

      if (
        !currentNotifications.some(
          (existing) => existing.dedupeId === `release:${rel.id}`,
        )
      ) {
        toAdd.push({
          id: `rel-${rel.id}-${Date.now()}-${index}`,
          dedupeId: `release:${rel.id}`,
          category: 'platform_release',
          emoji: rel.emoji,
          title: copy.title,
          body: copy.body,
          createdAt: rel.publishedAt,
          read: !shouldStartUnread,
          actionRoute: rel.actionRoute,
        });
      }
    });

    window.localStorage.setItem(
      releasesSeenStorageKey(userId),
      JSON.stringify(Array.from(seenIds)),
    );

    if (toAdd.length > 0) {
      saveNotifications(userId, [...toAdd.reverse(), ...currentNotifications]);
    }
  } catch {
    // Ignore storage errors
  }
}

export function hasHandledJobNotification(userId: string, jobId: string): boolean {
  if (!userId || !jobId || !isBrowser()) return false;
  try {
    const raw = window.localStorage.getItem(handledJobsStorageKey(userId));
    if (!raw) return false;
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) && list.includes(jobId);
  } catch {
    return false;
  }
}

export function markHandledJobNotification(userId: string, jobId: string): void {
  if (!userId || !jobId || !isBrowser()) return;
  try {
    const raw = window.localStorage.getItem(handledJobsStorageKey(userId));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === 'string')
      : [];
    if (list.includes(jobId)) return;
    const next = [jobId, ...list].slice(0, MAX_TRACKED_JOB_IDS);
    window.localStorage.setItem(handledJobsStorageKey(userId), JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

function parseServerTimestamp(value: string | number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : Date.now();
}

function formatBillingTierLabel(
  tier: string | undefined,
  freeLabel: string,
): string {
  switch ((tier || '').trim().toLowerCase()) {
    case 'plus':
      return 'Plus';
    case 'plus_max':
    case 'plusmax':
    case 'plus+':
      return 'Plus+';
    case 'pro':
      return 'Pro';
    case 'pro_max':
    case 'promax':
    case 'pro+':
      return 'Pro+';
    case 'free':
    default:
      return freeLabel;
  }
}

function formatBillingEffectiveDate(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return undefined;
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
      new Date(parsed),
    );
  } catch {
    return trimmed.slice(0, 10);
  }
}

function formatServerFeedItem(
  item: ServerFeedItem,
  t: TranslationDictionary,
): Omit<AppNotification, 'id' | 'read'> {
  const srv = item.meta.serviceName?.trim() || t.notifications.defaultServiceName;
  const prod = item.meta.productName?.trim() || t.common.productFallback;
  const timestampMs = parseServerTimestamp(item.createdAt);
  const syncedServices =
    item.meta.syncedServices ?? item.meta.syncedServicesCount ?? 0;
  const syncedProducts =
    item.meta.syncedProducts ?? item.meta.syncedProductsCount ?? 0;
  const n = t.notifications;
  const planName = formatBillingTierLabel(item.meta.planTier, n.freePlanLabel);
  const previousPlanName = item.meta.previousPlanTier
    ? formatBillingTierLabel(item.meta.previousPlanTier, n.freePlanLabel)
    : undefined;
  const effectiveDate = formatBillingEffectiveDate(item.meta.effectiveDate);

  switch (item.category) {
    case 'image_edit_success':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '✅',
        title: n.imageEditSuccessTitle(prod),
        body: n.imageEditSuccessBody(prod, srv),
        createdAt: timestampMs,
        actionRoute: IMAGE_EDIT_DOC_PATH,
      };
    case 'image_edit_rejected':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '⚠️',
        title: n.imageEditRejectedTitle(prod),
        body: n.imageEditRejectedBody(prod, item.meta.reason || ''),
        createdAt: timestampMs,
        actionRoute: IMAGE_EDIT_DOC_PATH,
      };
    case 'image_edit_error':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🛠️',
        title: n.imageEditErrorTitle(prod),
        body: n.imageEditErrorBody(prod),
        createdAt: timestampMs,
      };
    case 'traffic_first_request':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🚀',
        title: n.trafficFirstRequestTitle(srv),
        body: n.trafficFirstRequestBody(srv),
        createdAt: timestampMs,
      };
    case 'traffic_limit_hour':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '⏳',
        title: n.trafficLimitHourTitle(srv),
        body: n.trafficLimitHourBody(srv, item.meta.limitValue),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'traffic_limit_day':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '📅',
        title: n.trafficLimitDayTitle(srv),
        body: n.trafficLimitDayBody(srv, item.meta.limitValue),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'traffic_limit_month':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '📊',
        title: n.trafficLimitMonthTitle(srv),
        body: n.trafficLimitMonthBody(srv, item.meta.limitValue),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'traffic_quick_security':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🔐',
        title: n.trafficQuickSecurityTitle(srv),
        body: n.trafficQuickSecurityBody(srv),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'traffic_burst_detected':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🛡️',
        title: n.trafficBurstDetectedTitle(srv),
        body: n.trafficBurstDetectedBody(srv),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'traffic_burst_persisted':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '⛔',
        title: n.trafficBurstPersistedTitle(srv),
        body: n.trafficBurstPersistedBody(srv, item.meta.cooldownSeconds ?? 30),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'traffic_burst_stopped':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '✅',
        title: n.trafficBurstStoppedTitle(srv),
        body: n.trafficBurstStoppedBody(srv),
        createdAt: timestampMs,
        actionRoute: TRAFFIC_DOC_PATH,
      };
    case 'server_connected':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🔗',
        title: n.serverConnectedTitle,
        body: n.serverConnectedBody(syncedServices, syncedProducts),
        createdAt: timestampMs,
      };
    case 'server_updated':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🔄',
        title: n.serverUpdatedTitle,
        body: n.serverUpdatedBody(
          item.meta.serviceName,
          syncedServices,
          syncedProducts,
        ),
        createdAt: timestampMs,
      };
    case 'billing_plan_activated':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '💳',
        title: n.billingPlanActivatedTitle(planName),
        body: n.billingPlanActivatedBody(planName, previousPlanName),
        createdAt: timestampMs,
        actionRoute: PLANS_PATH,
      };
    case 'billing_downgrade_scheduled':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🗓️',
        title: n.billingDowngradeScheduledTitle(planName),
        body: n.billingDowngradeScheduledBody(
          previousPlanName || planName,
          planName,
          effectiveDate,
        ),
        createdAt: timestampMs,
        actionRoute: PLANS_PATH,
      };
    case 'billing_cancel_scheduled':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '⏸️',
        title: n.billingCancelScheduledTitle,
        body: n.billingCancelScheduledBody(planName, effectiveDate),
        createdAt: timestampMs,
        actionRoute: PLANS_PATH,
      };
    case 'billing_payment_failed':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '⚠️',
        title: n.billingPaymentFailedTitle,
        body: n.billingPaymentFailedBody(planName, effectiveDate),
        createdAt: timestampMs,
        actionRoute: PLANS_PATH,
      };
    case 'billing_plan_expired':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🛡️',
        title: n.billingPlanExpiredTitle,
        body: n.billingPlanExpiredBody(previousPlanName),
        createdAt: timestampMs,
        actionRoute: CUSTOMER_PAYMENTS_DOC_PATH,
      };
    case 'billing_refund_requested':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '⏳',
        title: n.billingRefundRequestedTitle,
        body: n.billingRefundRequestedBody(previousPlanName),
        createdAt: timestampMs,
        actionRoute: CUSTOMER_PAYMENTS_DOC_PATH,
      };
    case 'billing_refund_processed':
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '↩️',
        title: n.billingRefundProcessedTitle,
        body: n.billingRefundProcessedBody(previousPlanName),
        createdAt: timestampMs,
        actionRoute: CUSTOMER_PAYMENTS_DOC_PATH,
      };
    default:
      return {
        dedupeId: `srv:${item.id}`,
        category: item.category,
        emoji: '🔔',
        title: srv,
        body: item.meta.reason || '',
        createdAt: timestampMs,
      };
  }
}

export async function pullAndIngestServerNotifications(
  userId: string | null | undefined,
  t: TranslationDictionary,
): Promise<number> {
  if (!userId || !isBrowser()) return 0;
  try {
    const token = await getSupabaseAccessToken();
    if (!token) return 0;

    const response = await fetch(resolveApiUrl('/api/notifications/pull'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: '{}',
    });
    if (!response.ok) return 0;

    const data = (await response.json()) as {
      ok?: boolean;
      items?: ServerFeedItem[];
      notifications?: ServerFeedItem[];
    };
    const items = Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.notifications)
        ? data.notifications
        : [];
    if (items.length === 0) return 0;

    let current = loadNotifications(userId);
    const existingDedupe = new Set(
      current.map((n) => n.dedupeId).filter((d): d is string => Boolean(d)),
    );
    const incoming: AppNotification[] = [];

    for (const rawItem of items) {
      const dedupeKey = `srv:${rawItem.id}`;
      if (existingDedupe.has(dedupeKey)) continue;
      existingDedupe.add(dedupeKey);

      const formatted = formatServerFeedItem(rawItem, t);
      incoming.push({
        id: `srv-${rawItem.id}`,
        read: false,
        ...formatted,
      });
    }

    if (incoming.length > 0) {
      current = saveNotifications(userId, [...incoming.reverse(), ...current]);
    }
    return incoming.length;
  } catch {
    return 0;
  }
}

export function useNotifications(userId: string | null | undefined) {
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadNotifications(userId),
  );

  const refresh = useCallback(() => {
    setNotifications(loadNotifications(userId));
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ userId?: string }>).detail;
      if (!userId || (detail?.userId && detail.userId !== userId)) return;
      refresh();
    };

    const handleStorage = (event: StorageEvent) => {
      if (!userId) return;
      if (event.key === null || event.key === notificationsStorageKey(userId)) {
        refresh();
      }
    };

    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, [userId, refresh]);

  const unreadCount = notifications.reduce(
    (count, item) => (item.read ? count : count + 1),
    0,
  );

  const markAsRead = useCallback(
    (id: string) => {
      if (!userId) return;
      setNotifications(markNotificationAsRead(userId, id));
    },
    [userId],
  );

  const markAsUnreadAndPin = useCallback(
    (id: string) => {
      if (!userId) return;
      setNotifications(markNotificationAsUnreadAndPin(userId, id));
    },
    [userId],
  );

  const deleteItem = useCallback(
    (id: string) => {
      if (!userId) return;
      setNotifications(deleteNotification(userId, id));
    },
    [userId],
  );

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAsUnreadAndPin,
    deleteItem,
  };
}
