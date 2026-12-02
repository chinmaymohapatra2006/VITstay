import { useCallback } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  PauseCircle,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  StatCard,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { staffService } from '../../services/staffService';

export function StaffWorkloadPage() {
  const fetcher = useCallback(() => staffService.getWorkload(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Workload Summary"
        message={error || 'Error'}
        onRetry={refetch}
      />
    );
  }

  const { summary, byStatus, byPriority } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Workload Summary"
        subtitle="Operational metrics derived directly from your assigned maintenance work orders"
        breadcrumbs={[
          { label: 'Staff Portal', to: '/staff/dashboard' },
          { label: 'My Workload' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Assignments"
          value={summary.totalAssignments}
          subtitle={`${summary.activeAssignments} currently active`}
          icon={<Wrench className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Completed (This Week)"
          value={`${summary.completedAssignments} (${summary.completedThisWeek} recent)`}
          subtitle="Verified completed tasks"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="On Hold / High Priority"
          value={`${summary.onHoldCount} / ${summary.highPriorityCount}`}
          subtitle={`${summary.overdueCount} overdue active`}
          icon={<PauseCircle className="h-5 w-5" />}
          tone={summary.overdueCount > 0 ? 'rose' : 'amber'}
        />
        <StatCard
          title="Avg Completion Time"
          value={
            summary.averageCompletionHours !== null
              ? `${summary.averageCompletionHours}h`
              : 'No data yet'
          }
          subtitle={
            summary.averageCompletionHours !== null
              ? 'From assignment/start to completion'
              : 'Requires completed tasks with timestamps'
          }
          icon={<Clock className="h-5 w-5" />}
          tone="sky"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Tasks by Operational Status"
            subtitle="Distribution across your assigned queue"
            action={<BarChart3 className="h-4 w-4 text-slate-400" />}
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Tasks" fill="#047857" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Active Tasks by Priority"
            subtitle="Urgent and high-priority operational load"
            action={<AlertTriangle className="h-4 w-4 text-slate-400" />}
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byPriority}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="priority" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Active Tasks" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
