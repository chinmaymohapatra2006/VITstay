import { useCallback } from 'react';
import {
  ArrowRight,
  BedDouble,
  Bot,
  Calendar,
  CalendarClock,
  ClipboardList,
  DoorOpen,
  Megaphone,
  UserCheck,
  UserCircle,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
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
import { studentService } from '../../services/studentService';
import { formatDate, formatRelativeTime, formatStatusLabel } from '../../utils/formatters';

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedToday(): string {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function StudentDashboard() {
  const navigate = useNavigate();
  const fetcher = useCallback(() => studentService.getDashboard(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load Student Dashboard"
        message={error || 'Something went wrong loading your hostel dashboard.'}
        onRetry={refetch}
      />
    );
  }

  const {
    student,
    hostel,
    room,
    roommates,
    stats,
    pendingRequestsOverview,
    recentComplaints,
    announcements,
    todayMessMenu,
  } = data;

  const firstName = student.fullName.split(' ')[0];
  const greeting = getTimeOfDayGreeting();
  const formattedToday = getFormattedToday();
  const isUnassigned = !room.id || room.id === 'unassigned' || room.roomNumber === 'Unassigned';

  const quickActions = [
    {
      label: 'Submit Complaint',
      description: 'Submit new tickets & track repair progress',
      icon: Wrench,
      to: '/student/complaints',
      tone: 'text-amber-700 bg-amber-50 border-amber-100',
    },
    {
      label: 'Apply for Leave',
      description: 'Outpass records & leave status',
      icon: DoorOpen,
      to: '/student/leave-outpass',
      tone: 'text-indigo-700 bg-indigo-50 border-indigo-100',
    },
    {
      label: 'Register Visitor',
      description: 'Parent & guest visit passes',
      icon: UserCheck,
      to: '/student/visitors',
      tone: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'View Mess Menu',
      description: 'Today’s meals & 7-day dining schedule',
      icon: UtensilsCrossed,
      to: '/student/mess-menu',
      tone: 'text-rose-700 bg-rose-50 border-rose-100',
    },
    {
      label: 'View Room Details',
      description: 'Bed allocation, amenities & roommates',
      icon: BedDouble,
      to: '/student/room',
      tone: 'text-slate-700 bg-slate-100 border-slate-200',
    },
    {
      label: 'Ask AI Assistant',
      description: 'Chat with VITStay Assistant for instant answers',
      icon: Bot,
      to: '/student/ai-assistant',
      tone: 'text-sky-700 bg-sky-50 border-sky-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* A. Personalized Welcome Banner */}
      <Card className="border-indigo-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200">
              <Calendar className="h-3.5 w-3.5" />
              <span>{formattedToday}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
              {greeting}, {firstName}!
            </h1>
            <p className="text-sm text-slate-300">
              Welcome to your hostel dashboard. Everything you need for hostel life is in one place.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-indigo-200">
              <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono font-medium text-white">
                {student.registrationNumber}
              </span>
              <span>•</span>
              <span>{hostel.name}</span>
              <span>•</span>
              <span>
                {isUnassigned
                  ? 'Room Allocation Pending'
                  : `Room ${room.roomNumber}${student.bedNumber ? ` (${student.bedNumber})` : ''}`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={() => navigate('/student/room')}
            >
              My Room
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="bg-indigo-500 hover:bg-indigo-600 border-indigo-400"
              onClick={() => navigate('/student/requests')}
            >
              My Requests
            </Button>
          </div>
        </div>
      </Card>

      {/* B. Dashboard Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Complaints"
          value={stats.activeComplaints}
          subtitle="Open or in-progress maintenance"
          icon={<Wrench className="h-5 w-5" />}
          tone="amber"
          onClick={() => navigate('/student/complaints')}
        />
        <StatCard
          title="Pending Requests"
          value={stats.pendingTotalRequests}
          subtitle="Across complaints, leave & visitors"
          icon={<ClipboardList className="h-5 w-5" />}
          tone="indigo"
          onClick={() => navigate('/student/requests')}
        />
        <StatCard
          title="Upcoming Visitors"
          value={stats.upcomingVisitors}
          subtitle="Approved or pending gate passes"
          icon={<UserCheck className="h-5 w-5" />}
          tone="emerald"
          onClick={() => navigate('/student/visitors')}
        />
        <StatCard
          title="Leave / Outpass Status"
          value={
            stats.latestLeaveStatus === 'none'
              ? 'No Requests'
              : formatStatusLabel(stats.latestLeaveStatus)
          }
          subtitle={`${stats.pendingLeaveRequests} pending warden review`}
          icon={<CalendarClock className="h-5 w-5" />}
          tone="sky"
          onClick={() => navigate('/student/leave-outpass')}
        />
      </div>

      {/* C. Room Summary Card + D. Roommate Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Room Summary"
            subtitle="Current hostel & bed allocation"
            action={
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/student/room')}
              >
                View Room Details
              </Button>
            }
          />
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-700 text-white">
                  <BedDouble className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-bold text-slate-900">
                    {isUnassigned ? `Unassigned • ${hostel.name}` : `Room ${room.roomNumber} • ${hostel.name}`}
                  </p>
                  <p className="text-xs text-slate-600">
                    {isUnassigned
                      ? 'Pending official room allocation from Hostel Administration'
                      : `Floor ${room.floor} • ${room.type}${student.bedNumber ? ` • Assigned ${student.bedNumber}` : ''}`}
                  </p>
                </div>
              </div>
              <StatusBadge status={room.status} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-indigo-100 pt-3 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-500">Capacity</p>
                <p className="mt-0.5 font-semibold text-slate-900">{room.capacity} Beds</p>
              </div>
              <div>
                <p className="text-slate-500">Occupancy</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {room.occupiedCount} / {room.capacity} Occupied
                </p>
              </div>
              <div>
                <p className="text-slate-500">Assigned Bed</p>
                <p className="mt-0.5 font-semibold text-indigo-700">
                  {student.bedNumber || 'Pending'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Block Warden</p>
                <p className="mt-0.5 font-medium text-slate-800 truncate">{hostel.wardenName}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {room.amenities.map((amenity) => (
              <span
                key={amenity}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
              >
                {amenity}
              </span>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Roommate Preview"
            subtitle={`Sharing Room ${room.roomNumber}`}
            action={<Users className="h-4 w-4 text-slate-400" />}
          />
          {roommates.length === 0 ? (
            <EmptyState
              title="No Roommates Assigned"
              description="You currently occupy this room individually."
              icon={<UserCircle className="h-5 w-5" />}
            />
          ) : (
            <div className="space-y-3">
              {roommates.map((mate) => (
                <div
                  key={mate.studentId}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5"
                >
                  <Avatar
                    initials={mate.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')}
                    size="md"
                    tone="sky"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">{mate.fullName}</p>
                      <Badge variant="slate">{mate.bedNumber}</Badge>
                    </div>
                    <p className="text-xs font-medium text-indigo-700">{mate.registrationNumber}</p>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">
                      {mate.program} • Year {mate.yearOfStudy}
                    </p>
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-slate-400">
                Private contact info is hidden to protect resident privacy.
              </p>
            </div>
          )}
        </Card>
      </div>

      {/* I. Quick Actions */}
      <Card>
        <CardHeader
          title="Quick Actions"
          subtitle="Jump directly to student hostel services"
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => navigate(action.to)}
                className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-all hover:border-indigo-300 hover:shadow-sm"
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${action.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700 truncate">
                      {action.label}
                    </p>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                    {action.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* E. Pending Requests Overview + F. Recent Complaint Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Pending Requests Overview"
            subtitle="Active submissions across hostel services"
            action={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/student/requests')}
              >
                View All Requests
              </Button>
            }
          />
          {pendingRequestsOverview.length === 0 ? (
            <EmptyState
              title="No Pending Requests"
              description="All your submitted hostel requests have been completed."
            />
          ) : (
            <div className="space-y-2.5">
              {pendingRequestsOverview.map((req) => (
                <div
                  key={`${req.type}-${req.id}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-mono font-semibold text-indigo-700">
                        {req.requestCode}
                      </span>
                      <Badge variant="slate">{req.categoryLabel}</Badge>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 truncate">{req.title}</p>
                    <p className="text-xs text-slate-500 line-clamp-1">{req.description}</p>
                    <p className="text-[11px] text-slate-400">
                      Submitted {formatDate(req.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Recent Complaint Status"
            subtitle="Maintenance tickets for your room"
            action={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/student/complaints')}
              >
                View Complaints
              </Button>
            }
          />
          {recentComplaints.length === 0 ? (
            <EmptyState
              title="No Complaints"
              description="No maintenance issues reported for your room."
            />
          ) : (
            <div className="space-y-2.5">
              {recentComplaints.map((cmp) => (
                <div
                  key={cmp.id}
                  onClick={() => navigate('/student/complaints')}
                  className="cursor-pointer flex items-start justify-between gap-3 rounded-xl border border-slate-100 p-3 hover:border-indigo-200 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-semibold text-indigo-700">
                        {cmp.ticketCode}
                      </span>
                      <span className="text-[11px] text-slate-500">{cmp.category}</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-900 truncate">{cmp.title}</p>
                    <p className="text-[11px] text-slate-400">
                      Submitted {formatDate(cmp.createdAt)} • Updated{' '}
                      {formatRelativeTime(cmp.updatedAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusBadge status={cmp.status} />
                    <StatusBadge status={cmp.priority} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* G. Announcements Preview + H. Mess Menu Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Announcements Preview"
            subtitle="Notices scoped to your hostel & campus"
            action={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/student/announcements')}
              >
                View All Announcements
              </Button>
            }
          />
          <div className="space-y-3">
            {announcements.map((ann) => {
              const highlighted = ann.priority === 'urgent' || ann.priority === 'important';
              return (
                <div
                  key={ann.id}
                  className={`rounded-xl border p-3.5 space-y-1.5 ${
                    ann.priority === 'urgent'
                      ? 'border-rose-200 bg-rose-50/40'
                      : highlighted
                      ? 'border-amber-200 bg-amber-50/40'
                      : 'border-slate-100 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Megaphone className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                      <p className="text-xs font-semibold text-slate-900 truncate">{ann.title}</p>
                    </div>
                    <StatusBadge status={ann.priority} />
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{ann.content}</p>
                  <p className="text-[11px] text-slate-500">
                    {ann.category} • {ann.authorName} • {formatDate(ann.publishedAt)}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader
            title={`Today's Mess Menu (${todayMessMenu.day})`}
            subtitle={hostel.messHallName}
            action={
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                onClick={() => navigate('/student/mess-menu')}
              >
                View Full Mess Menu
              </Button>
            }
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {todayMessMenu.meals.map((meal) => (
              <div
                key={meal.mealType}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      <UtensilsCrossed className="h-3.5 w-3.5 text-indigo-600" />
                      {meal.mealType === 'Snacks' ? 'Evening Snacks' : meal.mealType}
                    </span>
                    <span className="text-[11px] text-slate-500">{meal.timing}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{meal.items.join(' • ')}</p>
                </div>
                {meal.dietaryTags && meal.dietaryTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {meal.dietaryTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
