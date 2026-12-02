import { useCallback } from 'react';
import { BarChart3, BedDouble, Star, UserCheck, Wrench } from 'lucide-react';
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
import { messService } from '../../services/messService';
import { roomService } from '../../services/roomService';
import { visitorService } from '../../services/visitorService';

export function AdminAnalyticsPage() {
  const fetcher = useCallback(async () => {
    const [roomAnalytics, complaintAnalytics, visitorRes, messRes] = await Promise.all([
      roomService.getAnalytics(),
      complaintService.getAdminAnalytics(),
      visitorService.getStats(),
      messService.getFeedback(),
    ]);
    return {
      roomAnalytics,
      complaintAnalytics,
      visitorStats: visitorRes.stats,
      messAnalytics: messRes.analytics,
    };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load System Analytics"
        message={error || 'Failed to fetch analytics'}
        onRetry={refetch}
      />
    );
  }

  const { roomAnalytics, complaintAnalytics, visitorStats, messAnalytics } = data;
  const cStats = complaintAnalytics.stats;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Analytics & Executive Reports"
        subtitle="System-wide telemetry across hostel occupancy, SLA turnaround, visitor flow, and mess ratings"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Analytics' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Campus Occupancy"
          value={`${roomAnalytics.summary.occupancyRate}%`}
          subtitle={`${roomAnalytics.summary.occupiedBeds} / ${roomAnalytics.summary.totalCapacity} beds across ${roomAnalytics.summary.totalHostels} blocks`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Open Maintenance"
          value={cStats.open}
          subtitle={`${cStats.overdue} overdue • ${cStats.resolutionRate}% resolution rate`}
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Visitor Check-ins"
          value={visitorStats.total}
          subtitle={`${visitorStats.checkedIn} on campus • ${visitorStats.pending} pending`}
          icon={<UserCheck className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Mess Satisfaction"
          value={`${messAnalytics.averageRating.toFixed(1)} / 5`}
          subtitle={`${messAnalytics.totalFeedback} student reviews • Avg SLA ${cStats.avgResolutionHours}h`}
          icon={<Star className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Hostel Occupancy by Block"
            subtitle="Occupied vs available beds across Men's and Women's hostels"
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roomAnalytics.hostelBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hostelCode" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupiedBeds" name="Occupied Beds" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="availableBeds" name="Available Beds" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Maintenance Workload by Block"
            subtitle="Open vs resolved tickets across campus hostels"
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complaintAnalytics.byHostel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hostelCode" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="open" name="Open" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="overdue" name="Overdue" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Complaints by Category"
            subtitle="Distribution of maintenance issues campus-wide"
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complaintAnalytics.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="category" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Tickets" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Mess Ratings by Meal"
            subtitle="Average student rating across daily meal services"
          />
          <div className="space-y-4 pt-2">
            {messAnalytics.byMealType.map((item) => (
              <div key={item.mealType} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{item.mealType}</span>
                  <span className="text-slate-600">
                    <strong className="text-slate-900">{item.averageRating.toFixed(1)}</strong> / 5 (
                    {item.count} reviews)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${Math.min(100, (item.averageRating / 5) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <BarChart3 className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                Pending room change requests: <strong>{roomAnalytics.summary.pendingRoomChanges}</strong> •
                Maintenance rooms offline: <strong>{roomAnalytics.summary.maintenanceRooms}</strong>
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
