import { useCallback, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  DoorOpen,
  MapPin,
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
  Modal,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { serviceDataService } from '../../services/serviceDataService';
import { LeaveRequest } from '../../types/services';
import { formatDate } from '../../utils/formatters';

interface LeaveApprovalsPanelProps {
  portalLabel: string;
  dashboardPath: string;
  subtitle: string;
}

export function LeaveApprovalsPanel({
  portalLabel,
  dashboardPath,
  subtitle,
}: LeaveApprovalsPanelProps) {
  const { showToast } = useToast();
  const fetcher = useCallback(() => serviceDataService.getLeaveRequests(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [reviewTarget, setReviewTarget] = useState<LeaveRequest | null>(null);
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const leaves = useMemo(() => data?.leaveRequests ?? [], [data]);

  const filtered = useMemo(() => {
    return leaves.filter((lv) => {
      if (statusFilter !== 'all' && lv.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          lv.requestCode.toLowerCase().includes(q) ||
          lv.studentName.toLowerCase().includes(q) ||
          lv.registrationNumber.toLowerCase().includes(q) ||
          lv.destination.toLowerCase().includes(q) ||
          lv.roomNumber.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leaves, statusFilter, search]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    try {
      await serviceDataService.reviewLeaveRequest(reviewTarget.id, {
        decision,
        remarks: remarks.trim() || undefined,
      });
      showToast({
        title: `${reviewTarget.requestCode} ${decision === 'approve' ? 'approved' : 'rejected'}`,
        variant: decision === 'approve' ? 'success' : 'info',
      });
      setReviewTarget(null);
      setRemarks('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to process leave decision',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return <ErrorState title="Unable to load Leave Requests" message={error} onRetry={refetch} />;
  }

  const pendingCount = leaves.filter((l) => l.status === 'pending').length;
  const approvedCount = leaves.filter((l) => l.status === 'approved').length;
  const rejectedCount = leaves.filter((l) => l.status === 'rejected').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave & Outpass Approvals"
        subtitle={subtitle}
        breadcrumbs={[
          { label: portalLabel, to: dashboardPath },
          { label: 'Leave Approvals' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Pending Review"
          value={pendingCount}
          subtitle="Awaiting hostel decision"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Approved Passes"
          value={approvedCount}
          subtitle="Cleared outpass requests"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          title="Rejected"
          value={rejectedCount}
          subtitle="Declined with remarks"
          icon={<XCircle className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      <Card padding="sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {['all', 'pending', 'approved', 'rejected', 'cancelled', 'completed'].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === key
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
          <div className="w-full md:w-72">
            <SearchInput
              placeholder="Search student, reg no, destination..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<DoorOpen className="h-6 w-6" />}
            title="No Leave Requests Found"
            description="No outpass requests match your current filter."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((lv) => (
            <Card key={lv.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="indigo">{lv.requestCode}</Badge>
                  <span className="text-sm font-bold text-slate-900">
                    {lv.studentName} ({lv.registrationNumber})
                  </span>
                  <Badge variant="slate">{lv.leaveType}</Badge>
                  <StatusBadge status={lv.status} />
                </div>
                <span className="text-xs text-slate-500">
                  {lv.hostelName} • Room {lv.roomNumber}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 text-xs text-slate-600 sm:grid-cols-2">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    Destination: <strong className="text-slate-900">{lv.destination}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    {formatDate(lv.fromDate)} → {formatDate(lv.toDate)}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700">{lv.reason}</p>

              {lv.wardenRemarks && (
                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                  <strong>{lv.reviewedBy || 'Remarks'}:</strong> {lv.wardenRemarks}
                </p>
              )}

              {lv.status === 'pending' && (
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                    onClick={() => {
                      setReviewTarget(lv);
                      setDecision('reject');
                      setRemarks('');
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setReviewTarget(lv);
                      setDecision('approve');
                      setRemarks('');
                    }}
                  >
                    Approve Outpass
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`${decision === 'approve' ? 'Approve' : 'Reject'} Outpass ${reviewTarget?.requestCode ?? ''}`}
        description={
          reviewTarget
            ? `${reviewTarget.studentName} • ${reviewTarget.leaveType} to ${reviewTarget.destination}`
            : ''
        }
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="leave-review-form"
              variant={decision === 'reject' ? 'danger' : 'primary'}
              isLoading={submitting}
            >
              {decision === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
            </Button>
          </div>
        }
      >
        <form id="leave-review-form" onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {decision === 'reject' ? 'Mandatory Rejection Remarks *' : 'Approval Remarks (Optional)'}
            </label>
            <textarea
              rows={3}
              required={decision === 'reject'}
              minLength={decision === 'reject' ? 4 : 0}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={
                decision === 'reject'
                  ? 'Explain why this outpass cannot be approved...'
                  : 'e.g., Parent consent verified; return before hostel curfew.'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
