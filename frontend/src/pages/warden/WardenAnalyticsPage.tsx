import { useCallback } from 'react';
import { BarChart3, BedDouble, UserCheck, Wrench } from 'lucide-react';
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
import {
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  StatCard,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { complaintService } from '../../services/complaintService';
import { roomService } from '../../services/roomService';
import { visitorService } from '../../services/visitorService';

export function WardenAnalyticsPage() {
  const fetcher = useCallback(async () => {
    const [roomAnalytics, complaintStats, visitorStats] = await Promise.all([
      roomService.getAnalytics(),
      complaintService.getWardenStats(),
      visitorService.getStats(),
    ]);
    return { roomAnalytics, complaintStats: complaintStats.stats, visitorStats: visitorStats.stats };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState title="Unable to load Block Analytics" message={error || 'Error'} onRetry={refetch} />
    );
  }

  const { roomAnalytics, complaintStats, visitorStats } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Block Analytics & Reports"
        subtitle="Live operational KPIs across occupancy, maintenance turnaround & visitor traffic"
        breadcrumbs={[
          { label: 'Warden Portal', to: '/warden/dashboard' },
          { label: 'Analytics' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Hostel Occupancy"
          value={`${roomAnalytics.summary.occupancyRate}%`}
          subtitle={`${roomAnalytics.summary.occupiedBeds} / ${roomAnalytics.summary.totalCapacity} beds`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Active Complaints"
          value={
            complaintStats.submitted +
            complaintStats.underReview +
            complaintStats.assigned +
            complaintStats.acknowledged +
            complaintStats.inProgress +
            complaintStats.onHold +
            complaintStats.resolutionSubmitted
          }
          subtitle={`${complaintStats.overdue} overdue • ${complaintStats.resolved} resolved`}
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Visitor Traffic"
          value={visitorStats.total}
          subtitle={`${visitorStats.checkedIn} checked in • ${visitorStats.pending} pending`}
          icon={<UserCheck className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Pending Room Transfers"
          value={roomAnalytics.summary.pendingRoomChanges}
          subtitle="Awaiting block approval"
          icon={<BarChart3 className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <Card>
        <CardHeader
          title="Room Utilization by Type"
          subtitle="Occupied vs vacant beds within your assigned hostel block"
        />
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={roomAnalytics.byRoomType}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupiedBeds" name="Occupied Beds" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              <Bar dataKey="availableBeds" name="Available Beds" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
