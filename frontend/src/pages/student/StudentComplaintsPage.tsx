import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  PlusCircle,
  RotateCcw,
  Send,
  UserCog,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { EscalatedBadge, SlaBadge } from '../../components/complaints/ComplaintBadges';
import {
  ComplaintFormInitialValues,
  ComplaintFormModal,
} from '../../components/complaints/ComplaintFormModal';
import {
  ComplaintTimeline,
  ComplaintUpdatesFeed,
} from '../../components/complaints/ComplaintTimeline';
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
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../../config/complaints';
import { useToast } from '../../hooks/useToast';
import { complaintService } from '../../services/complaintService';
import { studentService } from '../../services/studentService';
import {
  ComplaintCategory,
  ComplaintPriority,
  MaintenanceComplaint,
  StudentComplaintStats,
} from '../../types/services';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function StudentComplaintsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [complaints, setComplaints] = useState<MaintenanceComplaint[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [stats, setStats] = useState<StudentComplaintStats>({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    pendingReview: 0,
  });
  const [defaultLocation, setDefaultLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Modals & Detail
  const [formOpen, setFormOpen] = useState(false);
  const [formInitialValues, setFormInitialValues] = useState<
    ComplaintFormInitialValues | undefined
  >(undefined);
  const [selectedComplaint, setSelectedComplaint] = useState<MaintenanceComplaint | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Student Detail Actions
  const [commentText, setCommentText] = useState('');
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [listRes, statsRes, roomRes] = await Promise.all([
        complaintService.getMyComplaints({
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
          q: search,
        }),
        complaintService.getMyStats(),
        studentService.getRoom().catch(() => null),
      ]);
      setComplaints(listRes.complaints);
      setStats(statsRes.stats);
      setHasLoaded(true);
      if (roomRes) {
        setDefaultLocation(`Room ${roomRes.room.roomNumber}, ${roomRes.hostel.name}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your complaints.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, priorityFilter, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Handle deep-links from AI Assistant (?new=1... or ?ticket=TKT-XXXX)
  useEffect(() => {
    const wantsNew = searchParams.get('new');
    const ticketParam = searchParams.get('ticket');

    if (wantsNew === '1') {
      const cat = searchParams.get('category') as ComplaintCategory | null;
      const prio = searchParams.get('priority') as ComplaintPriority | null;
      setFormInitialValues({
        title: searchParams.get('title') || undefined,
        category: cat || undefined,
        priority: prio || undefined,
        description: searchParams.get('description') || undefined,
      });
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    } else if (ticketParam) {
      complaintService
        .getById(ticketParam)
        .then((res) => {
          setSelectedComplaint(res.complaint);
        })
        .catch(() => {
          // Ignore invalid ticket deep-link
        });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleOpenDetail = async (item: MaintenanceComplaint) => {
    setSelectedComplaint(item);
    setCommentText('');
    setReopenOpen(false);
    setReopenReason('');
    setDetailLoading(true);
    try {
      const res = await complaintService.getById(item.id);
      setSelectedComplaint(res.complaint);
    } catch {
      // Keep list snapshot if refresh fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || !commentText.trim() || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await complaintService.addComment(selectedComplaint.id, commentText.trim());
      setSelectedComplaint(res.complaint);
      setCommentText('');
      showToast({ variant: 'success', title: 'Comment added to ticket' });
      void loadData();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed to add comment',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleReopenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await complaintService.reopen(selectedComplaint.id, reopenReason);
      setSelectedComplaint(res.complaint);
      setReopenOpen(false);
      setReopenReason('');
      showToast({
        variant: 'success',
        title: `Complaint ${res.complaint.ticketCode} reopened`,
        description: 'Your Block Warden has been notified.',
      });
      void loadData();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to reopen complaint',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!selectedComplaint || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await complaintService.cancel(selectedComplaint.id, 'Cancelled by student');
      setSelectedComplaint(res.complaint);
      setCancelConfirmOpen(false);
      showToast({
        variant: 'info',
        title: `Complaint ${res.complaint.ticketCode} cancelled`,
      });
      void loadData();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to cancel complaint',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Complaints & Maintenance"
        subtitle="Submit new hostel maintenance tickets and track real-time repair progress"
        breadcrumbs={[
          { label: 'Student Portal', to: '/student/dashboard' },
          { label: 'Complaints & Maintenance' },
        ]}
        actions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<PlusCircle className="h-4 w-4" />}
            onClick={() => {
              setFormInitialValues(undefined);
              setFormOpen(true);
            }}
          >
            New Complaint
          </Button>
        }
      />

      {/* A. Student Complaint Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          title="Total"
          value={stats.total}
          subtitle="All submitted"
          icon={<Wrench className="h-5 w-5" />}
          tone="slate"
        />
        <StatCard
          title="Open"
          value={stats.open}
          subtitle="Active tickets"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          title="Pending Review"
          value={stats.pendingReview}
          subtitle="Awaiting assignment"
          icon={<Clock className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          title="In Progress"
          value={stats.inProgress}
          subtitle="Assigned / active work"
          icon={<UserCog className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          subtitle="Completed & closed"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      {/* B. Filters & Search */}
      <Card padding="sm" className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === 'all'
                ? 'bg-indigo-700 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>
          {COMPLAINT_STATUSES.map((st) => (
            <button
              key={st.value}
              type="button"
              onClick={() => setStatusFilter(st.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === st.value
                  ? 'bg-indigo-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search ticket ID, title, description..."
          />
          <Select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Categories' },
              ...COMPLAINT_CATEGORIES.map((c) => ({ value: c.id, label: c.label })),
            ]}
          />
          <Select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              ...COMPLAINT_PRIORITIES.map((p) => ({ value: p.value, label: p.label })),
            ]}
          />
        </div>
      </Card>

      {/* Complaint List */}
      {loading && !hasLoaded ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState title="Unable to load Complaints" message={error} onRetry={loadData} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No Matching Complaints"
          description="No maintenance complaints match your filters. Submit a new ticket anytime if something needs repair."
          icon={<Wrench className="h-5 w-5" />}
          action={
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusCircle className="h-4 w-4" />}
              onClick={() => {
                setFormInitialValues(undefined);
                setFormOpen(true);
              }}
            >
              Submit Complaint
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {complaints.map((cmp) => (
            <Card key={cmp.id} hoverable>
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-700">
                      {cmp.ticketCode}
                    </span>
                    <Badge variant="slate">{cmp.category}</Badge>
                    <StatusBadge status={cmp.priority} />
                    <StatusBadge status={cmp.status} />
                    <SlaBadge complaint={cmp} />
                    <EscalatedBadge escalated={cmp.escalated} />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{cmp.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2">{cmp.description}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-slate-500">
                    <span>Location: {cmp.location}</span>
                    <span>Submitted: {formatDate(cmp.createdAt)}</span>
                    <span>Updated: {formatRelativeTime(cmp.updatedAt)}</span>
                    {cmp.assignedStaffName && (
                      <span className="inline-flex items-center gap-1 text-indigo-700 font-medium">
                        <UserCog className="h-3.5 w-3.5" />
                        {cmp.assignedStaffName} ({cmp.assignedStaffTrade})
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Eye className="h-3.5 w-3.5" />}
                    onClick={() => void handleOpenDetail(cmp)}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* New Complaint Modal */}
      <ComplaintFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        defaultLocation={defaultLocation}
        initialValues={formInitialValues}
        onCreated={() => {
          void loadData();
        }}
      />

      {/* Complaint Detail Modal */}
      <Modal
        isOpen={Boolean(selectedComplaint)}
        onClose={() => setSelectedComplaint(null)}
        title={
          selectedComplaint
            ? `${selectedComplaint.ticketCode} — ${selectedComplaint.title}`
            : 'Complaint Details'
        }
        description={
          selectedComplaint
            ? `${selectedComplaint.location} • Room ${selectedComplaint.roomNumber}`
            : undefined
        }
        maxWidth="lg"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap gap-2">
              {selectedComplaint &&
                (selectedComplaint.status === 'submitted' ||
                  selectedComplaint.status === 'under_review') && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                    onClick={() => setCancelConfirmOpen(true)}
                    disabled={actionBusy}
                  >
                    Cancel Complaint
                  </Button>
                )}
              {selectedComplaint && selectedComplaint.status === 'resolved' && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5 text-amber-600" />}
                  onClick={() => setReopenOpen((prev) => !prev)}
                  disabled={actionBusy}
                >
                  Reopen Issue
                </Button>
              )}
            </div>
            <Button variant="primary" size="sm" onClick={() => setSelectedComplaint(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedComplaint && (
          <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
            {detailLoading && (
              <p className="text-xs text-indigo-600">Refreshing latest complaint status...</p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="slate">{selectedComplaint.category}</Badge>
              <StatusBadge status={selectedComplaint.priority} />
              <StatusBadge status={selectedComplaint.status} />
              <SlaBadge complaint={selectedComplaint} />
              <EscalatedBadge escalated={selectedComplaint.escalated} />
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed">
              {selectedComplaint.description}
              {selectedComplaint.attachmentNote && (
                <p className="mt-2 text-[11px] text-slate-500">
                  Attachment Note: {selectedComplaint.attachmentNote}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-lg border border-slate-100 p-2.5">
                <p className="text-slate-500">Submitted</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {formatDate(selectedComplaint.createdAt)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 p-2.5">
                <p className="text-slate-500">Demo SLA Target</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {formatDate(selectedComplaint.dueAt)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 p-2.5">
                <p className="text-slate-500">Assigned Technician</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {selectedComplaint.assignedStaffName
                    ? `${selectedComplaint.assignedStaffName} (${selectedComplaint.assignedStaffTrade})`
                    : 'Pending Assignment'}
                </p>
              </div>
            </div>

            {selectedComplaint.resolutionDetails && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs space-y-1">
                <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Resolution Details
                </p>
                <p className="text-emerald-900 font-medium">
                  {selectedComplaint.resolutionDetails.summary}
                </p>
                <p className="text-emerald-800">
                  Work performed: {selectedComplaint.resolutionDetails.workPerformed}
                </p>
                {selectedComplaint.resolutionDetails.materialsUsed && (
                  <p className="text-emerald-700">
                    Materials: {selectedComplaint.resolutionDetails.materialsUsed}
                  </p>
                )}
              </div>
            )}

            {selectedComplaint.rejectionReason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                <span className="font-semibold">Rejection Reason:</span>{' '}
                {selectedComplaint.rejectionReason}
              </div>
            )}

            {reopenOpen && (
              <form
                onSubmit={handleReopenSubmit}
                className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-2.5"
              >
                <p className="text-xs font-semibold text-amber-900">
                  Reopen Resolved Complaint
                </p>
                <Input
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Explain why the issue needs further attention..."
                  minLength={5}
                  maxLength={400}
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setReopenOpen(false)}
                    disabled={actionBusy}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" isLoading={actionBusy}>
                    Confirm Reopen
                  </Button>
                </div>
              </form>
            )}

            {/* Status Timeline */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Complaint Timeline
              </p>
              <ComplaintTimeline history={selectedComplaint.statusHistory} />
            </div>

            {/* Updates & Resident Comments */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Updates & Comments
              </p>
              <ComplaintUpdatesFeed comments={selectedComplaint.comments} />
              {selectedComplaint.status !== 'closed' && selectedComplaint.status !== 'rejected' && (
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Add additional details or follow-up comment..."
                    className="flex-1 h-9 rounded-lg border border-slate-300 px-3 text-xs focus:border-indigo-600 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    leftIcon={<Send className="h-3.5 w-3.5" />}
                    disabled={actionBusy || !commentText.trim()}
                  >
                    Send
                  </Button>
                </form>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={cancelConfirmOpen}
        onClose={() => setCancelConfirmOpen(false)}
        onConfirm={() => void handleConfirmCancel()}
        isLoading={actionBusy}
        title="Cancel this complaint?"
        message="This will mark the complaint as closed before technician assignment. You can submit a new complaint anytime if needed."
        confirmLabel="Cancel Complaint"
        variant="danger"
      />
    </div>
  );
}
