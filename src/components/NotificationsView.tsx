import { useEffect, useRef, useState } from 'react';
import { MoreVertical, Trash2, Mail } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import {
  useNotifications,
  type AppNotification,
} from '../lib/notificationsStore';

interface NotificationsViewProps {
  userId: string;
  variant: 'desktop' | 'mobile';
  selectedId: string | null;
  onSelectNotification: (notificationId: string | null) => void;
  onOpenActionRoute?: (path: string) => void;
}

function formatNotificationTimestamp(
  timestamp: number,
  locale: 'es' | 'en' | 'pt',
  style: 'short' | 'full',
): string {
  try {
    const intlLocale =
      locale === 'en' ? 'en-US' : locale === 'pt' ? 'pt-BR' : 'es-ES';
    if (style === 'full') {
      return new Intl.DateTimeFormat(intlLocale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(timestamp));
    }

    const now = new Date();
    const target = new Date(timestamp);
    const sameDay =
      now.getFullYear() === target.getFullYear() &&
      now.getMonth() === target.getMonth() &&
      now.getDate() === target.getDate();

    if (sameDay) {
      return new Intl.DateTimeFormat(intlLocale, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(target);
    }

    return new Intl.DateTimeFormat(intlLocale, {
      day: '2-digit',
      month: 'short',
    }).format(target);
  } catch {
    return '';
  }
}

export function NotificationsView({
  userId,
  variant,
  selectedId,
  onSelectNotification,
  onOpenActionRoute,
}: NotificationsViewProps) {
  const { t, locale } = useI18n();
  const {
    notifications,
    markAsRead,
    markAsUnreadAndPin,
    deleteItem,
  } = useNotifications(userId);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedNotification: AppNotification | null = selectedId
    ? notifications.find((item) => item.id === selectedId) ?? null
    : null;

  useEffect(() => {
    if (selectedId && !selectedNotification) {
      onSelectNotification(null);
    }
  }, [selectedId, selectedNotification, onSelectNotification]);

  useEffect(() => {
    if (!openMenuId) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-notif-menu]')) return;
      setOpenMenuId(null);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenuId(null);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  const handleOpenItem = (item: AppNotification) => {
    setOpenMenuId(null);
    if (!item.read) {
      markAsRead(item.id);
    }
    onSelectNotification(item.id);
  };

  if (selectedNotification) {
    const padClass =
      variant === 'desktop'
        ? 'px-8 xl:px-10 py-8'
        : 'px-6 py-7 pb-[max(2rem,env(safe-area-inset-bottom))]';

    return (
      <div
        ref={containerRef}
        className={`flex-1 min-h-0 overflow-y-auto bg-white ${padClass}`}
      >
        <div className="w-full max-w-[520px] mx-auto">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="text-3xl leading-none shrink-0 mt-0.5 select-none"
            >
              {selectedNotification.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[1.15rem] sm:text-[1.3rem] font-bold tracking-[-0.02em] text-slate-950 leading-snug">
                {selectedNotification.title}
              </h2>
              <p className="text-xs text-slate-400 tabular-nums mt-1.5">
                {formatNotificationTimestamp(
                  selectedNotification.createdAt,
                  locale,
                  'full',
                )}
              </p>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-900/[0.08]">
            <p className="text-[14.5px] text-slate-700 leading-[1.68] whitespace-pre-line">
              {selectedNotification.body}
            </p>

            {selectedNotification.actionRoute && onOpenActionRoute && (
              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onOpenActionRoute(selectedNotification.actionRoute!)}
                  className="min-h-[44px] inline-flex items-center justify-center rounded-full px-6 py-2.5 text-[14px] font-semibold leading-none bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600"
                >
                  {t.notifications.viewRelatedLink}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isDesktop = variant === 'desktop';

  if (notifications.length === 0) {
    return (
      <div
        className={
          isDesktop
            ? 'relative z-10 flex-1 overflow-y-auto px-8 xl:px-10 pb-8 flex flex-col justify-between'
            : 'relative z-10 flex-1 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-center'
        }
      >
        <div
          className={
            isDesktop
              ? 'w-full max-w-[460px] mx-auto pt-[clamp(235px,36dvh,335px)] text-center'
              : 'w-full max-w-[420px] mx-auto pt-[32dvh] sm:pt-[34dvh] text-center'
          }
        >
          <p className="text-[16px] font-semibold tracking-tight text-slate-950">
            {t.notifications.emptyTitle}
          </p>
          <p className="text-[13.5px] text-slate-500 mt-2 max-w-[320px] mx-auto leading-relaxed">
            {t.notifications.emptyDesc}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={
        isDesktop
          ? 'relative z-10 flex-1 min-h-0 overflow-y-auto px-8 xl:px-10 pb-8'
          : 'relative z-10 flex-1 w-full max-w-[460px] mx-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]'
      }
    >
      <div
        className={
          isDesktop
            ? 'w-full max-w-[520px] mx-auto pt-[clamp(220px,34dvh,315px)]'
            : 'pt-[31dvh] sm:pt-[33dvh]'
        }
      >
        <div className="divide-y divide-slate-900/[0.08] border-y border-slate-900/[0.08] bg-white/90 backdrop-blur-[2px]">
          {notifications.map((item, idx) => {
            const isMenuOpen = openMenuId === item.id;
            const openUpward =
              notifications.length >= 4 && idx >= notifications.length - 2;
            const isUnread = !item.read;

            return (
              <div
                key={item.id}
                className={`relative flex items-center gap-2 transition-colors duration-150 ${
                  isUnread
                    ? 'bg-blue-50/45 hover:bg-blue-50/70'
                    : 'hover:bg-slate-900/[0.025]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleOpenItem(item)}
                  className={`flex-1 min-w-0 flex items-start gap-3.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600/60 pr-1 ${
                    isDesktop
                      ? 'min-h-[60px] py-3.5 px-1.5'
                      : 'min-h-[64px] py-3.5 px-1'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="text-[19px] leading-none shrink-0 mt-0.5 select-none"
                  >
                    {item.emoji}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`truncate tracking-tight ${
                            isDesktop ? 'text-[14.5px]' : 'text-[15px]'
                          } ${
                            isUnread
                              ? 'font-semibold text-slate-950'
                              : 'font-medium text-slate-700'
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>

                      <span className="text-[11.5px] text-slate-400 tabular-nums shrink-0">
                        {formatNotificationTimestamp(
                          item.createdAt,
                          locale,
                          'short',
                        )}
                      </span>
                    </div>

                    <p className="text-[12.5px] text-slate-500 truncate mt-0.5 leading-snug">
                      {item.body}
                    </p>
                  </div>
                </button>

                <div data-notif-menu className="relative shrink-0 pr-0.5">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    aria-label={t.notifications.itemMenuAria}
                    onClick={(event) => {
                      event.stopPropagation();
                      setOpenMenuId((prev) =>
                        prev === item.id ? null : item.id,
                      );
                    }}
                    className={`${
                      isDesktop ? 'w-9 h-9' : 'w-11 h-11'
                    } rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100/90 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400`}
                  >
                    <MoreVertical className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {isMenuOpen && (
                    <div
                      role="menu"
                      className={`absolute right-0 ${
                        openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
                      } z-30 w-52 rounded-2xl bg-white border border-slate-200/90 shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] py-1.5 overflow-hidden`}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(event) => {
                          event.stopPropagation();
                          markAsUnreadAndPin(item.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-100/80 hover:text-slate-950 transition-colors cursor-pointer"
                      >
                        <Mail
                          className="w-3.5 h-3.5 text-blue-600 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t.notifications.markUnread}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteItem(item.id);
                          setOpenMenuId(null);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-xs font-medium text-rose-600 hover:bg-rose-50/80 transition-colors cursor-pointer"
                      >
                        <Trash2
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t.notifications.deleteItem}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
