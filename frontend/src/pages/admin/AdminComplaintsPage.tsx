import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Timer,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../components/common/PageHeader';
import { EscalatedBadge, SlaBadge } from '../../components/complaints/ComplaintBadges';
import { ComplaintReviewDrawer } from '../../components/complaints/ComplaintReviewDrawer';
import {
  Badge,
  Button,
  Card,
  CardHeader,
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
import { hostelService } from '../../services/hostelService';
import { Hostel } from '../../types/hostel';
import { AdminComplaintAnalytics, MaintenanceComplaint } from '../../types/services';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState<MaintenanceComplaint[]>([]);
  const [analytics, setAnalytics] = useState<AdminComplaintAnalytics | null>(null);
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [hostelFilter, setHostelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'priority' | 'updatedAt' | 'dueAt'>(
    'createdAt'
  );

  const [selectedComplaint, setSelectedComplaint] = useState<MaintenanceComplaint | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, analyticsRes, hostelsRes] = await Promise.all([
        complaintService.getAdminComplaints({
          hostelId: hostelFilter,
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
          overdueOnly,
          q: search,
          sortBy,
          sortOrder: sortBy === 'dueAt' ? 'asc' : 'desc',
        }),
        complaintService.getAdminAnalytics(),
        hostelService.getHostels(),
      ]);
      setComplaints(listRes.complaints);
      setAnalytics(analyticsRes);
      setHostels(hostelsRes.hostels);
      setHasLoaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load campus complaints.');
    } finally {
      setLoading(false);
    }
  }, [hostelFilter, statusFilter, categoryFilter, priorityFilter, overdueOnly, search, sortBy]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const columns: TableColumn<MaintenanceComplaint>[] = [
    {
      key: 'ticket',
      header: 'Ticket & Category',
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
      key: 'hostel',
      header: 'Hostel & Resident',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{row.hostelName}</p>
          <p className="text-slate-500">
            Room {row.roomNumber} • {row.studentName}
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
      header: 'Assigned Staff',
      render: (row) =>
        row.assignedStaffName ? (
          <span className="text-xs font-medium text-slate-800">{row.assignedStaffName}</span>
        ) : (
          <Badge variant="amber">Unassigned</Badge>
        ),
    },
    {
      key: 'updated',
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
          Manage
        </Button>
      ),
    },
  ];

  const stats = analytics?.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus-Wide Complaints & SLA Oversight"
        subtitle="System-wide maintenance monitoring, escalations, and hostel analytics"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Complaints' },
        ]}
        actions={
          <Badge variant="indigo" dot>
            All Hostels Scope
          </Badge>
        }
      />

      {/* System-Wide KPI Cards */}
      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            title="Total Complaints"
            value={stats.total}
            subtitle={`${stats.open} open • ${stats.submitted} new`}
            icon={<Wrench className="h-5 w-5" />}
            tone="slate"
          />
          <StatCard
            title="Active / In Progress"
            value={stats.inProgress}
            subtitle={`${stats.escalated} escalated tickets`}
            icon={<Flame className="h-5 w-5" />}
            tone="sky"
          />
          <StatCard
            title="Overdue / Urgent"
            value={`${stats.overdue} / ${stats.urgent}`}
            subtitle="Requires immediate attention"
            icon={<AlertTriangle className="h-5 w-5" />}
            tone={stats.overdue > 0 || stats.urgent > 0 ? 'rose' : 'amber'}
          />
          <StatCard
            title="Resolution Rate"
            value={`${stats.resolutionRate}%`}
            subtitle={`${stats.resolved} resolved • ${stats.rejected} rejected`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            tone="emerald"
          />
          <StatCard
            title="Avg Resolution Time"
            value={`${stats.avgResolutionHours}h`}
            subtitle="Across resolved demo tickets"
            icon={<Timer className="h-5 w-5" />}
            tone="indigo"
          />
        </div>
      )}

      {/* System Analytics Charts */}
      {analytics && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Complaints by Hostel"
              subtitle="Open, resolved, and overdue counts across blocks"
              action={<BarChart3 className="h-4 w-4 text-slate-400" />}
            />
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byHostel} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="hostelCode" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="open" name="Open" fill="#4338ca" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="overdue" name="Overdue" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Complaints by Category"
              subtitle="Campus maintenance demand breakdown"
            />
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.byCategory}
                  margin={{ top: 8, right: 12, left: -16, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="category"
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={52}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Complaints" fill="#0f172a" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search ticket, student, room, hostel..."
            />
            <Select
              aria-label="Filter by hostel"
              value={hostelFilter}
              onChange={(e) => setHostelFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Hostels' },
                ...hostels.map((h) => ({ value: h.id, label: `${h.code} — ${h.name}` })),
              ]}
            />
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: 'All Statuses' },
                ...COMPLAINT_STATUSES.map((s) => ({ value: s.value, label: s.label })),
              ]}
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
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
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
            <span>Overdue Tickets Only</span>
          </button>

          <div className="w-full sm:w-56">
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
        </div>
      </Card>

      {loading && !hasLoaded ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState title="Unable to load Admin Complaints" message={error} onRetry={loadData} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No Complaints Found"
          description="No system complaints match the current filter criteria."
          icon={<Wrench className="h-5 w-5" />}
        />
      ) : (
        <Card padding="none">
          <Table
            columns={columns}
            data={complaints}
            keyExtractor={(row) => row.id}
            emptyMessage="No campus complaints available."
          />
        </Card>
      )}

      <ComplaintReviewDrawer
        scopeRole="admin"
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
