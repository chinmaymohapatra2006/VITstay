import { useCallback } from 'react';
import {
  Activity,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  DoorClosed,
  Megaphone,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
  EmptyState,
  ErrorState,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { dashboardService } from '../../services/dashboardService';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function WardenDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fetcher = useCallback(() => dashboardService.getWardenDashboard(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Warden Dashboard"
        message={error || 'Something went wrong loading your hostel operations dashboard.'}
        onRetry={refetch}
      />
    );
  }

  const {
    assignedHostels,
    stats,
    roomDistribution,
    complaintsByCategory,
    pendingLeaves,
    recentComplaints,
    announcements,
    recentActivity,
  } = data;

  const primaryHostel = assignedHostels[0];

  const quickActions = [
    {
      label: 'Review Leave Approvals',
      description: `${pendingLeaves.length} pending student outpasses`,
      icon: CalendarClock,
      to: '/warden/leave-approvals',
    },
    {
      label: 'Manage Block Complaints',
      description: `${stats.activeComplaints} active maintenance tickets`,
      icon: Wrench,
      to: '/warden/complaints',
    },
    {
      label: 'Block Student Directory',
      description: `${stats.totalStudents} assigned residents`,
      icon: Users,
      to: '/warden/students',
    },
    {
      label: 'Visitor Gate Log',
      description: `${stats.expectedVisitorsToday} scheduled visits`,
      icon: UserCheck,
      to: '/warden/visitors',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.fullName ?? 'Warden'}`}
        subtitle={
          primaryHostel
            ? `Scoped to ${assignedHostels.map((h) => h.name).join(', ')} • Block Operations`
            : 'Assigned Hostel Operations'
        }
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="sky" dot>
              Hostel-Scoped Access
            </Badge>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/warden/leave-approvals')}
            >
              Pending Approvals ({stats.pendingApprovals})
            </Button>
          </div>
        }
      />

      {/* Assigned Hostel Overview Banner */}
      {primaryHostel && (
        <Card className="border-sky-200/80 bg-gradient-to-r from-slate-900 to-indigo-950 text-white">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sky-300">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    Assigned Hostel Scope ({primaryHostel.code})
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                    {primaryHostel.category}’s Wing • {primaryHostel.totalFloors} Floors
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold">{primaryHostel.name}</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Mess Hall: {primaryHostel.messHallName} • Bed Occupancy Rate: {stats.occupancyRate}%
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                onClick={() => navigate('/warden/rooms')}
              >
                Inspect Rooms
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Warden Scoped Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle="In assigned block"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Total Rooms"
          value={stats.totalRooms}
          subtitle="Block inventory"
          icon={<BedDouble className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          title="Occupied Rooms"
          value={stats.occupiedRooms}
          subtitle={`${stats.occupancyRate}% bed utilization`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Available Rooms"
          value={stats.availableRooms}
          subtitle="Ready for allocation"
          icon={<DoorClosed className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pendingApprovals}
          subtitle="Outpasses & visitors"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Active Complaints"
          value={stats.activeComplaints}
          subtitle="Open & in-progress"
          icon={<Wrench className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Room Status Breakdown"
            subtitle="Scoped to your assigned hostel block"
          />
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roomDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Rooms" radius={[6, 6, 0, 0]} barSize={36}>
                  {roomDistribution.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Complaints by Category"
            subtitle="Maintenance demand inside your hostel"
          />
          {complaintsByCategory.length === 0 ? (
            <EmptyState
              title="No Complaints Recorded"
              description="Your assigned hostel has zero logged maintenance tickets."
            />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={complaintsByCategory}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Tickets" fill="#0284c7" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader title="Warden Quick Controls" subtitle="Navigate directly to block workflows" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.to)}
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-left hover:border-sky-300 hover:bg-sky-50/30 transition-all"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 border border-sky-100">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-slate-900 group-hover:text-sky-700 truncate">
                      {item.label}
                    </p>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-sky-600 shrink-0" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Pending Approvals + Active Complaints */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Pending Outpass Approvals"
            subtitle="Students in your block awaiting decision"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/warden/leave-approvals')}>
                Manage
              </Button>
            }
          />
          {pendingLeaves.length === 0 ? (
            <EmptyState
              title="No Pending Outpasses"
              description="All leave requests for your assigned hostel are reviewed."
            />
          ) : (
            <div className="space-y-2.5">
              {pendingLeaves.map((leave) => (
                <div
                  key={leave.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900">
                      {leave.studentName} • Room {leave.roomNumber}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {leave.leaveType} • {formatDate(leave.fromDate)} – {formatDate(leave.toDate)}
                    </p>
                  </div>
                  <StatusBadge status={leave.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent Hostel Complaints"
            subtitle="Latest maintenance tickets in your scope"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/warden/complaints')}>
                View All
              </Button>
            }
          />
          <div className="space-y-2.5">
            {recentComplaints.map((cmp) => (
              <div
                key={cmp.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {cmp.ticketCode} • {cmp.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Room {cmp.roomNumber} ({cmp.studentName}) • {cmp.category}
                  </p>
                </div>
                <StatusBadge status={cmp.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Hostel Activity + Hostel Announcements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent Hostel Activity"
            subtitle="Audit log for your assigned block"
            action={<Activity className="h-4 w-4 text-slate-400" />}
          />
          <div className="space-y-3">
            {recentActivity.map((log) => (
              <div key={log.id} className="flex items-start gap-3 text-xs">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-sky-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-slate-800">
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

        <Card>
          <CardHeader
            title="Hostel Announcements"
            subtitle="Notices visible to your residents"
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/warden/announcements')}>
                Manage
              </Button>
            }
          />
          <div className="space-y-3">
            {announcements.map((ann) => (
              <div
                key={ann.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 truncate">
                    <Megaphone className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                    {ann.title}
                  </span>
                  <StatusBadge status={ann.priority} />
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{ann.content}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
