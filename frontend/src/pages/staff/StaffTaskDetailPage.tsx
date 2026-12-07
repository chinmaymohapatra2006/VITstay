import { useCallback, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  MapPin,
  MessageSquarePlus,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorState,
  Input,
  Modal,
  Select,
  StatusBadge,
} from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../hooks/useToast';
import { staffService } from '../../services/staffService';
import { formatDate, formatDateTime } from '../../utils/formatters';

const HOLD_REASONS = [
  { value: 'Waiting for spare parts', label: 'Waiting for spare parts' },
  { value: 'Requires electrician / specialist', label: 'Requires electrician / specialist' },
  { value: 'Room access unavailable', label: 'Room access unavailable' },
  { value: 'Waiting for external vendor', label: 'Waiting for external vendor' },
  { value: 'Requires Warden approval', label: 'Requires Warden approval' },
  { value: 'Other', label: 'Other' },
];

export function StaffTaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const fetcher = useCallback(() => staffService.getTaskDetail(id || ''), [id]);
  const { data, loading, error, refetch } = useFetch(fetcher);

  const [actionBusy, setActionBusy] = useState(false);

  // Progress Note Form
  const [progressNote, setProgressNote] = useState('');
  const [visibleToStudent, setVisibleToStudent] = useState(true);
  const [savingNote, setSavingNote] = useState(false);

  // Hold Modal
  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [holdReason, setHoldReason] = useState('Waiting for spare parts');
  const [holdDetails, setHoldDetails] = useState('');
  const [holdResumeDate, setHoldResumeDate] = useState('');
  const [submittingHold, setSubmittingHold] = useState(false);

  // Resolution Modal
  const [resModalOpen, setResModalOpen] = useState(false);
  const [resSummary, setResSummary] = useState('');
  const [resWorkPerformed, setResWorkPerformed] = useState('');
  const [resMaterials, setResMaterials] = useState('');
  const [resRemarks, setResRemarks] = useState('');
  const [submittingRes, setSubmittingRes] = useState(false);

  if (loading) return <DashboardSkeleton />;
  if (error || !data?.task) {
    return (
      <ErrorState
        title="Unable to load Work Order"
        message={error || 'Task not found or not assigned to your staff account.'}
        onRetry={refetch}
      />
    );
  }

  const task = data.task;

  const handleAcknowledge = async () => {
    setActionBusy(true);
    try {
      await staffService.acknowledgeTask(task.id);
      showToast({ title: `Acknowledged ${task.ticketCode}`, variant: 'success' });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Acknowledge failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleStartWork = async () => {
    setActionBusy(true);
    try {
      await staffService.startTask(task.id);
      showToast({ title: `Work started on ${task.ticketCode}`, variant: 'success' });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to start work',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleResumeWork = async () => {
    setActionBusy(true);
    try {
      await staffService.resumeTask(task.id);
      showToast({ title: `Resumed work on ${task.ticketCode}`, variant: 'success' });
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to resume work',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (progressNote.trim().length < 4) {
      showToast({
        title: 'Progress note is too short',
        description: 'Please enter at least 4 characters before saving.',
        variant: 'error',
      });
      return;
    }
    setSavingNote(true);
    try {
      await staffService.addProgressNote(task.id, progressNote.trim(), visibleToStudent);
      showToast({ title: 'Work progress note recorded', variant: 'success' });
      setProgressNote('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Failed to save progress note',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handleHoldSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingHold(true);
    try {
      await staffService.holdTask(task.id, {
        reason: holdReason,
        details: holdDetails || undefined,
        expectedResumeDate: holdResumeDate || undefined,
      });
      showToast({ title: `${task.ticketCode} placed on hold`, variant: 'info' });
      setHoldModalOpen(false);
      setHoldDetails('');
      setHoldResumeDate('');
      await refetch();
    } catch (err) {
      showToast({
        title: 'Unable to place task on hold',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmittingHold(false);
    }
  };

  const handleResolutionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRes(true);
    try {
      await staffService.submitResolution(task.id, {
        summary: resSummary,
        workPerformed: resWorkPerformed,
        materialsUsed: resMaterials || undefined,
        remarks: resRemarks || undefined,
      });
      showToast({
        title: `Resolution submitted for ${task.ticketCode}`,
        description: 'Sent to Hostel Warden for final verification.',
        variant: 'success',
      });
      setResModalOpen(false);
      await refetch();
    } catch (err) {
      showToast({
        title: 'Resolution submission failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setSubmittingRes(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${task.ticketCode} — ${task.title}`}
        subtitle={`${task.category} • ${task.hostelName} • Room ${task.roomNumber}`}
        breadcrumbs={[
          { label: 'Staff Portal', to: '/staff/dashboard' },
          { label: 'My Tasks', to: '/staff/tasks' },
          { label: task.ticketCode },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => navigate('/staff/tasks')}
            >
              Back to Tasks
            </Button>

            {task.status === 'assigned' && (
              <Button
                size="sm"
                variant="outline"
                isLoading={actionBusy}
                leftIcon={<ClipboardCheck className="h-4 w-4" />}
                onClick={handleAcknowledge}
              >
                Acknowledge Assignment
              </Button>
            )}

            {(task.status === 'assigned' || task.status === 'acknowledged') && (
              <Button
                size="sm"
                variant="primary"
                isLoading={actionBusy}
                leftIcon={<PlayCircle className="h-4 w-4" />}
                onClick={handleStartWork}
              >
                Start Work
              </Button>
            )}

            {(task.status === 'acknowledged' || task.status === 'in_progress') && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<PauseCircle className="h-4 w-4 text-amber-600" />}
                onClick={() => setHoldModalOpen(true)}
              >
                Place On Hold
              </Button>
            )}

            {task.status === 'on_hold' && (
              <Button
                size="sm"
                variant="primary"
                isLoading={actionBusy}
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={handleResumeWork}
              >
                Resume Work
              </Button>
            )}

            {task.status === 'in_progress' && (
              <Button
                size="sm"
                variant="primary"
                className="bg-emerald-700 hover:bg-emerald-800 border-emerald-700"
                leftIcon={<FileCheck2 className="h-4 w-4" />}
                onClick={() => setResModalOpen(true)}
              >
                Submit Resolution
              </Button>
            )}
          </div>
        }
      />

      {/* Status & Callouts */}
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={task.status} />
        <StatusBadge status={task.priority} />
        <Badge variant="slate">{task.category}</Badge>
        {task.isOverdue && (
          <Badge variant="rose" dot>
            Overdue SLA
          </Badge>
        )}
        {task.acknowledgedAt && (
          <Badge variant="indigo">Acknowledged {formatDateTime(task.acknowledgedAt)}</Badge>
        )}
      </div>

      {(task.reopenedCount > 0 || task.wardenReviewRemarks) && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <div>
            <p className="font-bold">
              {task.reopenedCount > 0
                ? `Reopened Work Order (Reopened ${task.reopenedCount} time${task.reopenedCount > 1 ? 's' : ''})`
                : 'Warden Revision Remarks'}
            </p>
            <p className="mt-0.5">{task.wardenReviewRemarks || task.lastReopenReason}</p>
          </div>
        </div>
      )}

      {task.status === 'on_hold' && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <PauseCircle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <div>
            <p className="font-bold">Work Currently On Hold: {task.holdReason}</p>
            {task.holdDetails && <p className="mt-0.5">{task.holdDetails}</p>}
            {task.holdExpectedResumeDate && (
              <p className="mt-0.5 font-medium">
                Expected Resume: {formatDate(task.holdExpectedResumeDate)}
              </p>
            )}
          </div>
        </div>
      )}

      {task.status === 'resolution_submitted' && (
        <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
          <FileCheck2 className="h-4 w-4 shrink-0 text-sky-700 mt-0.5" />
          <div>
            <p className="font-bold">Resolution Submitted — Pending Warden Verification</p>
            <p className="mt-0.5">
              Your completion report has been sent to the Hostel Warden for final sign-off.
            </p>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Complaint & Work Order Details" />
            <p className="text-sm text-slate-700 leading-relaxed">{task.description}</p>

            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-slate-500">Submitted On</p>
                <p className="font-semibold text-slate-900">{formatDateTime(task.createdAt)}</p>
              </div>
              <div>
                <p className="text-slate-500">Assigned On</p>
                <p className="font-semibold text-slate-900">
                  {formatDateTime(task.assignedAt)} by {task.assignedBy}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Target Deadline</p>
                <p className={`font-semibold ${task.isOverdue ? 'text-rose-700' : 'text-slate-900'}`}>
                  {task.dueAt ? formatDateTime(task.dueAt) : 'No deadline assigned'}
                </p>
              </div>
            </div>
          </Card>

          {/* Warden Instructions */}
          <Card>
            <CardHeader
              title="Warden Instructions & Notes"
              subtitle="Operational guidance attached to this assignment"
            />
            {task.wardenInstructions ? (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950">
                {task.wardenInstructions}
              </div>
            ) : (
              <p className="text-xs italic text-slate-500">
                No special instructions provided by the warden for this work order.
              </p>
            )}

            {task.internalNotes.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Operational Notes
                </p>
                {task.internalNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  >
                    <div className="flex justify-between font-semibold text-slate-800">
                      <span>
                        {n.authorName} ({n.authorRole})
                      </span>
                      <span className="font-normal text-slate-400">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{n.note}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Resolution Details (if submitted or resolved) */}
          {task.resolutionDetails && (
            <Card>
              <CardHeader
                title="Submitted Resolution Documentation"
                action={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
              />
              <dl className="space-y-2 text-xs">
                <div>
                  <dt className="text-slate-500">Summary</dt>
                  <dd className="font-semibold text-slate-900">{task.resolutionDetails.summary}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Work Performed</dt>
                  <dd className="text-slate-700">{task.resolutionDetails.workPerformed}</dd>
                </div>
                {task.resolutionDetails.materialsUsed && (
                  <div>
                    <dt className="text-slate-500">Materials / Parts Used</dt>
                    <dd className="text-slate-700">{task.resolutionDetails.materialsUsed}</dd>
                  </div>
                )}
              </dl>
            </Card>
          )}

          {/* Add Progress Note Form (for active tasks) */}
          {task.status !== 'resolved' &&
            task.status !== 'closed' &&
            task.status !== 'rejected' &&
            task.status !== 'resolution_submitted' && (
              <Card>
                <CardHeader
                  title="Log Work Progress Update"
                  subtitle="Document inspection findings or repair progress"
                  action={<MessageSquarePlus className="h-4 w-4 text-slate-400" />}
                />
                <form onSubmit={handleAddProgress} className="space-y-3">
                  <textarea
                    rows={2}
                    required
                    minLength={4}
                    maxLength={400}
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    placeholder="e.g., Replaced faulty starter capacitor and testing cooling cycle..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visibleToStudent}
                        onChange={(e) => setVisibleToStudent(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                      />
                      Also share as resident-visible status update
                    </label>
                    <Button type="submit" size="sm" isLoading={savingNote}>
                      Save Progress Update
                    </Button>
                  </div>
                </form>
              </Card>
            )}
        </div>

        {/* Right Column: Location, Authorized Student Info, Timeline */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Location & Resident"
              action={<MapPin className="h-4 w-4 text-slate-400" />}
            />
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-slate-500">Hostel &amp; Wing</dt>
                <dd className="font-semibold text-slate-900">
                  {task.hostelName} • {task.buildingName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Floor &amp; Room</dt>
                <dd className="font-semibold text-slate-900">
                  Floor {task.floor} • Room {task.roomNumber}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Specific Fixture / Spot</dt>
                <dd className="font-semibold text-slate-900">{task.location}</dd>
              </div>
              <div className="border-t border-slate-100 pt-3 flex items-start gap-2">
                <User className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-slate-500">Authorized Resident Contact</dt>
                  <dd className="font-semibold text-slate-900">
                    {task.studentName} ({task.registrationNumber})
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Work Order Timeline"
              action={<Clock className="h-4 w-4 text-slate-400" />}
            />
            <div className="space-y-3">
              {task.statusHistory.map((ev) => (
                <div
                  key={ev.id}
                  className="border-l-2 border-emerald-500 pl-3 text-xs space-y-0.5"
                >
                  <p className="font-semibold text-slate-900">{ev.label}</p>
                  <p className="text-slate-500">
                    {ev.actor} • {formatDateTime(ev.timestamp)}
                  </p>
                  {ev.note && <p className="text-slate-700">{ev.note}</p>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Hold Modal */}
      <Modal
        isOpen={holdModalOpen}
        onClose={() => setHoldModalOpen(false)}
        title={`Place ${task.ticketCode} On Hold`}
        description="Specify why repair work cannot proceed right now"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setHoldModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="staff-hold-form" isLoading={submittingHold}>
              Confirm On Hold
            </Button>
          </div>
        }
      >
        <form id="staff-hold-form" onSubmit={handleHoldSubmit} className="space-y-4">
          <div>
            <label htmlFor="staff-hold-reason" className="block text-xs font-semibold text-slate-700 mb-1">
              Hold Reason *
            </label>
            <Select
              id="staff-hold-reason"
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value)}
              options={HOLD_REASONS}
            />
          </div>
          <div>
            <label htmlFor="staff-hold-details" className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Details (Optional)
            </label>
            <textarea
              id="staff-hold-details"
              rows={3}
              value={holdDetails}
              onChange={(e) => setHoldDetails(e.target.value)}
              placeholder="e.g., Need 25A starter relay module from central electrical store..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="staff-hold-resume" className="block text-xs font-semibold text-slate-700 mb-1">
              Expected Resume Date (Optional)
            </label>
            <Input
              id="staff-hold-resume"
              type="date"
              value={holdResumeDate}
              onChange={(e) => setHoldResumeDate(e.target.value)}
            />
          </div>
        </form>
      </Modal>

      {/* Resolution Modal */}
      <Modal
        isOpen={resModalOpen}
        onClose={() => setResModalOpen(false)}
        title={`Submit Resolution — ${task.ticketCode}`}
        description="Document completed work for Hostel Warden approval"
        maxWidth="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="staff-resolution-form" isLoading={submittingRes}>
              Submit for Warden Review
            </Button>
          </div>
        }
      >
        <form id="staff-resolution-form" onSubmit={handleResolutionSubmit} className="space-y-4">
          <div>
            <label htmlFor="staff-res-summary" className="block text-xs font-semibold text-slate-700 mb-1">
              Resolution Summary *
            </label>
            <Input
              id="staff-res-summary"
              required
              minLength={5}
              placeholder="e.g., Replaced damaged tap washer and verified zero leakage"
              value={resSummary}
              onChange={(e) => setResSummary(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="staff-res-work" className="block text-xs font-semibold text-slate-700 mb-1">
              Work Performed *
            </label>
            <textarea
              id="staff-res-work"
              rows={3}
              required
              minLength={5}
              placeholder="Step-by-step repair details..."
              value={resWorkPerformed}
              onChange={(e) => setResWorkPerformed(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="staff-res-materials" className="block text-xs font-semibold text-slate-700 mb-1">
                Materials / Parts Used (Optional)
              </label>
              <Input
                id="staff-res-materials"
                placeholder="e.g., 1x 16A socket, 2x screws"
                value={resMaterials}
                onChange={(e) => setResMaterials(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="staff-res-remarks" className="block text-xs font-semibold text-slate-700 mb-1">
                Follow-up Remarks (Optional)
              </label>
              <Input
                id="staff-res-remarks"
                placeholder="e.g., Tested under full load"
                value={resRemarks}
                onChange={(e) => setResRemarks(e.target.value)}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
