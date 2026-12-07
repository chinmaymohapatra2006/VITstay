import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  PauseCircle,
  SlidersHorizontal,
  UserX,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { EscalatedBadge, SlaBadge } from '../../components/complaints/ComplaintBadges';
import { ComplaintReviewDrawer } from '../../components/complaints/ComplaintReviewDrawer';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
  Table,
  TableColumn,
} from '../../components/ui';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../../config/complaints';
import { complaintService } from '../../services/complaintService';
import { MaintenanceComplaint, WardenComplaintStats } from '../../types/services';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function WardenComplaintsPage() {
  const [complaints, setComplaints] = useState<MaintenanceComplaint[]>([]);
  const [stats, setStats] = useState<WardenComplaintStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [roomFilter, setRoomFilter] = useState('');
  const [search, setSearch] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'createdAt' | 'priority' | 'updatedAt' | 'dueAt'>(
    'createdAt'
  );

  const [selectedComplaint, setSelectedComplaint] = useState<MaintenanceComplaint | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.all([
        complaintService.getWardenComplaints({
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
          roomNumber: roomFilter,
          q: search,
          overdueOnly,
          sortBy,
          sortOrder: sortBy === 'dueAt' ? 'asc' : 'desc',
        }),
        complaintService.getWardenStats(),
      ]);
      setComplaints(listRes.complaints);
      setStats(statsRes.stats);
      setHasLoaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load block complaints.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, priorityFilter, roomFilter, search, overdueOnly, sortBy]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const columns: TableColumn<MaintenanceComplaint>[] = [
    {
      key: 'ticket',
      header: 'Ticket & Issue',
      render: (row) => (
        <div className="max-w-xs whitespace-normal space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-indigo-700">{row.ticketCode}</span>
            <Badge variant="slate">{row.category}</Badge>
            <EscalatedBadge escalated={row.escalated} />
          </div>
          <p className="text-xs font-semibold text-slate-900">{row.title}</p>
        </div>
      ),
    },
    {
      key: 'resident',
      header: 'Resident & Room',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{row.studentName}</p>
          <p className="text-slate-500">
            {row.registrationNumber} • Room {row.roomNumber}
          </p>
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority & SLA',
      render: (row) => (
        <div className="space-y-1">
          <StatusBadge status={row.priority} />
          <div>
            <SlaBadge complaint={row} />
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'staff',
      header: 'Assigned To',
      render: (row) =>
        row.assignedStaffName ? (
          <div className="text-xs">
            <p className="font-semibold text-slate-900">{row.assignedStaffName}</p>
            <p className="text-slate-500">{row.assignedStaffTrade}</p>
          </div>
        ) : (
          <Badge variant="amber">Unassigned</Badge>
        ),
    },
    {
      key: 'dates',
      header: 'Updated',
      render: (row) => (
        <div className="text-xs text-slate-500">
          <p>{formatRelativeTime(row.updatedAt)}</p>
          <p className="text-[11px]">Due {formatDate(row.dueAt)}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button variant="outline" size="sm" onClick={() => setSelectedComplaint(row)}>
          Review
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Complaint Operations"
        subtitle="Triage, assign technicians, prioritize, and resolve complaints in your assigned hostel"
        breadcrumbs={[
          { label: 'Warden Portal', to: '/warden/dashboard' },
          { label: 'Complaints' },
        ]}
        actions={
          <Badge variant="sky" dot>
            Hostel-Scoped Queue
          </Badge>
        }
      />

      {/* Scoped KPI Grid */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            title="Total Scoped"
            value={stats.total}
            subtitle={`${stats.submitted} newly submitted`}
            icon={<Wrench className="h-5 w-5" />}
            tone="slate"
          />
          <StatCard
            title="Unassigned"
            value={stats.unassigned}
            subtitle={`${stats.underReview} under review`}
            icon={<UserX className="h-5 w-5" />}
            tone="amber"
          />
          <StatCard
            title="In Progress"
            value={stats.inProgress}
            subtitle={`${stats.onHold} on hold`}
            icon={<PauseCircle className="h-5 w-5" />}
            tone="sky"
          />
          <StatCard
            title="Overdue / Urgent"
            value={`${stats.overdue} / ${stats.urgent}`}
            subtitle="Demo SLA attention"
            icon={stats.overdue > 0 ? <AlertTriangle className="h-5 w-5" /> : <Flame className="h-5 w-5" />}
            tone={stats.overdue > 0 || stats.urgent > 0 ? 'rose' : 'indigo'}
          />
          <StatCard
            title="Resolved"
            value={stats.resolved}
            subtitle="Completed & closed"
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="emerald"
          />
        </div>
      )}

      {/* Filters & Sorting */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === 'all'
                  ? 'bg-sky-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            {COMPLAINT_STATUSES.map((st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setStatusFilter(st.value)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === st.value
                    ? 'bg-sky-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOverdueOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              overdueOnly
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Overdue Only</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search ticket, student, title..."
          />
          <SearchInput
            value={roomFilter}
            onChange={setRoomFilter}
            placeholder="Filter room (e.g. A-101)..."
          />
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              ...COMPLAINT_CATEGORIES.map((c) => ({ value: c.id, label: c.label })),
            ]}
          />
          <Select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              ...COMPLAINT_PRIORITIES.map((p) => ({ value: p.value, label: p.label })),
            ]}
          />
          <Select
            aria-label="Sort complaints"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            options={[
              { value: 'createdAt', label: 'Sort: Newest Submitted' },
              { value: 'priority', label: 'Sort: Highest Priority' },
              { value: 'dueAt', label: 'Sort: Earliest Due Date' },
              { value: 'updatedAt', label: 'Sort: Recently Updated' },
            ]}
          />
        </div>
      </Card>

      {loading && !hasLoaded ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState title="Unable to load Warden Complaints" message={error} onRetry={loadData} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No Matching Complaints"
          description="No complaints in your assigned hostel match the current filters."
          icon={<SlidersHorizontal className="h-5 w-5" />}
        />
      ) : (
        <Card padding="none">
          <Table
            columns={columns}
            data={complaints}
            keyExtractor={(row) => row.id}
            emptyMessage="No complaints found in your hostel scope."
          />
        </Card>
      )}

      <ComplaintReviewDrawer
        scopeRole="warden"
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaint(null)}
        onUpdated={(updated) => {
          setSelectedComplaint(updated);
          void loadData();
        }}
      />
    </div>
  );
}
