import { useCallback } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BedDouble,
  Building2,
  CalendarClock,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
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
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  StatCard,
  Table,
  TableColumn,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { dashboardService } from '../../services/dashboardService';
import { AdminDashboardData } from '../../types/dashboard';
import { formatRelativeTime } from '../../utils/formatters';

type HostelRow = AdminDashboardData['hostelOccupancyBreakdown'][number];

export function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fetcher = useCallback(() => dashboardService.getAdminDashboard(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Admin Dashboard"
        message={error || 'Something went wrong loading campus-wide hostel statistics.'}
        onRetry={refetch}
      />
    );
  }

  const { stats, hostelOccupancyBreakdown, complaintTrends, recentActivity } = data;

  const hostelColumns: TableColumn<HostelRow>[] = [
    {
      key: 'hostel',
      header: 'Hostel Block',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.hostelName}</p>
          <p className="text-xs text-slate-500">{row.hostelCode}</p>
        </div>
      ),
    },
    {
      key: 'rooms',
      header: 'Rooms (Occ / Total)',
      render: (row) => (
        <span>
          {row.occupiedRooms} / {row.totalRooms}
        </span>
      ),
    },
    {
      key: 'beds',
      header: 'Beds Occupied',
      render: (row) => (
        <span>
          {row.occupiedBeds} / {row.totalCapacity}
        </span>
      ),
    },
    {
      key: 'rate',
      header: 'Occupancy Rate',
      render: (row) => (
        <div className="flex items-center gap-2 min-w-[110px]">
          <div className="h-2 w-16 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${row.occupancyRate}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-slate-700">{row.occupancyRate}%</span>
        </div>
      ),
    },
    {
      key: 'complaints',
      header: 'Active Tickets',
      render: (row) => (
        <Badge variant={row.activeComplaints > 0 ? 'amber' : 'emerald'}>
          {row.activeComplaints} active
        </Badge>
      ),
    },
  ];

  const quickActions = [
    {
      label: 'User & Role Directory',
      description: 'Manage student, warden, and admin accounts',
      icon: Users,
      to: '/admin/users',
    },
    {
      label: 'Hostels & Infrastructure',
      description: 'Configure hostel blocks, wings, and mess halls',
      icon: Building2,
      to: '/admin/hostels',
    },
    {
      label: 'Rooms & Allocations',
      description: 'Oversee bed capacity and student assignments',
      icon: BedDouble,
      to: '/admin/rooms-allocations',
    },
    {
      label: 'Analytics & System Settings',
      description: 'Campus reports and global policy controls',
      icon: Settings,
      to: '/admin/settings',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.fullName ?? 'Administrator'}`}
        subtitle="System-wide VITStay Campus Hostel Governance & Overview"
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="indigo" dot>
              System-Wide Access
            </Badge>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<BarChart3 className="h-4 w-4" />}
              onClick={() => navigate('/admin/analytics')}
            >
              Reports
            </Button>
          </div>
        }
      />

      {/* System-Wide KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Hostels"
          value={stats.totalHostels}
          subtitle={`${stats.totalWardens} active wardens assigned`}
          icon={<Building2 className="h-5 w-5" />}
          tone="indigo"
          onClick={() => navigate('/admin/hostels')}
        />
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Across all campus blocks"
          icon={<Users className="h-5 w-5" />}
          tone="sky"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title="Rooms & Occupancy"
          value={`${stats.overallOccupancyRate}%`}
          subtitle={`${stats.occupiedRooms} occupied • ${stats.availableRooms} vacant of ${stats.totalRooms} rooms`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="emerald"
          onClick={() => navigate('/admin/rooms-allocations')}
        />
        <StatCard
          title="Pending Approvals & Tickets"
          value={`${stats.pendingApprovals} / ${stats.activeComplaints}`}
          subtitle={`${stats.pendingApprovals} approvals • ${stats.activeComplaints} active complaints`}
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
          onClick={() => navigate('/admin/complaints')}
        />
      </div>

      {/* Secondary Metric Bar */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card padding="sm" className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Total Wardens</p>
            <p className="text-lg font-bold text-slate-900">{stats.totalWardens}</p>
          </div>
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
        </Card>
        <Card padding="sm" className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Total Rooms</p>
            <p className="text-lg font-bold text-slate-900">{stats.totalRooms}</p>
          </div>
          <BedDouble className="h-5 w-5 text-sky-600" />
        </Card>
        <Card padding="sm" className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Pending Approvals</p>
            <p className="text-lg font-bold text-slate-900">{stats.pendingApprovals}</p>
          </div>
          <CalendarClock className="h-5 w-5 text-amber-600" />
        </Card>
        <Card padding="sm" className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Active Complaints</p>
            <p className="text-lg font-bold text-slate-900">{stats.activeComplaints}</p>
          </div>
          <Wrench className="h-5 w-5 text-rose-600" />
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Hostel Capacity vs. Occupancy Overview"
            subtitle="System-wide bed utilization across blocks"
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hostelOccupancyBreakdown}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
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
                <Bar dataKey="totalCapacity" name="Total Bed Capacity" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="occupiedBeds" name="Occupied Beds" fill="#4338ca" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Campus Complaint Status"
            subtitle="Distribution across all hostels"
          />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={complaintTrends}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Tickets" fill="#0f172a" radius={[6, 6, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader
          title="Administrative Quick Actions"
          subtitle="Direct access to system governance modules"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.to)}
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-left hover:border-indigo-300 hover:bg-indigo-50/30 transition-all"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700 truncate">
                      {item.label}
                    </p>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Hostel Breakdown Table + Recent System Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Hostel Occupancy Summary"
            subtitle="Live metrics per campus hostel block"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/hostels')}>
                Manage Hostels
              </Button>
            }
          />
          <Table
            columns={hostelColumns}
            data={hostelOccupancyBreakdown}
            keyExtractor={(row) => row.hostelId}
          />
        </Card>

        <Card>
          <CardHeader
            title="Recent System Activity"
            subtitle="Cross-hostel operational log"
            action={<Activity className="h-4 w-4 text-slate-400" />}
          />
          <div className="space-y-3.5">
            {recentActivity.map((log) => (
              <div key={log.id} className="flex items-start gap-3 text-xs">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-indigo-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-slate-800 leading-relaxed">
                    <span className="font-semibold">{log.actorName}</span> {log.action}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {log.hostelName} • {formatRelativeTime(log.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
