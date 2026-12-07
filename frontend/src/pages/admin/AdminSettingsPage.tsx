import { useCallback, useEffect, useState } from 'react';
import { Clock, ShieldCheck, Sliders, Utensils } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  Input,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { messService } from '../../services/messService';

interface TimingRow {
  mealType: string;
  timing: string;
}

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [timings, setTimings] = useState<TimingRow[]>([]);
  const [saving, setSaving] = useState(false);

  const fetcher = useCallback(async () => {
    return messService.getMenuOverview();
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  useEffect(() => {
    if (data?.timings) {
      setTimings(data.timings.map((t) => ({ mealType: t.mealType, timing: t.timing })));
    }
  }, [data]);

  const handleTimingChange = (mealType: string, value: string) => {
    setTimings((prev) =>
      prev.map((row) => (row.mealType === mealType ? { ...row, timing: value } : row))
    );
  };

  const handleSaveTimings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (timings.some((t) => !t.timing.trim())) {
      showToast({
        title: 'Invalid timing',
        description: 'All meal timings must be non-empty.',
        variant: 'warning',
      });
      return;
    }

    setSaving(true);
    try {
      await messService.updateTimings(timings);
      showToast({
        title: 'Dining timings updated',
        description: 'New meal schedules are now live across Student and Warden portals.',
        variant: 'success',
      });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to save timings',
        description: err instanceof Error ? err.message : 'Request failed.',
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <ErrorState
        title="Unable to load System Settings"
        message={error || 'Failed to load configuration'}
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Campus Policies"
        subtitle="Configure live dining schedules, review SLA thresholds, and inspect RBAC isolation"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Live Dining Hall Timings"
            subtitle={`Applies to ${data.messHallName} (persisted in active server state)`}
            action={<Utensils className="h-5 w-5 text-indigo-600" />}
          />
          <form onSubmit={handleSaveTimings} className="space-y-4">
            {timings.map((row) => (
              <Input
                key={row.mealType}
                label={`${row.mealType} Hours`}
                value={row.timing}
                onChange={(e) => handleTimingChange(row.mealType, e.target.value)}
                placeholder="e.g. 7:30 AM - 9:30 AM"
              />
            ))}
            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={saving}>
                Save Dining Timings
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Hostel SLA & Curfew Governance"
              subtitle="Operational baselines enforced across VITStay workflows"
              action={<Clock className="h-5 w-5 text-amber-600" />}
            />
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="font-medium text-slate-700">Urgent Maintenance SLA</span>
                <Badge variant="rose">6 Hours</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="font-medium text-slate-700">High / Medium / Low SLA</span>
                <Badge variant="amber">24h / 48h / 72h</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="font-medium text-slate-700">Weekday Hostel Gate Curfew</span>
                <Badge variant="indigo">9:30 PM</Badge>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                <span className="font-medium text-slate-700">Visitor Entry Hours</span>
                <Badge variant="sky">9:00 AM – 6:30 PM</Badge>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="RBAC & Portal Security Model"
              subtitle="4-portal role isolation enforced by Express middleware"
              action={<ShieldCheck className="h-5 w-5 text-emerald-600" />}
            />
            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex items-start gap-2 rounded-lg border border-slate-100 p-2.5">
                <Sliders className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <strong className="text-slate-900">Student Portal:</strong> Own profile, room,
                  complaints, leave/outpass, visitors, mess feedback & AI Assistant actions.
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-slate-100 p-2.5">
                <Sliders className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <div>
                  <strong className="text-slate-900">Warden Portal:</strong> Scoped strictly to
                  assigned hostel block(s) for complaints, rooms, visitors, leave & notices.
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-slate-100 p-2.5">
                <Sliders className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <strong className="text-slate-900">Staff Operations Portal:</strong> Dedicated
                  sign-in (<code className="rounded bg-slate-100 px-1">/staff/login</code>) scoped
                  to assigned maintenance tickets only.
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-slate-100 p-2.5">
                <Sliders className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <strong className="text-slate-900">Admin Portal:</strong> Campus-wide visibility,
                  user activation controls, cross-hostel analytics & policy settings.
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
