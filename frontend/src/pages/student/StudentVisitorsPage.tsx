import { useCallback, useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  Eye,
  Phone,
  PlusCircle,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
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
  StatCard,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { visitorService } from '../../services/visitorService';
import { VisitorRequest } from '../../types';
import { formatDate, formatDateTime, getLocalTodayInputDate } from '../../utils/formatters';

const VISITOR_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'checked_in', label: 'Checked In' },
  { key: 'checked_out', label: 'Checked Out' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
] as const;

const RELATIONSHIP_OPTIONS = [
  { value: 'Father', label: 'Father' },
  { value: 'Mother', label: 'Mother' },
  { value: 'Sister', label: 'Sister' },
  { value: 'Brother', label: 'Brother' },
  { value: 'Local Guardian', label: 'Local Guardian' },
  { value: 'Academic Guest', label: 'Academic Guest' },
  { value: 'Family Friend', label: 'Family Friend' },
];

export function StudentVisitorsPage() {
  const { showToast } = useToast();

  const fetcher = useCallback(async () => {
    const [visRes, statsRes] = await Promise.all([
      visitorService.getVisitors(),
      visitorService.getStats(),
    ]);
    return { visitors: visRes.visitors, stats: statsRes.stats };
  }, []);

  const { data, loading, error, refetch } = useFetch(fetcher);

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorRequest | null>(null);
  const [cancelTarget, setCancelTarget] = useState<VisitorRequest | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Registration Form State
  const todayStr = getLocalTodayInputDate();
  const [visitorName, setVisitorName] = useState('');
  const [relationship, setRelationship] = useState('Father');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDate, setVisitDate] = useState(todayStr);
  const [expectedArrivalTime, setExpectedArrivalTime] = useState('10:30');
  const [expectedDepartureTime, setExpectedDepartureTime] = useState('13:00');
  const [visitorCount, setVisitorCount] = useState('1');
  const [organization, setOrganization] = useState('');
  const [vehicleInfo, setVehicleInfo] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const visitors = data?.visitors ?? [];
  const stats = data?.stats;

  const filtered = useMemo(() => {
    return visitors.filter((v) => {
      if (statusFilter !== 'all' && v.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          v.visitorCode.toLowerCase().includes(q) ||
          v.visitorName.toLowerCase().includes(q) ||
          v.relationship.toLowerCase().includes(q) ||
          v.purpose.toLowerCase().includes(q) ||
          v.visitorPhone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visitors, statusFilter, search]);

  const resetForm = () => {
    setVisitorName('');
    setRelationship('Father');
    setVisitorPhone('');
    setVisitDate(todayStr);
    setExpectedArrivalTime('10:30');
    setExpectedDepartureTime('13:00');
    setVisitorCount('1');
    setOrganization('');
    setVehicleInfo('');
    setPurpose('');
    setNotes('');
    setFormError('');
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (expectedDepartureTime <= expectedArrivalTime) {
      setFormError('Expected departure time must be later than arrival time.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await visitorService.createVisitor({
        visitorName,
        relationship,
        visitorPhone,
        visitDate,
        expectedArrivalTime,
        expectedDepartureTime,
        visitorCount: Number(visitorCount) || 1,
        organization: organization || undefined,
        vehicleInfo: vehicleInfo || undefined,
        purpose,
        notes: notes || undefined,
      });
      showToast({
        title: `Visitor request ${res.visitor.visitorCode} submitted`,
        description: 'Awaiting hostel warden approval.',
        variant: 'success',
      });
      setRegisterModalOpen(false);
      resetForm();
      await refetch();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to register visitor request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelVisitor = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await visitorService.cancelVisitor(cancelTarget.id);
      showToast({
        title: 'Visitor request cancelled',
        description: `${cancelTarget.visitorCode} has been withdrawn.`,
        variant: 'info',
      });
      setCancelTarget(null);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Failed to cancel visitor request',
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
      <ErrorState title="Unable to load Visitor Requests" message={error} onRetry={refetch} />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Visitor Passes"
        subtitle="Register family or academic visitors and track gate check-in & check-out status"
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Visitors' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => {
              resetForm();
              setRegisterModalOpen(true);
            }}
          >
            Register Visitor
          </Button>
        }
      />

      {stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Passes"
            value={stats.total}
            subtitle="All registered guest visits"
            icon={<Users className="h-5 w-5" />}
            tone="indigo"
          />
          <StatCard
            title="Pending Approval"
            value={stats.pending}
            subtitle="Awaiting warden review"
            icon={<Clock className="h-5 w-5" />}
            tone="amber"
          />
          <StatCard
            title="Approved Passes"
            value={stats.approved}
            subtitle="Ready for reception entry"
            icon={<UserCheck className="h-5 w-5" />}
            tone="emerald"
          />
          <StatCard
            title="Checked In Now"
            value={stats.checkedIn}
            subtitle="Currently inside campus reception"
            icon={<Calendar className="h-5 w-5" />}
            tone="sky"
          />
        </div>
      )}

      <Card padding="sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {VISITOR_FILTERS.map((tab) => (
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
              placeholder="Search visitor name, pass ID, phone..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UserCheck className="h-6 w-6" />}
            title="No Visitor Requests Found"
            description="No visitor passes match your active filter. Register a new parent or guest visit anytime."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((visitor) => {
            const canCancel =
              visitor.status === 'pending' ||
              visitor.status === 'under_review' ||
              visitor.status === 'approved';
            return (
              <Card key={visitor.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo">{visitor.visitorCode}</Badge>
                      <span className="text-sm font-semibold text-slate-900">
                        {visitor.visitorName}
                      </span>
                      <span className="text-xs text-slate-500">
                        ({visitor.relationship}
                        {visitor.visitorCount && visitor.visitorCount > 1
                          ? ` • ${visitor.visitorCount} guests`
                          : ''}
                        )
                      </span>
                    </div>
                    <StatusBadge status={visitor.status} />
                  </div>

                  <p className="mt-2.5 text-sm text-slate-600">{visitor.purpose}</p>

                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatDate(visitor.visitDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {visitor.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {visitor.visitorPhone}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  {visitor.actualCheckInAt && (
                    <div className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-1.5">
                      Checked in: {formatDateTime(visitor.actualCheckInAt)}
                      {visitor.actualCheckOutAt
                        ? ` • Checked out: ${formatDateTime(visitor.actualCheckOutAt)}`
                        : ' (Currently inside hostel reception)'}
                    </div>
                  )}

                  {(visitor.approvalDetails || visitor.rejectionReason) && (
                    <div
                      className={`rounded-lg px-3 py-2 text-xs ${
                        visitor.status === 'rejected'
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-slate-50 text-slate-700 border border-slate-200'
                      }`}
                    >
                      <span className="font-semibold text-slate-900">
                        {visitor.reviewedBy ? `${visitor.reviewedBy}: ` : 'Remarks: '}
                      </span>
                      {visitor.rejectionReason || visitor.approvalDetails}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelectedVisitor(visitor)}
                    >
                      Details
                    </Button>
                    {canCancel && (
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                        onClick={() => setCancelTarget(visitor)}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Register Visitor Modal */}
      <Modal
        isOpen={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        title="Register Visitor Pass"
        description="Pre-register parents, guardians, or academic guests for hostel reception approval"
        maxWidth="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRegisterModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="visitor-register-form" isLoading={submitting}>
              Submit Visitor Request
            </Button>
          </div>
        }
      >
        <form id="visitor-register-form" onSubmit={handleRegisterSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="visitor-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Visitor Full Name <span className="text-rose-500">*</span>
              </label>
              <Input
                id="visitor-name"
                required
                minLength={2}
                placeholder="e.g., Anita Sharma"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="visitor-rel" className="block text-xs font-semibold text-slate-700 mb-1">
                Relationship <span className="text-rose-500">*</span>
              </label>
              <Select
                id="visitor-rel"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                options={RELATIONSHIP_OPTIONS}
              />
            </div>

            <div>
              <label htmlFor="visitor-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Visitor Phone Number <span className="text-rose-500">*</span>
              </label>
              <Input
                id="visitor-phone"
                required
                placeholder="+91 98111 22334"
                value={visitorPhone}
                onChange={(e) => setVisitorPhone(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="visitor-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Visit Date <span className="text-rose-500">*</span>
              </label>
              <Input
                id="visitor-date"
                type="date"
                required
                min={todayStr}
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="visitor-arrival" className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Arrival <span className="text-rose-500">*</span>
              </label>
              <Input
                id="visitor-arrival"
                type="time"
                required
                value={expectedArrivalTime}
                onChange={(e) => setExpectedArrivalTime(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="visitor-departure" className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Departure <span className="text-rose-500">*</span>
              </label>
              <Input
                id="visitor-departure"
                type="time"
                required
                value={expectedDepartureTime}
                onChange={(e) => setExpectedDepartureTime(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="visitor-count" className="block text-xs font-semibold text-slate-700 mb-1">
                Number of Visitors
              </label>
              <Select
                id="visitor-count"
                value={visitorCount}
                onChange={(e) => setVisitorCount(e.target.value)}
                options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} Person(s)` }))}
              />
            </div>

            <div>
              <label htmlFor="visitor-vehicle" className="block text-xs font-semibold text-slate-700 mb-1">
                Vehicle Registration (Optional)
              </label>
              <Input
                id="visitor-vehicle"
                placeholder="e.g., TN-09-AB-1234"
                value={vehicleInfo}
                onChange={(e) => setVehicleInfo(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="visitor-purpose" className="block text-xs font-semibold text-slate-700 mb-1">
              Purpose of Visit <span className="text-rose-500">*</span>
            </label>
            <Input
              id="visitor-purpose"
              required
              minLength={5}
              placeholder="e.g., Dropping semester luggage & parent check-in"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="visitor-org" className="block text-xs font-semibold text-slate-700 mb-1">
                Organization / City (Optional)
              </label>
              <Input
                id="visitor-org"
                placeholder="e.g., Bengaluru / TCS"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="visitor-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Additional Notes (Optional)
              </label>
              <Input
                id="visitor-notes"
                placeholder="Any gate instructions for reception"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Visitor Detail & History Modal */}
      <Modal
        isOpen={Boolean(selectedVisitor)}
        onClose={() => setSelectedVisitor(null)}
        title={`Visitor Pass ${selectedVisitor?.visitorCode ?? ''}`}
        description={
          selectedVisitor
            ? `${selectedVisitor.visitorName} (${selectedVisitor.relationship}) • ${selectedVisitor.visitDate}`
            : ''
        }
        footer={
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setSelectedVisitor(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedVisitor && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">Current Pass Status</span>
              <StatusBadge status={selectedVisitor.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <div>
                <p className="text-slate-500">Host Student & Room</p>
                <p className="font-semibold text-slate-900">
                  {selectedVisitor.studentName} • {selectedVisitor.roomNumber}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Time Window</p>
                <p className="font-semibold text-slate-900">{selectedVisitor.timeSlot}</p>
              </div>
              <div>
                <p className="text-slate-500">Phone</p>
                <p className="font-semibold text-slate-900">{selectedVisitor.visitorPhone}</p>
              </div>
              <div>
                <p className="text-slate-500">Vehicle / Org</p>
                <p className="font-semibold text-slate-900">
                  {selectedVisitor.vehicleInfo || selectedVisitor.organization || 'None specified'}
                </p>
              </div>
            </div>

            {selectedVisitor.history && selectedVisitor.history.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Activity & Gate Log
                </p>
                <div className="space-y-2">
                  {selectedVisitor.history.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{h.action}</span>
                        <span className="text-slate-400">{formatDateTime(h.timestamp)}</span>
                      </div>
                      <p className="text-slate-500">By {h.actor}</p>
                      {h.note && <p className="mt-1 text-slate-700">{h.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        title="Cancel Visitor Pass?"
        message={`Are you sure you want to cancel visitor request ${cancelTarget?.visitorCode} for ${cancelTarget?.visitorName}?`}
        confirmLabel="Cancel Visitor Pass"
        variant="danger"
        isLoading={cancelling}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelVisitor}
      />
    </div>
  );
}
