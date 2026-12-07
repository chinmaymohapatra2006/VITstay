import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  MapPin,
  User,
  Wrench,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { staffService } from '../../services/staffService';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

const FILTER_TABS = [
  { key: 'all', label: 'All Tasks' },
  { key: 'new', label: 'New / Assigned' },
  { key: 'acknowledged', label: 'Acknowledged' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'on_hold', label: 'On Hold' },
  { key: 'resolution_submitted', label: 'Pending Review' },
  { key: 'completed', label: 'Completed' },
] as const;

export function StaffTasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFilter = searchParams.get('filter') || 'all';
  const initialQ = searchParams.get('q') || '';

  const [statusFilter, setStatusFilter] = useState(
    initialFilter === 'urgent' ? 'all' : initialFilter
  );
  const [priorityFilter, setPriorityFilter] = useState(
    initialFilter === 'urgent' ? 'urgent' : 'all'
  );
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortBy, setSortBy] = useState('priority');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [search, setSearch] = useState(initialQ);

  useEffect(() => {
    const f = searchParams.get('filter');
    if (f) {
      if (f === 'urgent') {
        setStatusFilter('all');
        setPriorityFilter('urgent');
      } else {
        setStatusFilter(f);
        setPriorityFilter('all');
      }
    } else {
      setStatusFilter('all');
      setPriorityFilter('all');
    }
    const q = searchParams.get('q');
    if (q !== null) {
      setSearch(q);
    }
  }, [searchParams]);

  const fetcher = useCallback(
    () =>
      staffService.getTasks({
        status: statusFilter,
        priority: priorityFilter,
        category: categoryFilter,
        overdueOnly,
        sortBy,
        sortOrder,
        q: search || undefined,
      }),
    [statusFilter, priorityFilter, categoryFilter, overdueOnly, sortBy, sortOrder, search]
  );

  const { data, loading, error, refetch } = useFetch(fetcher);
  const tasks = useMemo(() => data?.tasks ?? [], [data]);

  const handleTabClick = (key: string) => {
    setStatusFilter(key);
    setPriorityFilter('all');
    if (key === 'all') {
      searchParams.delete('filter');
    } else {
      searchParams.set('filter', key);
    }
    setSearchParams(searchParams, { replace: true });
  };

  if (loading && !data) return <DashboardSkeleton />;
  if (error) {
    return (
      <ErrorState title="Unable to load Assigned Tasks" message={error} onRetry={refetch} />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Assigned Work Orders"
        subtitle="Filter, inspect, acknowledge, update progress, and submit work resolutions"
        breadcrumbs={[
          { label: 'Staff Portal', to: '/staff/dashboard' },
          { label: 'My Tasks' },
        ]}
      />

      {/* Filter Tabs & Controls */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabClick(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.key && priorityFilter !== 'urgent'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOverdueOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              overdueOnly
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Overdue Only
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <SearchInput
            placeholder="Search ticket ID, room, category, keyword..."
            value={search}
            onChange={setSearch}
          />
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ]}
          />
          <Select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              { value: 'Electrical', label: 'Electrical' },
              { value: 'Plumbing', label: 'Plumbing' },
              { value: 'Cleaning & Hygiene', label: 'Cleaning & Hygiene' },
              { value: 'Furniture', label: 'Furniture' },
              { value: 'Internet & Connectivity', label: 'Internet & Connectivity' },
              { value: 'Security & Safety', label: 'Security & Safety' },
              { value: 'Other', label: 'Other' },
            ]}
          />
          <Select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order === 'asc' ? 'asc' : 'desc');
            }}
            options={[
              { value: 'priority:desc', label: 'Sort: Highest Priority' },
              { value: 'dueAt:asc', label: 'Sort: Earliest Deadline' },
              { value: 'assignedAt:desc', label: 'Sort: Newly Assigned' },
              { value: 'status:asc', label: 'Sort: Status (A–Z)' },
              { value: 'category:asc', label: 'Sort: Category (A–Z)' },
            ]}
          />
        </div>
      </Card>

      {tasks.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Wrench className="h-6 w-6" />}
            title="No Assigned Tasks Match Filter"
            description="No work orders assigned to your account match the selected filters."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {tasks.map((task) => (
            <Card key={task.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{task.ticketCode}</Badge>
                    <StatusBadge status={task.priority} />
                    <StatusBadge status={task.status} />
                    {task.isOverdue && <Badge variant="rose">Overdue</Badge>}
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatRelativeTime(task.assignedAt)}
                  </span>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-slate-900">{task.title}</h3>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">{task.description}</p>

                <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-2">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {task.hostelName} • Room {task.roomNumber} ({task.buildingName})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {task.studentName} • Assigned by {task.assignedBy}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-600 sm:col-span-2">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>
                      {task.dueAt ? `Target Due: ${formatDate(task.dueAt)}` : 'No deadline assigned'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <Badge variant="slate">{task.category}</Badge>
                <Button
                  size="sm"
                  variant="primary"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  onClick={() => navigate(`/staff/tasks/${task.id}`)}
                >
                  Open Work Order
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
