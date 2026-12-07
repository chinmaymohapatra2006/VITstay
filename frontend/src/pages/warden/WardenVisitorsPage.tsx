import { useCallback, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Phone,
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
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { visitorService } from '../../services/visitorService';
import { VisitorRequest } from '../../types';
import { formatDate, formatDateTime } from '../../utils/formatters';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending Review' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'checked_in', label: 'Checked In Now' },
  { key: 'checked_out', label: 'Checked Out' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

export function WardenVisitorsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  // Reject Modal & Busy Guard
  const [rejectTarget, setRejectTarget] = useState<VisitorRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetcher = useCallback(async () => {
    const [visRes, statsRes] = await Promise.all([
      visitorService.getVisitors(),
      visitorService.getStats(),
    ]);
    return { visitors: visRes.visitors, stats: statsRes.stats };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const visitors = data?.visitors ?? [];
  const stats = data?.stats;

  const filtered = useMemo(() => {
    return visitors.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (dateFilter && v.visitDate !== dateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          v.visitorCode.toLowerCase().includes(q) ||
          v.visitorName.toLowerCase().includes(q) ||
          v.studentName.toLowerCase().includes(q) ||
          (v.registrationNumber ?? '').toLowerCase().includes(q) ||
          v.roomNumber.toLowerCase().includes(q) ||
          v.visitorPhone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visitors, statusFilter, dateFilter, search]);

  const handleApprove = async (v: VisitorRequest) => {
    if (busyId) return;
    setBusyId(v.id);
    try {
      await visitorService.reviewVisitor(v.id, {
        decision: 'approve',
        remarks: `Gate pass approved by ${user?.fullName}; report at reception with photo ID.`,
      });
      showToast({
        title: `Approved visitor pass ${v.visitorCode}`,
        description: `Gate clearance granted for ${v.visitorName}.`,
        variant: 'success',
      });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to approve visitor',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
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
        title: 'Unable to reject visitor',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckIn = async (v: VisitorRequest) => {
    if (busyId) return;
    setBusyId(v.id);
    try {
      await visitorService.checkInVisitor(v.id, 'Photo ID verified at block reception');
      showToast({ title: `${v.visitorName} (${v.visitorCode}) checked in`, variant: 'success' });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Check-in failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckOut = async (v: VisitorRequest) => {
    if (busyId) return;
    setBusyId(v.id);
    try {
      await visitorService.checkOutVisitor(v.id, 'Departed hostel campus');
      showToast({ title: `${v.visitorName} (${v.visitorCode}) checked out`, variant: 'success' });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Check-out failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error || !stats) {
    return <ErrorState title="Unable to load Visitors" message={error || 'Error'} onRetry={refetch} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visitor Approvals & Gate Control"
        subtitle={`Scoped visitor pass review and reception check-in/out console for ${user?.fullName}`}
        breadcrumbs={[
          { label: 'Warden Portal', to: '/warden/dashboard' },
          { label: 'Visitor Management' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Pending Approvals"
          value={stats.pending}
          subtitle="Awaiting gate clearance"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Approved Passes"
          value={stats.approved}
          subtitle="Cleared for arrival"
          icon={<UserCheck className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Currently Checked In"
          value={stats.checkedIn}
          subtitle="Active inside hostel wing"
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Checked Out"
          value={stats.checkedOut}
          subtitle="Completed visits logged"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
      </div>

      <Card padding="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full sm:w-40"
            />
            <SearchInput
              placeholder="Search visitor, student, room..."
              value={search}
              onChange={setSearch}
              className="w-full sm:w-64"
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UserCheck className="h-6 w-6" />}
            title="No Visitor Passes Found"
            description="No scoped visitor requests match the active filters."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((v) => {
            const canReview = v.status === 'pending' || v.status === 'under_review';
            const canCheckIn = v.status === 'approved';
            const canCheckOut = v.status === 'checked_in';
            return (
              <Card key={v.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="indigo">{v.visitorCode}</Badge>
                    <span className="text-sm font-bold text-slate-900">
                      {v.visitorName} ({v.relationship})
                    </span>
                    <StatusBadge status={v.status} />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{formatDate(v.visitDate)}</span>
                    <span>•</span>
                    <span>{v.timeSlot}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <p className="text-slate-500">Host Resident</p>
                    <p className="font-semibold text-slate-900">
                      {v.studentName} • {v.roomNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Visitor Contact</p>
                    <p className="font-semibold text-slate-900 inline-flex items-center gap-1">
                      <Phone className="h-3 w-3 text-slate-400" /> {v.visitorPhone}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Purpose</p>
                    <p className="font-medium text-slate-800">{v.purpose}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Gate Timestamp</p>
                    <p className="font-medium text-slate-800">
                      {v.actualCheckOutAt
                        ? `Out: ${formatDateTime(v.actualCheckOutAt)}`
                        : v.actualCheckInAt
                          ? `In: ${formatDateTime(v.actualCheckInAt)}`
                          : v.vehicleInfo
                            ? `Vehicle: ${v.vehicleInfo}`
                            : 'Awaiting arrival'}
                    </p>
                  </div>
                </div>

                {(v.approvalDetails || v.rejectionReason) && (
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">Remarks:</strong>{' '}
                    {v.rejectionReason || v.approvalDetails}
                  </p>
                )}

                {(canReview || canCheckIn || canCheckOut) && (
                  <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                    {canReview && (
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
                          onClick={() => handleApprove(v)}
                        >
                          Approve Pass
                        </Button>
                      </>
                    )}
                    {canCheckIn && (
                      <Button
                        size="sm"
                        variant="primary"
                        isLoading={busyId === v.id}
                        disabled={Boolean(busyId)}
                        leftIcon={<LogIn className="h-3.5 w-3.5" />}
                        onClick={() => handleCheckIn(v)}
                      >
                        Check In Visitor
                      </Button>
                    )}
                    {canCheckOut && (
                      <Button
                        size="sm"
                        variant="secondary"
                        isLoading={busyId === v.id}
                        disabled={Boolean(busyId)}
                        leftIcon={<LogOut className="h-3.5 w-3.5" />}
                        onClick={() => handleCheckOut(v)}
                      >
                        Check Out Visitor
                      </Button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Visitor Pass ${rejectTarget?.visitorCode ?? ''}`}
        description={`Visitor: ${rejectTarget?.visitorName} for ${rejectTarget?.studentName}`}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" form="reject-visitor-form" variant="danger" isLoading={submitting}>
              Confirm Rejection
            </Button>
          </div>
        }
      >
        <form id="reject-visitor-form" onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mandatory Rejection Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Provide reason (e.g., outside permitted visiting hours, curfew restriction)..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
