import { useCallback, useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { hostelService } from '../../services/hostelService';
import { PublicUser, UserRole } from '../../types';

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  warden: 'Warden',
  staff: 'Staff',
  admin: 'Admin',
};

const ROLE_BADGE_TONE: Record<UserRole, 'indigo' | 'sky' | 'amber' | 'emerald'> = {
  student: 'indigo',
  warden: 'sky',
  staff: 'amber',
  admin: 'emerald',
};

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [search, setSearch] = useState('');
  const [pendingToggle, setPendingToggle] = useState<PublicUser | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetcher = useCallback(async () => {
    const res = await hostelService.getUsers();
    return res.users;
  }, []);

  const { data: users, loading, error, refetch } = useFetch(fetcher);

  const counts = useMemo(() => {
    const list = users ?? [];
    return {
      total: list.length,
      active: list.filter((u) => u.status === 'active').length,
      inactive: list.filter((u) => u.status === 'inactive').length,
      operations: list.filter((u) => u.role === 'warden' || u.role === 'staff').length,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const list = users ?? [];
    return list.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [
          u.fullName,
          u.email,
          u.username,
          u.registrationNumber ?? '',
          u.staffCode ?? '',
          u.designation ?? '',
          u.specialty ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, statusFilter, search]);

  const handleConfirmToggle = async () => {
    if (!pendingToggle) return;
    const nextStatus = pendingToggle.status === 'active' ? 'inactive' : 'active';
    setUpdatingId(pendingToggle.id);
    try {
      await hostelService.updateUserStatus(pendingToggle.id, nextStatus);
      showToast({
        title: nextStatus === 'active' ? 'User account activated' : 'User account deactivated',
        description: `${pendingToggle.fullName} is now ${nextStatus}.`,
        variant: nextStatus === 'active' ? 'success' : 'warning',
      });
      setPendingToggle(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update user status.',
        variant: 'error',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return <ErrorState title="Unable to load User Directory" message={error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Access Management"
        subtitle="Manage student, warden, maintenance staff, and administrator accounts across VITStay"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Users & Access' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Accounts"
          value={counts.total}
          subtitle="Provisioned demo identities"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Active Accounts"
          value={counts.active}
          subtitle="Permitted to sign in"
          icon={<UserCheck className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Wardens & Staff"
          value={counts.operations}
          subtitle="Hostel & maintenance ops"
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Inactive Accounts"
          value={counts.inactive}
          subtitle="Blocked from login"
          icon={<UserX className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      <Card>
        <CardHeader
          title="Campus User Directory"
          subtitle="Filter by role or status, or toggle access for demo governance"
        />

        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'student', 'warden', 'staff', 'admin'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  roleFilter === r
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {r === 'all' ? 'All Roles' : ROLE_LABELS[r]}
              </button>
            ))}
            <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:inline-block" />
            {(['all', 'active', 'inactive'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  statusFilter === st
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? 'Any Status' : st}
              </button>
            ))}
          </div>

          <div className="w-full lg:w-72">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search name, email, reg no..."
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No matching users"
            description="Adjust the role/status filters or search query to view accounts."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((u) => {
              const isSelf = u.id === currentUser?.id;
              const isInactive = u.status === 'inactive';

              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <Avatar initials={u.avatarInitials} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{u.fullName}</p>
                        <Badge variant={ROLE_BADGE_TONE[u.role]}>{ROLE_LABELS[u.role]}</Badge>
                        <StatusBadge status={u.status} />
                        {isSelf && <Badge variant="slate">You</Badge>}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {u.email} • @{u.username}
                        {u.registrationNumber ? ` • ${u.registrationNumber}` : ''}
                        {u.staffCode ? ` • ${u.staffCode}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {u.role === 'student' && `${u.program ?? 'Student'} • Year ${u.yearOfStudy ?? '-'}`}
                        {u.role === 'warden' &&
                          `${u.designation ?? 'Hostel Warden'} • Scope: ${u.assignedHostelIds?.join(', ') || 'Assigned'}`}
                        {u.role === 'staff' &&
                          `${u.designation ?? 'Operations Staff'} • Specialty: ${u.specialty ?? 'General'}`}
                        {u.role === 'admin' && `${u.designation ?? 'System Administrator'} • Global Access`}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isSelf ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Current Session
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant={isInactive ? 'primary' : 'outline'}
                        isLoading={updatingId === u.id}
                        onClick={() => setPendingToggle(u)}
                      >
                        {isInactive ? 'Activate Account' : 'Deactivate'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggle}
        isLoading={Boolean(updatingId)}
        title={
          pendingToggle?.status === 'active' ? 'Deactivate User Account?' : 'Activate User Account?'
        }
        message={
          pendingToggle?.status === 'active'
            ? `Deactivating ${pendingToggle?.fullName} will block them from signing in until reactivated.`
            : `Reactivating ${pendingToggle?.fullName} will restore their portal sign-in access immediately.`
        }
        confirmLabel={pendingToggle?.status === 'active' ? 'Deactivate' : 'Activate'}
        variant={pendingToggle?.status === 'active' ? 'danger' : 'primary'}
      />
    </div>
  );
}
