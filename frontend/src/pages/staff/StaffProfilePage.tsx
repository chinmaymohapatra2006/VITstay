import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Phone,
  Save,
  ShieldCheck,
  UserCircle,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  Input,
  Select,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { staffService } from '../../services/staffService';

export function StaffProfilePage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const fetcher = useCallback(() => staffService.getProfile(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  const [phone, setPhone] = useState('');
  const [availability, setAvailability] = useState<'available' | 'busy' | 'off_duty'>('available');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data?.staff) {
      setPhone(data.staff.phone);
      setAvailability(data.staff.availability);
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await staffService.updateProfile({ phone, availability });
      await refreshUser();
      await refetch();
      showToast({ title: 'Staff contact & availability updated', variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Profile update failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return <ErrorState title="Unable to load Staff Profile" message={error || 'Error'} onRetry={refetch} />;
  }

  const { user, staff, assignedHostels, workloadSummary } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Operations Profile"
        subtitle="Verified technician identity, hostel scope, and editable availability"
        breadcrumbs={[
          { label: 'Staff Portal', to: '/staff/dashboard' },
          { label: 'My Profile' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <div className="flex items-center gap-4">
            <Avatar initials={user.avatarInitials} size="lg" tone="slate" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">{staff.fullName}</h2>
              <p className="text-xs font-medium text-emerald-700">
                {staff.staffCode} • {staff.roleTitle}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge variant="emerald">{staff.specialty}</Badge>
                <Badge variant="slate">{staff.shift} Shift</Badge>
              </div>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-start gap-2">
              <UserCircle className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-slate-500">Staff Email</dt>
                <dd className="font-semibold text-slate-900">{user.email}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Building2 className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-slate-500">Assigned Hostels (Read-Only Scope)</dt>
                <dd className="mt-1 flex flex-wrap gap-1">
                  {assignedHostels.map((h) => (
                    <Badge key={h.id} variant="indigo">
                      {h.code} — {h.name}
                    </Badge>
                  ))}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <dt className="text-slate-500">Account Status</dt>
                <dd className="font-semibold text-emerald-700 capitalize">{user.status}</dd>
              </div>
            </div>
          </dl>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Editable Contact &amp; Shift Availability"
            subtitle="Role, staff ID, specialization, and hostel scope are managed by Hostel Administration"
            action={<Wrench className="h-4 w-4 text-slate-400" />}
          />

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Contact Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                leftAddon={<Phone className="h-4 w-4" />}
                required
              />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Operational Availability
                </label>
                <Select
                  value={availability}
                  onChange={(e) =>
                    setAvailability(e.target.value as 'available' | 'busy' | 'off_duty')
                  }
                  options={[
                    { value: 'available', label: 'Available for Dispatch' },
                    { value: 'busy', label: 'Busy (On Active Task)' },
                    { value: 'off_duty', label: 'Off Duty' },
                  ]}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" isLoading={saving} leftIcon={<Save className="h-4 w-4" />}>
                Save Profile Changes
              </Button>
            </div>
          </form>

          {workloadSummary && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">
                Assigned Workload Snapshot
              </p>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-500 block">Total Assigned</span>
                  <strong className="text-lg text-slate-900">
                    {workloadSummary.totalAssignments}
                  </strong>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-500 block">Active Queue</span>
                  <strong className="text-lg text-indigo-700">
                    {workloadSummary.activeAssignments}
                  </strong>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-slate-500 block">Completed</span>
                  <strong className="text-lg text-emerald-700">
                    {workloadSummary.completedAssignments}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
