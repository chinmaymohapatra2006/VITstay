import { useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  PauseCircle,
  PlayCircle,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { staffService } from '../../services/staffService';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function StaffDashboard() {
  const navigate = useNavigate();
  const fetcher = useCallback(() => staffService.getDashboard(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Staff Dashboard"
        message={error || 'Could not retrieve your operational workload.'}
        onRetry={refetch}
      />
    );
  }

  const { staff, assignedHostels, stats, todaysTasks, priorityTasks, recentAssignments, recentActivity } =
    data;
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const completionPct =
    stats.totalAssigned > 0 ? Math.round((stats.completed / stats.totalAssigned) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${getGreeting()}, ${staff.fullName}`}
        subtitle={`${staff.staffCode} • ${staff.roleTitle} (${staff.specialty}) • ${todayLabel}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/staff/tasks?filter=new')}
            >
              New Assignments ({stats.newUnacknowledged})
            </Button>
            <Button
              size="sm"
              variant="primary"
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() => navigate('/staff/tasks')}
            >
              Open My Tasks
            </Button>
          </div>
        }
      />

      {/* Assigned Hostel Scope Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Building2 className="h-4 w-4 text-emerald-700" />
          <span className="font-semibold text-slate-800">Assigned Hostels:</span>
          {assignedHostels.map((h) => (
            <Badge key={h.id} variant="emerald">
              {h.code} — {h.name}
            </Badge>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="slate">{staff.shift} Shift</Badge>
          <Badge variant={staff.availability === 'available' ? 'emerald' : 'amber'} dot>
            {staff.availability === 'off_duty' ? 'Off Duty' : staff.availability}
          </Badge>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Assigned Tasks"
          value={stats.totalAssigned}
          subtitle={`${stats.completed} completed (${completionPct}%)`}
          icon={<Wrench className="h-5 w-5" />}
          tone="indigo"
          onClick={() => navigate('/staff/tasks')}
        />
        <StatCard
          title="New Assignments"
          value={stats.newUnacknowledged}
          subtitle="Awaiting acknowledgment"
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone="amber"
          onClick={() => navigate('/staff/tasks?filter=new')}
        />
        <StatCard
          title="In Progress"
          value={stats.inProgress}
          subtitle={`${stats.onHold} on hold • ${stats.resolutionSubmitted} pending review`}
          icon={<PlayCircle className="h-5 w-5" />}
          tone="sky"
          onClick={() => navigate('/staff/tasks?filter=in_progress')}
        />
        <StatCard
          title="High Priority / Overdue"
          value={`${stats.highPriority} / ${stats.overdue}`}
          subtitle="Urgent + high priority / past due"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone={stats.overdue > 0 || stats.highPriority > 0 ? 'rose' : 'emerald'}
          onClick={() => navigate('/staff/tasks?filter=urgent')}
        />
      </div>

      {/* Work Progress Summary + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Today's Active Work Orders"
            subtitle="Prioritized by urgency and target SLA due time"
            action={
              <Button size="sm" variant="ghost" onClick={() => navigate('/staff/tasks')}>
                View All
              </Button>
            }
          />
          {todaysTasks.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6" />}
              title="All Caught Up"
              description="You have no active maintenance work orders pending right now."
            />
          ) : (
            <div className="space-y-3">
              {todaysTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => navigate(`/staff/tasks/${task.id}`)}
                  className="flex w-full text-left cursor-pointer flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-700">
                        {task.ticketCode}
                      </span>
                      <StatusBadge status={task.priority} />
                      <StatusBadge status={task.status} />
                      {task.isOverdue && <Badge variant="rose">Overdue</Badge>}
                    </div>
                    <p className="text-sm font-semibold text-slate-900 truncate">{task.title}</p>
                    <p className="text-xs text-slate-500">
                      {task.hostelName} • Room {task.roomNumber} ({task.buildingName}) • Due{' '}
                      {formatDate(task.dueAt)}
                    </p>
                  </div>
                  <span className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm">
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader title="Quick Shortcuts" subtitle="Jump directly to operational queues" />
            <div className="grid grid-cols-1 gap-2">
              <Button
                variant="outline"
                className="justify-between"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/staff/tasks?filter=new')}
              >
                <span>Acknowledge New Tasks ({stats.newUnacknowledged})</span>
              </Button>
              <Button
                variant="outline"
                className="justify-between"
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() => navigate('/staff/tasks?filter=in_progress')}
              >
                <span>Update Active Work ({stats.inProgress})</span>
              </Button>
              <Button
                variant="outline"
                className="justify-between"
                rightIcon={<PauseCircle className="h-4 w-4 text-amber-600" />}
                onClick={() => navigate('/staff/tasks?filter=on_hold')}
              >
                <span>Review On-Hold Tasks ({stats.onHold})</span>
              </Button>
              <Button
                variant="outline"
                className="justify-between"
                rightIcon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                onClick={() => navigate('/staff/tasks?filter=completed')}
              >
                <span>Completed History ({stats.completed})</span>
              </Button>
            </div>
          </Card>

          {/* Work Progress */}
          <Card>
            <CardHeader title="Work Progress Summary" subtitle="Live breakdown of assigned queue" />
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between font-medium text-slate-700 mb-1">
                  <span>Completion Progress</span>
                  <span>{completionPct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-slate-500 block">Pending Review</span>
                  <strong className="text-sm text-slate-900">{stats.resolutionSubmitted}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-slate-500 block">Acknowledged</span>
                  <strong className="text-sm text-slate-900">{stats.acknowledged}</strong>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Priority Tasks + Recent Assignments + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Priority & Recent Assignments"
            subtitle="Latest work orders dispatched to you"
            action={<Clock className="h-4 w-4 text-slate-400" />}
          />
          {recentAssignments.length === 0 && priorityTasks.length === 0 ? (
            <EmptyState
              icon={<Wrench className="h-6 w-6" />}
              title="No Assignments Yet"
              description="Assignments dispatched by your Block Warden will appear here."
            />
          ) : (
            <div className="space-y-2.5">
              {recentAssignments.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => navigate(`/staff/tasks/${task.id}`)}
                  className="flex w-full text-left cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      <span className="font-mono text-indigo-700 mr-1.5">{task.ticketCode}</span>
                      {task.title}
                    </p>
                    <p className="text-slate-500">
                      Assigned by {task.assignedBy} • {formatRelativeTime(task.assignedAt)}
                    </p>
                  </div>
                  <StatusBadge status={task.status} />
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent Operational Activity"
            subtitle="Verified backend events across your assigned hostel scope"
            action={<Activity className="h-4 w-4 text-slate-400" />}
          />
          {recentActivity.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-6 w-6" />}
              title="No Recent Activity"
              description="Operational updates will log here automatically."
            />
          ) : (
            <div className="space-y-2.5">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-800">{act.action}</p>
                    <p className="text-slate-500 mt-0.5">
                      {act.actorName} • {act.hostelName}
                    </p>
                  </div>
                  <span className="text-slate-400 shrink-0">{formatRelativeTime(act.timestamp)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
