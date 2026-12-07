import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import { serviceDataService } from '../../services/serviceDataService';
import { NotificationItem } from '../../types/services';
import { formatRelativeTime } from '../../utils/formatters';

export const NOTIFICATIONS_UPDATED_EVENT = 'vitstay:notifications-updated';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await serviceDataService.getNotifications();
      setNotifications(res.notifications);
    } catch {
      // Silent fail in header bell
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    const handleSync = () => {
      void loadNotifications();
    };
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleSync);
  }, [loadNotifications]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    try {
      await serviceDataService.markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      showToast({
        variant: 'error',
        title: 'Failed to update notification',
      });
    }
  };

  const handleNotificationClick = async (notif: NotificationItem) => {
    if (!notif.read) {
      await handleMarkRead(notif.id);
    }
    if (notif.link) {
      setOpen(false);
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const res = await serviceDataService.markAllNotificationsRead();
      setNotifications(res.notifications);
      showToast({
        variant: 'success',
        title: 'All notifications marked as read',
      });
    } catch {
      showToast({
        variant: 'error',
        title: 'Could not mark all notifications as read',
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-semibold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-40 sm:inset-x-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
              <p className="text-xs text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 disabled:opacity-50"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                Refresh
              </button>
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {loading && notifications.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No notifications yet.</div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`flex items-start justify-between gap-3 px-4 py-3 ${
                    notif.read ? 'bg-white' : 'bg-indigo-50/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {notif.link ? (
                      <button
                        type="button"
                        onClick={() => void handleNotificationClick(notif)}
                        className="group w-full text-left"
                      >
                        <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700 inline-flex items-center gap-1">
                          <span>{notif.title}</span>
                          <ExternalLink className="h-3 w-3 opacity-60 shrink-0" />
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatRelativeTime(notif.createdAt)}
                        </p>
                      </button>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-slate-900">{notif.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{notif.message}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatRelativeTime(notif.createdAt)}
                        </p>
                      </>
                    )}
                  </div>
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(notif.id)}
                      title="Mark as read"
                      className="shrink-0 rounded-md p-1 text-indigo-600 hover:bg-indigo-100"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
