import { useCallback, useEffect, useState } from 'react';
import { Eye, Megaphone, Pin, Shield } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  SearchInput,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { serviceDataService } from '../../services/serviceDataService';
import { Announcement } from '../../types/services';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

const CATEGORY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'General', label: 'General' },
  { key: 'Maintenance', label: 'Maintenance' },
  { key: 'Mess', label: 'Mess' },
  { key: 'Events', label: 'Events' },
  { key: 'Security', label: 'Security' },
] as const;

export function StudentAnnouncementsPage() {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState<string>('all');
  const [priority, setPriority] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) {
      setSearchQuery(q);
    }
  }, [searchParams]);

  const fetcher = useCallback(
    () =>
      serviceDataService.getAnnouncements({
        category,
        priority,
        q: searchQuery,
      }),
    [category, priority, searchQuery]
  );

  const { data, loading, error, refetch } = useFetch(fetcher);
  const announcements = data?.announcements ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Announcements"
        subtitle="Official hostel and campus notices relevant to your block"
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Announcements' },
        ]}
      />

      {/* Category Tabs, Priority Filter & Search */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategory(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === tab.key
                    ? 'bg-indigo-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() =>
                setPriority((prev) =>
                  prev === 'urgent_important' ? 'all' : 'urgent_important'
                )
              }
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                priority === 'urgent_important'
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Urgent / Important Only
            </button>
            <div className="w-full sm:w-64">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search title or notice..."
              />
            </div>
          </div>
        </div>
      </Card>

      {loading && !data ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState
          title="Unable to load Announcements"
          message={error}
          onRetry={refetch}
        />
      ) : announcements.length === 0 ? (
        <EmptyState
          title="No Announcements Found"
          description="No notices match your selected category, priority, or search term."
          icon={<Megaphone className="h-5 w-5" />}
        />
      ) : (
        <div className="space-y-3">
          {announcements.map((ann) => {
            const isUrgent = ann.priority === 'urgent';
            const isImportant = ann.priority === 'important';
            return (
              <Card
                key={ann.id}
                hoverable
                className={
                  isUrgent
                    ? 'border-rose-200 bg-rose-50/30'
                    : isImportant
                    ? 'border-amber-200 bg-amber-50/30'
                    : ''
                }
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {ann.pinned && (
                        <Badge variant="indigo">
                          <Pin className="h-3 w-3" />
                          <span>Pinned</span>
                        </Badge>
                      )}
                      <Badge variant="slate">{ann.category}</Badge>
                      <StatusBadge status={ann.priority} />
                      <Badge variant="sky">{ann.targetHostelName}</Badge>
                    </div>

                    <h3 className="text-base font-semibold text-slate-900">{ann.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {ann.content}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Shield className="h-3 w-3 text-indigo-600" />
                        Issued by {ann.authorName}
                      </span>
                      <span>
                        {formatDate(ann.publishedAt)} ({formatRelativeTime(ann.publishedAt)})
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedAnnouncement(ann)}
                    >
                      Read Notice
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Announcement Detail Modal */}
      <Modal
        isOpen={Boolean(selectedAnnouncement)}
        onClose={() => setSelectedAnnouncement(null)}
        title={selectedAnnouncement?.title || 'Announcement'}
        description={
          selectedAnnouncement
            ? `Published ${formatDate(selectedAnnouncement.publishedAt)} • ${selectedAnnouncement.targetHostelName}`
            : undefined
        }
        maxWidth="lg"
        footer={
          <Button variant="primary" size="sm" onClick={() => setSelectedAnnouncement(null)}>
            Close
          </Button>
        }
      >
        {selectedAnnouncement && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="slate">{selectedAnnouncement.category}</Badge>
              <StatusBadge status={selectedAnnouncement.priority} />
              <Badge variant="sky">{selectedAnnouncement.targetHostelName}</Badge>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-700 leading-relaxed">
              {selectedAnnouncement.content}
            </div>
            <p className="text-xs text-slate-500">
              Issuing Authority:{' '}
              <span className="font-semibold text-slate-800">
                {selectedAnnouncement.authorName} ({selectedAnnouncement.authorRole.toUpperCase()})
              </span>
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
