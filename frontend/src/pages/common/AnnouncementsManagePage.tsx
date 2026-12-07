import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Pin, PlusCircle, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { hostelService } from '../../services/hostelService';
import { serviceDataService } from '../../services/serviceDataService';
import { Announcement } from '../../types/services';
import { formatRelativeTime } from '../../utils/formatters';

interface AnnouncementsManagePageProps {
  portalLabel: string;
  dashboardPath: string;
  isAdmin: boolean;
}

export function AnnouncementsManagePage({
  portalLabel,
  dashboardPath,
  isAdmin,
}: AnnouncementsManagePageProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState(() => searchParams.get('q') || '');

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setSearch(q);
    }
  }, [searchParams]);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [annCategory, setAnnCategory] = useState<Announcement['category']>('General');
  const [priority, setPriority] = useState<Announcement['priority']>('normal');
  const [targetHostelId, setTargetHostelId] = useState(
    isAdmin ? 'all' : user?.assignedHostelIds?.[0] || ''
  );
  const [pinned, setPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetcher = useCallback(async () => {
    const [annRes, hostelsRes] = await Promise.all([
      serviceDataService.getAnnouncements({ category, q: search }),
      hostelService.getHostels(),
    ]);
    return { announcements: annRes.announcements, hostels: hostelsRes.hostels };
  }, [category, search]);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await serviceDataService.createAnnouncement({
        title,
        content,
        category: annCategory,
        priority,
        targetHostelId: isAdmin ? targetHostelId : user?.assignedHostelIds?.[0],
        pinned,
      });
      showToast({ title: 'Announcement published and residents notified', variant: 'success' });
      setCreateOpen(false);
      setTitle('');
      setContent('');
      setPinned(false);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to publish announcement',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (ann: Announcement) => {
    try {
      await serviceDataService.togglePinAnnouncement(ann.id);
      showToast({
        title: ann.pinned ? 'Announcement unpinned' : 'Announcement pinned to top',
        variant: 'info',
      });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await serviceDataService.deleteAnnouncement(deleteTarget.id);
      showToast({ title: 'Announcement removed', variant: 'info' });
      setDeleteTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !data) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState title="Unable to load Announcements" message={error || 'Error'} onRetry={refetch} />
    );
  }

  const { announcements, hostels } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements & Notices"
        subtitle={
          isAdmin
            ? 'Publish campus-wide or hostel-specific notices across all blocks'
            : 'Publish and manage announcements scoped to your assigned hostel'
        }
        breadcrumbs={[
          { label: portalLabel, to: dashboardPath },
          { label: 'Announcements' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Publish Announcement
          </Button>
        }
      />

      <Card padding="sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="md:col-span-2">
            <SearchInput
              placeholder="Search notices by title, content, author..."
              value={search}
              onChange={setSearch}
            />
          </div>
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              { value: 'General', label: 'General' },
              { value: 'Maintenance', label: 'Maintenance' },
              { value: 'Mess', label: 'Mess' },
              { value: 'Security', label: 'Security' },
              { value: 'Events', label: 'Events' },
            ]}
          />
        </div>
      </Card>

      {announcements.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Megaphone className="h-6 w-6" />}
            title="No Announcements Found"
            description="Publish a notice or adjust your category filter."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => {
            const canManage =
              isAdmin ||
              (ann.targetHostelId !== 'all' &&
                (user?.assignedHostelIds ?? []).includes(ann.targetHostelId));
            return (
              <Card key={ann.id} className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {ann.pinned && <Badge variant="indigo">Pinned</Badge>}
                      <Badge variant="slate">{ann.category}</Badge>
                      <StatusBadge status={ann.priority} />
                      <Badge variant="sky">{ann.targetHostelName}</Badge>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{ann.title}</h3>
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatRelativeTime(ann.publishedAt)}
                  </span>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{ann.content}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  <span>
                    Published by <strong className="text-slate-700">{ann.authorName}</strong> (
                    {ann.authorRole})
                  </span>
                  {canManage && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Pin className="h-3.5 w-3.5" />}
                        onClick={() => handleTogglePin(ann)}
                      >
                        {ann.pinned ? 'Unpin' : 'Pin'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
                        onClick={() => setDeleteTarget(ann)}
                      >
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Publish Hostel Announcement"
        maxWidth="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="publish-ann-form" isLoading={submitting}>
              Publish Notice
            </Button>
          </div>
        }
      >
        <form id="publish-ann-form" onSubmit={handlePublish} className="space-y-4">
          <div>
            <label htmlFor="ann-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Title *
            </label>
            <Input
              id="ann-title"
              required
              minLength={4}
              placeholder="e.g., Scheduled Water Tank Cleaning on Saturday"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ann-category" className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <Select
                id="ann-category"
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value as Announcement['category'])}
                options={[
                  { value: 'General', label: 'General' },
                  { value: 'Maintenance', label: 'Maintenance' },
                  { value: 'Mess', label: 'Mess' },
                  { value: 'Security', label: 'Security' },
                  { value: 'Events', label: 'Events' },
                ]}
              />
            </div>
            <div>
              <label htmlFor="ann-priority" className="block text-xs font-semibold text-slate-700 mb-1">
                Priority
              </label>
              <Select
                id="ann-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Announcement['priority'])}
                options={[
                  { value: 'normal', label: 'Normal' },
                  { value: 'important', label: 'Important' },
                  { value: 'urgent', label: 'Urgent' },
                ]}
              />
            </div>
            {isAdmin && (
              <div>
                <label htmlFor="ann-hostel" className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Audience
                </label>
                <Select
                  id="ann-hostel"
                  value={targetHostelId}
                  onChange={(e) => setTargetHostelId(e.target.value)}
                  options={[
                    { value: 'all', label: 'All Hostels (Campus-Wide)' },
                    ...hostels.map((h) => ({ value: h.id, label: h.name })),
                  ]}
                />
              </div>
            )}
          </div>
          <div>
            <label htmlFor="ann-content" className="block text-xs font-semibold text-slate-700 mb-1">
              Content *
            </label>
            <textarea
              id="ann-content"
              rows={3}
              required
              minLength={10}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter complete announcement details..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Pin this announcement to the top of student dashboards
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Announcement?"
        message={`Remove "${deleteTarget?.title}" from active notices?`}
        confirmLabel="Delete Notice"
        variant="danger"
        isLoading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
