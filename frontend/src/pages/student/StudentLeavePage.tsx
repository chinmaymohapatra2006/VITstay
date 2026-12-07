import { useCallback, useMemo, useState } from 'react';
import { Calendar, DoorOpen, MapPin, PlusCircle, XCircle } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { serviceDataService } from '../../services/serviceDataService';
import { LeaveRequest, LeaveType } from '../../types/services';
import { formatDate, getLocalTodayInputDate } from '../../utils/formatters';

const LEAVE_STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'completed', label: 'Completed' },
] as const;

const LEAVE_TYPE_OPTIONS: { value: LeaveType; label: string }[] = [
  { value: 'Weekend Outpass', label: 'Weekend Outpass' },
  { value: 'Home Visit', label: 'Home Visit' },
  { value: 'Medical Leave', label: 'Medical Leave' },
  { value: 'Academic Event', label: 'Academic Event' },
];

export function StudentLeavePage() {
  const { showToast } = useToast();
  const fetcher = useCallback(() => serviceDataService.getLeaveRequests(), []);
  const { data, loading, error, refetch } = useFetch(fetcher);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  const todayStr = getLocalTodayInputDate();
  const [leaveType, setLeaveType] = useState<LeaveType>('Weekend Outpass');
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [departureTime, setDepartureTime] = useState('04:00 PM');
  const [returnTime, setReturnTime] = useState('08:30 PM');
  const [destination, setDestination] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [cancelTarget, setCancelTarget] = useState<LeaveRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const leaves = useMemo(() => data?.leaveRequests ?? [], [data]);

  const filtered = useMemo(() => {
    return leaves.filter((lv) => {
      if (statusFilter !== 'all' && lv.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          lv.requestCode.toLowerCase().includes(q) ||
          lv.leaveType.toLowerCase().includes(q) ||
          lv.destination.toLowerCase().includes(q) ||
          lv.reason.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leaves, statusFilter, search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (toDate < fromDate) {
      setFormError('Return date cannot be earlier than departure date.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await serviceDataService.createLeaveRequest({
        leaveType,
        fromDate,
        toDate,
        departureTime: departureTime || undefined,
        returnTime: returnTime || undefined,
        destination,
        reason,
      });
      showToast({
        title: `Outpass ${res.leaveRequest.requestCode} submitted`,
        description: 'Sent to your Block Warden for approval.',
        variant: 'success',
      });
      setApplyModalOpen(false);
      setDestination('');
      setReason('');
      await refetch();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit leave request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await serviceDataService.cancelLeaveRequest(cancelTarget.id);
      showToast({ title: `Cancelled outpass ${cancelTarget.requestCode}`, variant: 'info' });
      setCancelTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to cancel outpass',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <DashboardSkeleton />;
  if (error) {
    return (
      <ErrorState
        title="Unable to load Leave & Outpass Records"
        message={error}
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave / Outpass"
        subtitle="Apply for weekend outpasses, home visits, medical or academic leaves and track warden approvals"
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Leave / Outpass' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => {
              setFormError('');
              setApplyModalOpen(true);
            }}
          >
            Apply Leave / Outpass
          </Button>
        }
      />

      <Card padding="sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {LEAVE_STATUS_FILTERS.map((tab) => (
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
          <div className="w-full md:w-72">
            <SearchInput
              placeholder="Search outpass ID, destination..."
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
            description="No outpass records match your current filter."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((lv) => (
            <Card key={lv.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="indigo">{lv.requestCode}</Badge>
                  <span className="text-sm font-semibold text-slate-900">{lv.leaveType}</span>
                  <StatusBadge status={lv.status} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    Applied {formatDate(lv.createdAt)}
                  </span>
                  {lv.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                      onClick={() => setCancelTarget(lv)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    Destination: <strong className="text-slate-900">{lv.destination}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    {formatDate(lv.fromDate)} ({lv.departureTime || 'Morning'}) →{' '}
                    {formatDate(lv.toDate)} ({lv.returnTime || 'Evening'})
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700">{lv.reason}</p>

              {lv.wardenRemarks && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">
                    {lv.reviewedBy ? `${lv.reviewedBy}: ` : 'Warden Remarks: '}
                  </span>
                  {lv.wardenRemarks}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title="Apply for Leave / Outpass"
        description="Submit a leave or weekend outpass request to your Block Warden"
        maxWidth="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setApplyModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="student-leave-form" isLoading={submitting}>
              Submit Outpass Request
            </Button>
          </div>
        }
      >
        <form id="student-leave-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="leave-type" className="block text-xs font-semibold text-slate-700 mb-1">
                Leave Type *
              </label>
              <Select
                id="leave-type"
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                options={LEAVE_TYPE_OPTIONS}
              />
            </div>
            <div>
              <label htmlFor="leave-destination" className="block text-xs font-semibold text-slate-700 mb-1">
                Destination *
              </label>
              <Input
                id="leave-destination"
                required
                minLength={3}
                placeholder="e.g., Bengaluru (Family Residence)"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="leave-from-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Departure Date *
              </label>
              <Input
                id="leave-from-date"
                type="date"
                required
                min={todayStr}
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="leave-to-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Return Date *
              </label>
              <Input
                id="leave-to-date"
                type="date"
                required
                min={fromDate}
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="leave-departure-time" className="block text-xs font-semibold text-slate-700 mb-1">
                Departure Time
              </label>
              <Input
                id="leave-departure-time"
                placeholder="e.g., 04:00 PM"
                value={departureTime}
                onChange={(e) => setDepartureTime(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="leave-return-time" className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Return Time
              </label>
              <Input
                id="leave-return-time"
                placeholder="e.g., 08:30 PM"
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="leave-reason" className="block text-xs font-semibold text-slate-700 mb-1">
              Reason *
            </label>
            <textarea
              id="leave-reason"
              rows={3}
              required
              minLength={6}
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the purpose of your leave or outpass..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Outpass Request?"
        message={`Withdraw leave request ${cancelTarget?.requestCode}?`}
        confirmLabel="Cancel Outpass"
        variant="danger"
        isLoading={cancelling}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />
    </div>
  );
}
