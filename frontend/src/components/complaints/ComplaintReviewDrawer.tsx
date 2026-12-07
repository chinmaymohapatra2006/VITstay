import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Lock,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  UserCheck,
  UserMinus,
  X,
} from 'lucide-react';
import { COMPLAINT_PRIORITIES, VALID_STATUS_TRANSITIONS } from '../../config/complaints';
import { useToast } from '../../hooks/useToast';
import { complaintService } from '../../services/complaintService';
import {
  ComplaintPriority,
  ComplaintStatus,
  MaintenanceComplaint,
  StaffMember,
} from '../../types/services';
import { formatDate, formatRelativeTime, formatStatusLabel } from '../../utils/formatters';
import { Badge, Button, Input, Select, StatusBadge } from '../ui';
import { EscalatedBadge, SlaBadge } from './ComplaintBadges';
import { ComplaintTimeline, ComplaintUpdatesFeed } from './ComplaintTimeline';

interface ComplaintReviewDrawerProps {
  scopeRole: 'warden' | 'admin';
  complaint: MaintenanceComplaint | null;
  onClose: () => void;
  onUpdated: (updated: MaintenanceComplaint) => void;
}

type ReviewTab = 'operations' | 'communications' | 'history';

export function ComplaintReviewDrawer({
  scopeRole,
  complaint,
  onClose,
  onUpdated,
}: ComplaintReviewDrawerProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<ReviewTab>('operations');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [priorityDraft, setPriorityDraft] = useState<ComplaintPriority>('medium');

  // Action sub-panels
  const [actionMode, setActionMode] = useState<
    null | 'resolve' | 'reject' | 'on_hold' | 'reopen' | 'revision' | 'escalate'
  >(null);
  const [reasonInput, setReasonInput] = useState('');
  const [resolveSummary, setResolveSummary] = useState('');
  const [resolveWork, setResolveWork] = useState('');
  const [resolveMaterials, setResolveMaterials] = useState('');

  // Updates & notes
  const [officialUpdateText, setOfficialUpdateText] = useState('');
  const [internalNoteText, setInternalNoteText] = useState('');
  const [busy, setBusy] = useState(false);

  const loadStaff = useCallback(async (c: MaintenanceComplaint) => {
    try {
      const res = await complaintService.getAvailableStaff(c.hostelId, c.category);
      setStaffList(res.staff);
      const assignedActive = res.staff.some((s) => s.id === c.assignedStaffId);
      setSelectedStaffId(assignedActive && c.assignedStaffId ? c.assignedStaffId : res.staff[0]?.id || '');
    } catch {
      setStaffList([]);
      setSelectedStaffId('');
    }
  }, []);

  const complaintId = complaint?.id;

  useEffect(() => {
    if (!complaintId) return;
    setActiveTab('operations');
    setActionMode(null);
    setReasonInput('');
    setResolveSummary('');
    setResolveWork('');
    setResolveMaterials('');
    setOfficialUpdateText('');
    setInternalNoteText('');
  }, [complaintId]);

  useEffect(() => {
    if (!complaint) return;
    setPriorityDraft(complaint.priority);
    setAssignRemarks('');
    void loadStaff(complaint);
  }, [complaint, loadStaff]);

  if (!complaint) return null;

  const validNextStatuses = (VALID_STATUS_TRANSITIONS[complaint.status] ?? []).filter((next) => {
    if (next === 'assigned' && !complaint.assignedStaffId) return false;
    if (next === 'resolution_submitted') return false;
    return true;
  });
  const isTerminal =
    complaint.status === 'resolved' ||
    complaint.status === 'closed' ||
    complaint.status === 'rejected';

  const runAction = async (
    fn: () => Promise<{ complaint: MaintenanceComplaint }>,
    msg: string
  ): Promise<boolean> => {
    setBusy(true);
    try {
      const res = await fn();
      onUpdated(res.complaint);
      setActionMode(null);
      setReasonInput('');
      showToast({ variant: 'success', title: msg });
      return true;
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Unable to update complaint.',
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async () => {
    if (!selectedStaffId) return;
    const ok = await runAction(
      () =>
        complaintService.assignStaff(
          scopeRole,
          complaint.id,
          selectedStaffId,
          assignRemarks.trim() || undefined
        ),
      'Personnel assigned'
    );
    if (ok) {
      setAssignRemarks('');
    }
  };

  const handleUnassign = () => {
    void runAction(
      () => complaintService.unassignStaff(scopeRole, complaint.id, 'Unassigned via review panel'),
      'Personnel unassigned'
    );
  };

  const handlePriorityUpdate = () => {
    void runAction(
      () => complaintService.updatePriority(scopeRole, complaint.id, priorityDraft),
      `Priority updated to ${formatStatusLabel(priorityDraft)}`
    );
  };

  const handleQuickStatus = (target: ComplaintStatus) => {
    if (target === 'resolved') {
      setActionMode('resolve');
      return;
    }
    if (target === 'rejected') {
      setActionMode('reject');
      return;
    }
    if (target === 'on_hold') {
      setActionMode('on_hold');
      return;
    }
    if (complaint.status === 'resolution_submitted' && target === 'in_progress') {
      setActionMode('revision');
      return;
    }
    if (
      (complaint.status === 'resolved' ||
        complaint.status === 'closed' ||
        complaint.status === 'rejected') &&
      (target === 'in_progress' || target === 'under_review')
    ) {
      setActionMode('reopen');
      return;
    }
    void runAction(
      () => complaintService.updateStatus(scopeRole, complaint.id, target),
      `Moved to ${formatStatusLabel(target)}`
    );
  };

  const handleConfirmReasonAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionMode) return;
    if (actionMode === 'reject') {
      void runAction(
        () => complaintService.reject(scopeRole, complaint.id, reasonInput),
        'Complaint rejected'
      );
    } else if (actionMode === 'on_hold') {
      void runAction(
        () => complaintService.updateStatus(scopeRole, complaint.id, 'on_hold', reasonInput),
        'Complaint placed On Hold'
      );
    } else if (actionMode === 'revision') {
      void runAction(
        () => complaintService.updateStatus(scopeRole, complaint.id, 'in_progress', reasonInput),
        'Revision requested from technician'
      );
    } else if (actionMode === 'reopen') {
      const target: ComplaintStatus =
        complaint.status === 'rejected' ? 'under_review' : 'in_progress';
      void runAction(
        () => complaintService.updateStatus(scopeRole, complaint.id, target, reasonInput),
        'Complaint reopened'
      );
    } else if (actionMode === 'escalate') {
      void runAction(
        () => complaintService.escalate(scopeRole, complaint.id, reasonInput),
        'Complaint escalated'
      );
    }
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAction(
      () =>
        complaintService.resolve(scopeRole, complaint.id, {
          summary: resolveSummary,
          workPerformed: resolveWork,
          materialsUsed: resolveMaterials.trim() || undefined,
        }),
      'Complaint resolved'
    );
  };

  const handlePostOfficialUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!officialUpdateText.trim()) return;
    const ok = await runAction(
      () =>
        complaintService.addOfficialUpdate(scopeRole, complaint.id, officialUpdateText.trim()),
      'Student-visible update posted'
    );
    if (ok) {
      setOfficialUpdateText('');
    }
  };

  const handlePostInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!internalNoteText.trim()) return;
    const ok = await runAction(
      () => complaintService.addInternalNote(scopeRole, complaint.id, internalNoteText.trim()),
      'Internal note saved'
    );
    if (ok) {
      setInternalNoteText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-slate-200"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 bg-slate-50/70">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-indigo-700">
                {complaint.ticketCode}
              </span>
              <Badge variant="slate">{complaint.category}</Badge>
              <StatusBadge status={complaint.priority} />
              <StatusBadge status={complaint.status} />
              <EscalatedBadge escalated={complaint.escalated} />
            </div>
            <h2 className="text-base font-bold text-slate-900">{complaint.title}</h2>
            <p className="text-xs text-slate-500">
              {complaint.studentName} ({complaint.registrationNumber}) • {complaint.hostelName} •
              Room {complaint.roomNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            aria-label="Close review drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex border-b border-slate-200 px-6 gap-4 bg-white">
          {[
            { id: 'operations' as const, label: 'Review & Actions' },
            {
              id: 'communications' as const,
              label: `Updates & Notes (${complaint.comments.length + (complaint.internalNotes?.length ?? 0)})`,
            },
            { id: 'history' as const, label: 'Timeline & Assignments' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 py-3 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-700 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {activeTab === 'operations' && (
            <>
              {/* SLA & Summary Info */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <SlaBadge complaint={complaint} />
                  <span className="text-[11px] text-slate-500">
                    Submitted {formatDate(complaint.createdAt)} • Updated{' '}
                    {formatRelativeTime(complaint.updatedAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{complaint.description}</p>
                <div className="flex flex-wrap gap-4 text-[11px] text-slate-500 pt-1">
                  <span>Location: {complaint.location}</span>
                  {complaint.attachmentNote && (
                    <span>Attachment note: {complaint.attachmentNote}</span>
                  )}
                </div>
              </div>

              {complaint.escalated && complaint.escalationReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                  <p className="font-semibold flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-rose-600" />
                    Escalated by {complaint.escalatedBy}
                  </p>
                  <p className="mt-0.5">{complaint.escalationReason}</p>
                </div>
              )}

              {complaint.resolutionDetails && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs space-y-1">
                  <p className="font-semibold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Resolution Summary ({formatDate(complaint.resolutionDetails.resolvedAt)})
                  </p>
                  <p className="text-emerald-900 font-medium">
                    {complaint.resolutionDetails.summary}
                  </p>
                  <p className="text-emerald-800">
                    Work performed: {complaint.resolutionDetails.workPerformed}
                  </p>
                  {complaint.resolutionDetails.materialsUsed && (
                    <p className="text-emerald-700">
                      Materials: {complaint.resolutionDetails.materialsUsed}
                    </p>
                  )}
                </div>
              )}

              {complaint.rejectionReason && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                  <span className="font-semibold">Rejection Reason:</span>{' '}
                  {complaint.rejectionReason}
                </div>
              )}

              {/* Priority Control */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Priority & Demo SLA Target
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <Select
                      label="Complaint Priority"
                      value={priorityDraft}
                      onChange={(e) => setPriorityDraft(e.target.value as ComplaintPriority)}
                      options={COMPLAINT_PRIORITIES.map((p) => ({
                        value: p.value,
                        label: `${p.label} (${p.slaLabel})`,
                      }))}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="md"
                    disabled={busy || priorityDraft === complaint.priority}
                    onClick={handlePriorityUpdate}
                  >
                    Update Priority
                  </Button>
                </div>
              </div>

              {/* Staff Assignment Control */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Personnel Assignment
                  </p>
                  {complaint.assignedStaffName ? (
                    <Badge variant="indigo">
                      Assigned: {complaint.assignedStaffName} ({complaint.assignedStaffTrade})
                    </Badge>
                  ) : (
                    <Badge variant="amber">Unassigned</Badge>
                  )}
                </div>

                {!isTerminal && (
                  <>
                    <Select
                      label="Select Trade Technician (Matched by Hostel)"
                      value={selectedStaffId}
                      onChange={(e) => setSelectedStaffId(e.target.value)}
                      options={
                        staffList.length > 0
                          ? staffList.map((s) => ({
                              value: s.id,
                              label: `${s.fullName} — ${s.specialty} (${s.availability})`,
                            }))
                          : [{ value: '', label: 'No staff available for this hostel' }]
                      }
                    />
                    <Input
                      label="Assignment Remarks (Optional)"
                      value={assignRemarks}
                      onChange={(e) => setAssignRemarks(e.target.value)}
                      placeholder="e.g., Inspect valve before evening shift"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                        disabled={busy || !selectedStaffId}
                        onClick={handleAssign}
                      >
                        {complaint.assignedStaffId ? 'Reassign Personnel' : 'Assign Personnel'}
                      </Button>
                      {complaint.assignedStaffId && (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<UserMinus className="h-3.5 w-3.5" />}
                          disabled={busy}
                          onClick={handleUnassign}
                        >
                          Unassign
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Status Transitions & Escalation */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Workflow Status Actions
                </p>
                <div className="flex flex-wrap gap-2">
                  {validNextStatuses.map((nextStatus) => (
                    <Button
                      key={nextStatus}
                      variant={
                        nextStatus === 'resolved'
                          ? 'primary'
                          : nextStatus === 'rejected'
                          ? 'danger'
                          : 'outline'
                      }
                      size="sm"
                      disabled={busy}
                      onClick={() => handleQuickStatus(nextStatus)}
                    >
                      {nextStatus === 'resolved'
                        ? 'Resolve Complaint'
                        : nextStatus === 'in_progress' &&
                          (complaint.status === 'resolved' || complaint.status === 'closed')
                        ? 'Reopen Complaint'
                        : `Move to ${formatStatusLabel(nextStatus)}`}
                    </Button>
                  ))}

                  {!isTerminal && !complaint.escalated && (
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<AlertTriangle className="h-3.5 w-3.5 text-rose-600" />}
                      disabled={busy}
                      onClick={() => setActionMode('escalate')}
                    >
                      Escalate
                    </Button>
                  )}
                </div>

                {/* Inline Subforms for Resolve / Reason-based actions */}
                {actionMode === 'resolve' && (
                  <form
                    onSubmit={handleResolveSubmit}
                    className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold text-emerald-900">
                      Complete Resolution Details
                    </p>
                    <Input
                      label="Resolution Summary (Visible to Student)"
                      value={resolveSummary}
                      onChange={(e) => setResolveSummary(e.target.value)}
                      placeholder="e.g., Replaced faulty thermostat sensor and tested cooling"
                      minLength={5}
                      maxLength={400}
                      required
                    />
                    <Input
                      label="Work Performed"
                      value={resolveWork}
                      onChange={(e) => setResolveWork(e.target.value)}
                      placeholder="e.g., Disassembled control panel, fitted new relay, verified 30 min run"
                      minLength={5}
                      maxLength={500}
                      required
                    />
                    <Input
                      label="Materials / Parts Used (Optional)"
                      value={resolveMaterials}
                      onChange={(e) => setResolveMaterials(e.target.value)}
                      placeholder="e.g., 1x Thermostat Sensor Module"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActionMode(null)}
                        disabled={busy}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" size="sm" isLoading={busy}>
                        Confirm Resolution
                      </Button>
                    </div>
                  </form>
                )}

                {actionMode && actionMode !== 'resolve' && (
                  <form
                    onSubmit={handleConfirmReasonAction}
                    className="mt-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold text-slate-900">
                      {actionMode === 'reject'
                        ? 'Rejection Reason (Required)'
                        : actionMode === 'on_hold'
                        ? 'Reason for Placing On Hold (Required)'
                        : actionMode === 'revision'
                        ? 'Revision Remarks for Technician (Required)'
                        : actionMode === 'reopen'
                        ? 'Reason for Reopening (Required)'
                        : 'Escalation Reason (Required)'}
                    </p>
                    <Input
                      value={reasonInput}
                      onChange={(e) => setReasonInput(e.target.value)}
                      placeholder="Provide a clear explanation..."
                      minLength={actionMode === 'escalate' ? 5 : 4}
                      maxLength={300}
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActionMode(null)}
                        disabled={busy}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        variant={actionMode === 'reject' ? 'danger' : 'primary'}
                        size="sm"
                        isLoading={busy}
                      >
                        Confirm
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}

          {activeTab === 'communications' && (
            <div className="space-y-6">
              {/* Student-Visible Official Updates */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Student-Visible Updates & Resident Comments
                  </h3>
                </div>
                <ComplaintUpdatesFeed comments={complaint.comments} />
                <form onSubmit={handlePostOfficialUpdate} className="flex gap-2">
                  <input
                    type="text"
                    value={officialUpdateText}
                    onChange={(e) => setOfficialUpdateText(e.target.value)}
                    placeholder="Post an official update visible to the student..."
                    className="flex-1 h-9 rounded-lg border border-slate-300 px-3 text-xs focus:border-indigo-600 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    leftIcon={<Send className="h-3.5 w-3.5" />}
                    disabled={busy || !officialUpdateText.trim()}
                  >
                    Post Update
                  </Button>
                </form>
              </div>

              {/* Internal Notes (Warden/Admin only) */}
              <div className="border-t border-slate-200 pt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-amber-600" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Internal Staff / Warden Notes
                    </h3>
                  </div>
                  <Badge variant="amber">Hidden from Student</Badge>
                </div>

                {(!complaint.internalNotes || complaint.internalNotes.length === 0) ? (
                  <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
                    No internal notes recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {complaint.internalNotes.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-slate-900">
                            {n.authorName} ({n.authorRole.toUpperCase()})
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-700">{n.note}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handlePostInternalNote} className="flex gap-2">
                  <input
                    type="text"
                    value={internalNoteText}
                    onChange={(e) => setInternalNoteText(e.target.value)}
                    placeholder="Add a private internal note (not visible to student)..."
                    className="flex-1 h-9 rounded-lg border border-amber-300 bg-amber-50/30 px-3 text-xs focus:border-amber-500 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                    disabled={busy || !internalNoteText.trim()}
                  >
                    Save Note
                  </Button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Complaint Status Timeline
                </h3>
                <ComplaintTimeline history={complaint.statusHistory} />
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                  Staff Assignment History
                </h3>
                {complaint.assignmentHistory.length === 0 ? (
                  <p className="text-xs text-slate-500">No personnel assignments recorded yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {complaint.assignmentHistory.map((asg) => (
                      <div
                        key={asg.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {formatStatusLabel(asg.action)}: {asg.staffName} ({asg.staffTrade})
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatDate(asg.assignedAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          By {asg.assignedBy}
                        </p>
                        {asg.remarks && (
                          <p className="mt-1 text-slate-700">{asg.remarks}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
