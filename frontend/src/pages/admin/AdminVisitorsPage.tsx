import { useCallback, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { hostelService } from '../../services/hostelService';
import { visitorService } from '../../services/visitorService';
import { VisitorRequest } from '../../types';
import { formatDate, formatDateTime } from '../../utils/formatters';

export function AdminVisitorsPage() {
  const { showToast } = useToast();

  const [hostelFilter, setHostelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  const [rejectTarget, setRejectTarget] = useState<VisitorRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetcher = useCallback(async () => {
    const [hostelsRes, visRes, statsRes] = await Promise.all([
      hostelService.getHostels(),
      visitorService.getVisitors(),
      visitorService.getStats(),
    ]);
    return { hostels: hostelsRes.hostels, visitors: visRes.visitors, stats: statsRes.stats };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const hostels = data?.hostels ?? [];
  const visitors = data?.visitors ?? [];
  const stats = data?.stats;

  const filtered = useMemo(() => {
    return visitors.filter((v) => {
      if (hostelFilter !== 'all' && v.hostelId !== hostelFilter) return false;
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (dateFilter && v.visitDate !== dateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          v.visitorCode.toLowerCase().includes(q) ||
          v.visitorName.toLowerCase().includes(q) ||
          v.studentName.toLowerCase().includes(q) ||
          v.hostelName.toLowerCase().includes(q) ||
          v.roomNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visitors, hostelFilter, statusFilter, dateFilter, search]);

  const checkedInNow = useMemo(() => visitors.filter((v) => v.status === 'checked_in'), [visitors]);

  const handleAction = async (
    action: 'approve' | 'checkIn' | 'checkOut',
    v: VisitorRequest
  ) => {
    if (busyId) return;
    setBusyId(v.id);
    try {
      if (action === 'approve') {
        await visitorService.reviewVisitor(v.id, {
          decision: 'approve',
          remarks: 'Approved by Hostel Administration.',
        });
        showToast({ title: `Approved ${v.visitorCode}`, variant: 'success' });
      } else if (action === 'checkIn') {
        await visitorService.checkInVisitor(v.id);
        showToast({ title: `Checked in ${v.visitorName}`, variant: 'success' });
      } else {
        await visitorService.checkOutVisitor(v.id);
        showToast({ title: `Checked out ${v.visitorName}`, variant: 'success' });
      }
      await refetch();
    } catch (err) {
      showToast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      await visitorService.reviewVisitor(rejectTarget.id, {
        decision: 'reject',
        rejectionReason,
      });
      showToast({ title: `Rejected visitor pass ${rejectTarget.visitorCode}`, variant: 'info' });
      setRejectTarget(null);
      setRejectionReason('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Reject failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !stats) {
    return <ErrorState title="Unable to load Visitor Oversight" message={error || 'Error'} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Visitor Oversight"
        subtitle="System-wide visitor requests, live reception occupancy & security check-in/out audit log"
        breadcrumbs={[
          { label: 'Admin Portal', to: '/admin/dashboard' },
          { label: 'Visitors' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Visitor Passes"
          value={stats.total}
          subtitle="Across all campus hostels"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="Pending Approvals"
          value={stats.pending}
          subtitle="Awaiting hostel review"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Currently Checked In"
          value={stats.checkedIn}
          subtitle="Active visitors inside blocks"
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Completed Visits"
          value={stats.checkedOut}
          subtitle="Checked-out gate records"
          icon={<UserCheck className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* Currently Checked In Panel */}
      {checkedInNow.length > 0 && (
        <Card>
          <CardHeader
            title={`Currently Checked-In Visitors (${checkedInNow.length})`}
            subtitle="Visitors currently present at hostel blocks"
            action={<Badge variant="sky" dot>Live Presence</Badge>}
          />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {checkedInNow.map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {v.visitorName} ({v.visitorCode})
                  </p>
                  <p className="text-slate-600">
                    Host: {v.studentName} • {v.hostelName} ({v.roomNumber})
                  </p>
                  <p className="text-sky-800 mt-0.5">
                    Checked in: {v.actualCheckInAt ? formatDateTime(v.actualCheckInAt) : 'Logged'}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<LogOut className="h-3.5 w-3.5" />}
                  onClick={() => handleAction('checkOut', v)}
                >
                  Check Out
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filters */}
      <Card padding="sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <SearchInput
            placeholder="Search visitor, pass code, student..."
            value={search}
            onChange={setSearch}
          />
          <Select
            value={hostelFilter}
            onChange={(e) => setHostelFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Hostels' },
              ...hostels.map((h) => ({ value: h.id, label: h.name })),
            ]}
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'pending', label: 'Pending' },
              { value: 'under_review', label: 'Under Review' },
              { value: 'approved', label: 'Approved' },
              { value: 'checked_in', label: 'Checked In' },
              { value: 'checked_out', label: 'Checked Out' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
          <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UserCheck className="h-6 w-6" />}
            title="No Visitor Records Match"
            description="Adjust hostel, status, or date filters to view campus visitor records."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((v) => (
            <Card key={v.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="indigo">{v.visitorCode}</Badge>
                  <span className="text-sm font-bold text-slate-900">
                    {v.visitorName} ({v.relationship})
                  </span>
                  <StatusBadge status={v.status} />
                </div>
                <span className="text-xs text-slate-500">
                  {formatDate(v.visitDate)} • {v.timeSlot}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-4 rounded-xl bg-slate-50 p-3">
                <div>
                  <span className="text-slate-400 block">Hostel & Room</span>
                  <strong className="text-slate-900">
                    {v.hostelName} • {v.roomNumber}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Host Resident</span>
                  <strong className="text-slate-900">{v.studentName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Phone</span>
                  <strong className="text-slate-900">{v.visitorPhone}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Gate Log</span>
                  <strong className="text-slate-900">
                    {v.actualCheckOutAt
                      ? `Out ${formatDateTime(v.actualCheckOutAt)}`
                      : v.actualCheckInAt
                        ? `In ${formatDateTime(v.actualCheckInAt)}`
                        : v.purpose}
                  </strong>
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                {(v.status === 'pending' || v.status === 'under_review') && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={Boolean(busyId)}
                      leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                      onClick={() => {
                        setRejectTarget(v);
                        setRejectionReason('');
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      isLoading={busyId === v.id}
                      disabled={Boolean(busyId)}
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                      onClick={() => handleAction('approve', v)}
                    >
                      Approve
                    </Button>
                  </>
                )}
                {v.status === 'approved' && (
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={busyId === v.id}
                    disabled={Boolean(busyId)}
                    leftIcon={<LogIn className="h-3.5 w-3.5" />}
                    onClick={() => handleAction('checkIn', v)}
                  >
                    Check In
                  </Button>
                )}
                {v.status === 'checked_in' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    isLoading={busyId === v.id}
                    disabled={Boolean(busyId)}
                    leftIcon={<LogOut className="h-3.5 w-3.5" />}
                    onClick={() => handleAction('checkOut', v)}
                  >
                    Check Out
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Visitor ${rejectTarget?.visitorCode ?? ''}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="admin-vis-reject" variant="danger" isLoading={submitting}>
              Reject Visitor Pass
            </Button>
          </div>
        }
      >
        <form id="admin-vis-reject" onSubmit={handleReject} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mandatory Rejection Reason *
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
