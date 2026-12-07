import { useCallback, useState } from 'react';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NOTIFICATIONS_UPDATED_EVENT } from '../../components/common/NotificationBell';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { staffService } from '../../services/staffService';
import { formatRelativeTime } from '../../utils/formatters';

export function StaffNotificationsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const fetcher = useCallback(() => staffService.getNotifications(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  const notifications = data?.notifications ?? [];
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string, link?: string) => {
    try {
      await staffService.markNotificationRead(id);
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
      await refetch();
      if (link) navigate(link);
    } catch (err) {
      showToast({
        title: 'Unable to update notification',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleMarkAll = async () => {
    setBusy(true);
    try {
      await staffService.markAllNotificationsRead();
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
      showToast({ title: 'All notifications marked as read', variant: 'info' });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to mark notifications read',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <ErrorState title="Unable to load Notifications" message={error} onRetry={refetch} />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Notifications"
        subtitle="Task assignments, priority updates, warden revisions & completion sign-offs"
        breadcrumbs={[
          { label: 'Staff Portal', to: '/staff/dashboard' },
          { label: 'Notifications' },
        ]}
        actions={
          unreadCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              isLoading={busy}
              leftIcon={<CheckCheck className="h-4 w-4" />}
              onClick={handleMarkAll}
            >
              Mark All Read ({unreadCount})
            </Button>
          )
        }
      />

      {notifications.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title="No Notifications"
            description="You have no operational notifications at the moment."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
                !n.read ? 'border-emerald-300 bg-emerald-50/30' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">{n.title}</span>
                  {!n.read && <Badge variant="emerald">Unread</Badge>}
                  <span className="text-xs text-slate-400">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Button
                    size="sm"
                    variant="outline"
                    rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    onClick={() => handleMarkRead(n.id, n.link)}
                  >
                    Open Task
                  </Button>
                )}
                {!n.read && !n.link && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleMarkRead(n.id)}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
