import { useCallback, useMemo, useState } from 'react';
import { ArrowRight, ClipboardList, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  SearchInput,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { studentService } from '../../services/studentService';
import { UnifiedRequestType } from '../../types/dashboard';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending / Submitted / Under Review' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'resolution_submitted', label: 'Resolution Submitted' },
  { value: 'approved', label: 'Approved' },
  { value: 'checked_in', label: 'Checked In' },
  { value: 'checked_out', label: 'Checked Out' },
  { value: 'completed', label: 'Completed / Resolved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Request Types' },
  { value: 'maintenance', label: 'Maintenance Complaints' },
  { value: 'leave', label: 'Leave / Outpass' },
  { value: 'visitor', label: 'Visitor Requests' },
  { value: 'room_change', label: 'Room-Change Requests' },
];

const typeRouteMap: Record<UnifiedRequestType, string> = {
  maintenance: '/student/complaints',
  leave: '/student/leave-outpass',
  visitor: '/student/visitors',
  room_change: '/student/room',
};

export function StudentRequestsPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetcher = useCallback(
    () => studentService.getRequests({ status: statusFilter, type: typeFilter }),
    [statusFilter, typeFilter]
  );
  const { data, loading, error, refetch } = useFetch(fetcher);

  const requests = data?.requests ?? [];

  const filteredBySearch = useMemo(() => {
    if (!search.trim()) return requests;
    const q = search.trim().toLowerCase();
    return requests.filter(
      (r) =>
        r.requestCode.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.categoryLabel.toLowerCase().includes(q)
    );
  }, [requests, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Requests Overview"
        subtitle="Centralized view of all maintenance, leave/outpass, and visitor requests"
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'My Requests' },
        ]}
      />

      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
        <Info className="h-4 w-4 shrink-0 text-indigo-600 mt-0.5" />
        <p>
          Showing live maintenance, outpass, visitor, and room-change requests belonging exclusively
          to your student account.
        </p>
      </div>

      {/* Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search request code, title, description..."
          />
          <Select
            aria-label="Filter by request type"
            options={TYPE_OPTIONS}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          />
          <Select
            aria-label="Filter by request status"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </Card>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState
          title="Unable to load Student Requests"
          message={error}
          onRetry={refetch}
        />
      ) : filteredBySearch.length === 0 ? (
        <EmptyState
          title="No Requests Found"
          description="No requests match your selected type, status, or search filter."
          icon={<ClipboardList className="h-5 w-5" />}
        />
      ) : (
        <div className="space-y-3">
          {filteredBySearch.map((req) => (
            <Card key={`${req.type}-${req.id}`} hoverable>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {req.requestCode}
                    </span>
                    <Badge variant="slate">{req.categoryLabel}</Badge>
                    <StatusBadge status={req.status} />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{req.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{req.description}</p>
                  <div className="flex flex-wrap gap-x-4 text-[11px] text-slate-400 pt-0.5">
                    <span>Created: {formatDate(req.createdAt)}</span>
                    <span>Last Updated: {formatRelativeTime(req.updatedAt)}</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    onClick={() => navigate(typeRouteMap[req.type])}
                  >
                    Open Module
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
