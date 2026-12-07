import crypto from 'node:crypto';
import {
  ACTIVE_COMPLAINT_STATUSES,
  COMPLAINT_CATEGORIES,
  DEMO_SLA_HOURS,
  VALID_STATUS_TRANSITIONS,
  calculateDueAt,
  computeIsOverdue,
  isValidCategory,
  isValidPriority,
  isValidStatus,
} from '../config/complaints.js';
import { store } from '../data/store.js';
import {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  MaintenanceComplaint,
  PublicStudentComplaint,
  PublicUser,
  StaffMember,
} from '../types/index.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../utils/errors.js';
import { ensurePlainObject } from '../utils/validation.js';

export function syncStaffAvailability(staffId: string | undefined): void {
  if (!staffId) return;
  const staff = store.staff.find((s) => s.id === staffId);
  if (!staff || staff.availability === 'off_duty') return;
  const hasInProgress = store.complaints.some(
    (c) => c.assignedStaffId === staff.id && c.status === 'in_progress'
  );
  staff.availability = hasInProgress ? 'busy' : 'available';
}

export interface ComplaintQueryFilters {
  status?: string;
  category?: string;
  priority?: string;
  hostelId?: string;
  roomNumber?: string;
  q?: string;
  overdueOnly?: boolean;
  sortBy?: 'createdAt' | 'priority' | 'updatedAt' | 'dueAt';
  sortOrder?: 'asc' | 'desc';
}

const PRIORITY_WEIGHT: Record<ComplaintPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
  urgent: 4,
};

function capitalizeStatus(status: string): string {
  return status
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

function enrichComplaint(c: MaintenanceComplaint): MaintenanceComplaint {
  return {
    ...c,
    isOverdue: computeIsOverdue(c.status, c.dueAt),
  };
}

export function sanitizeComplaintForUser(
  c: MaintenanceComplaint,
  user: PublicUser
): MaintenanceComplaint | PublicStudentComplaint {
  const enriched = enrichComplaint(c);
  if (user.role === 'student') {
    const { internalNotes: _hidden, ...studentSafe } = enriched;
    return studentSafe;
  }
  return enriched;
}

function pushNotificationOnce(
  userId: string | undefined,
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'alert',
  link?: string
): void {
  if (!userId) return;
  const now = Date.now();
  const duplicate = store.notifications.some(
    (n) =>
      n.userId === userId &&
      n.title === title &&
      n.message === message &&
      now - new Date(n.createdAt).getTime() < 60_000
  );
  if (duplicate) return;

  store.notifications.unshift({
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    title,
    message,
    type,
    link,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

function notifyHostelWardens(
  hostelId: string,
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'alert',
  link: string
): void {
  const wardens = store.users.filter(
    (u) => u.role === 'warden' && (u.assignedHostelIds ?? []).includes(hostelId)
  );
  for (const warden of wardens) {
    pushNotificationOnce(warden.id, title, message, type, link);
  }
}

function notifyAdmins(
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'alert',
  link: string
): void {
  const admins = store.users.filter((u) => u.role === 'admin');
  for (const admin of admins) {
    pushNotificationOnce(admin.id, title, message, type, link);
  }
}

function getStudentUserId(studentId: string): string | undefined {
  return store.students.find((s) => s.id === studentId)?.userId;
}

function getStaffUserId(staffId: string | undefined): string | undefined {
  if (!staffId) return undefined;
  return store.users.find((u) => u.role === 'staff' && u.staffId === staffId)?.id;
}

function addActivityLog(
  hostelId: string,
  hostelName: string,
  actorName: string,
  actorRole: PublicUser['role'],
  action: string
): void {
  store.activityLogs.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    hostelId,
    hostelName,
    actorName,
    actorRole,
    action,
    category: 'complaint',
    timestamp: new Date().toISOString(),
  });
}

function assertComplaintAccess(user: PublicUser, complaint: MaintenanceComplaint): void {
  if (user.role === 'admin') return;
  if (user.role === 'student') {
    if (complaint.studentId !== user.studentId) {
      throw new ForbiddenError('Access denied: you can only access your own complaints');
    }
    return;
  }
  if (user.role === 'warden') {
    if (!(user.assignedHostelIds ?? []).includes(complaint.hostelId)) {
      throw new ForbiddenError('Access denied: complaint belongs to a hostel outside your scope');
    }
    return;
  }
  throw new ForbiddenError('Access denied');
}

function applyComplaintFilters(
  list: MaintenanceComplaint[],
  filters: ComplaintQueryFilters
): MaintenanceComplaint[] {
  let result = list.map(enrichComplaint);

  if (filters.status && filters.status !== 'all') {
    result = result.filter((c) => c.status === filters.status);
  }
  if (filters.category && filters.category !== 'all') {
    result = result.filter((c) => c.category === filters.category);
  }
  if (filters.priority && filters.priority !== 'all') {
    result = result.filter((c) => c.priority === filters.priority);
  }
  if (filters.hostelId && filters.hostelId !== 'all') {
    result = result.filter((c) => c.hostelId === filters.hostelId);
  }
  if (filters.roomNumber && filters.roomNumber.trim()) {
    const r = filters.roomNumber.trim().toLowerCase();
    result = result.filter((c) => c.roomNumber.toLowerCase().includes(r));
  }
  if (filters.overdueOnly) {
    result = result.filter((c) => Boolean(c.isOverdue));
  }
  if (filters.q && filters.q.trim()) {
    const term = filters.q.trim().toLowerCase();
    result = result.filter(
      (c) =>
        c.ticketCode.toLowerCase().includes(term) ||
        c.title.toLowerCase().includes(term) ||
        c.description.toLowerCase().includes(term) ||
        c.studentName.toLowerCase().includes(term) ||
        c.registrationNumber.toLowerCase().includes(term) ||
        c.roomNumber.toLowerCase().includes(term) ||
        c.hostelName.toLowerCase().includes(term) ||
        c.category.toLowerCase().includes(term)
    );
  }

  const sortBy = filters.sortBy || 'createdAt';
  const order = filters.sortOrder === 'asc' ? 1 : -1;

  result.sort((a, b) => {
    if (sortBy === 'priority') {
      return (PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]) * order;
    }
    if (sortBy === 'dueAt') {
      return (new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()) * order;
    }
    if (sortBy === 'updatedAt') {
      return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * order;
    }
    return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * order;
  });

  return result;
}

function nextTicketCode(): string {
  let maxNum = 2047;
  for (const c of store.complaints) {
    const match = c.ticketCode.match(/TKT-(\d+)/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `TKT-${maxNum + 1}`;
}

export function createComplaint(
  user: PublicUser,
  rawBody: unknown
): PublicStudentComplaint {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Only authenticated students can submit complaints');
  }

  const rawPayload = ensurePlainObject(rawBody);
  const student = store.students.find((s) => s.id === user.studentId);
  if (!student) throw new NotFoundError('Student profile not found');
  if (!student.hostelId || !student.roomId) {
    throw new ValidationError('Active hostel/room allocation is required before submitting a complaint');
  }
  const hostel = store.hostels.find((h) => h.id === student.hostelId);
  const room = store.rooms.find((r) => r.id === student.roomId);
  if (!hostel || !room) throw new NotFoundError('Assigned hostel or room not found');

  const title = typeof rawPayload.title === 'string' ? rawPayload.title.trim() : '';
  const description =
    typeof rawPayload.description === 'string' ? rawPayload.description.trim() : '';
  const category = rawPayload.category;
  const priorityRaw = rawPayload.priority ?? 'medium';
  const locationRaw = typeof rawPayload.location === 'string' ? rawPayload.location.trim() : '';
  const attachmentNote =
    typeof rawPayload.attachmentNote === 'string' && rawPayload.attachmentNote.trim()
      ? rawPayload.attachmentNote.trim().slice(0, 200)
      : undefined;

  if (title.length < 4 || title.length > 120) {
    throw new ValidationError('Complaint title must be between 4 and 120 characters');
  }
  if (!isValidCategory(category)) {
    throw new ValidationError('Please select a valid complaint category');
  }
  if (description.length < 10 || description.length > 1000) {
    throw new ValidationError('Description must be between 10 and 1000 characters');
  }
  if (!isValidPriority(priorityRaw)) {
    throw new ValidationError('Invalid priority level');
  }

  const nowIso = new Date().toISOString();
  const ticketCode = nextTicketCode();
  const location = locationRaw || `Room ${room.roomNumber}, ${hostel.name}`;
  const dueAt = calculateDueAt(nowIso, priorityRaw);

  const complaint: MaintenanceComplaint = {
    id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
    ticketCode,
    studentId: student.id,
    registrationNumber: student.registrationNumber,
    studentName: student.fullName,
    hostelId: hostel.id,
    hostelName: hostel.name,
    roomId: room.id,
    roomNumber: room.roomNumber,
    location,
    category,
    title,
    description,
    priority: priorityRaw,
    status: 'submitted',
    attachmentNote,
    dueAt,
    escalated: false,
    reopenedCount: 0,
    comments: [],
    internalNotes: [],
    assignmentHistory: [],
    statusHistory: [
      {
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: 'submitted',
        label: 'Complaint Submitted',
        timestamp: nowIso,
        actor: student.fullName,
        actorRole: 'student',
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.complaints.unshift(complaint);
  addActivityLog(
    hostel.id,
    hostel.name,
    student.fullName,
    'student',
    `Submitted ${priorityRaw} ${category} complaint ${ticketCode} for Room ${room.roomNumber}`
  );

  // Notifications
  pushNotificationOnce(
    user.id,
    `Complaint ${ticketCode} Submitted`,
    `Your ${category} ticket "${title}" has been received and queued for warden review.`,
    'success',
    '/student/complaints'
  );

  notifyHostelWardens(
    hostel.id,
    priorityRaw === 'urgent'
      ? `Urgent Complaint ${ticketCode}`
      : `New Complaint ${ticketCode}`,
    `${student.fullName} (Room ${room.roomNumber}) reported: ${title}`,
    priorityRaw === 'urgent' ? 'alert' : 'warning',
    '/warden/complaints'
  );

  if (priorityRaw === 'urgent') {
    notifyAdmins(
      `Urgent Complaint ${ticketCode} (${hostel.code})`,
      `${student.fullName} raised an urgent ${category} issue in Room ${room.roomNumber}.`,
      'alert',
      '/admin/complaints'
    );
  }

  return sanitizeComplaintForUser(complaint, user) as PublicStudentComplaint;
}

export function getStudentComplaints(
  user: PublicUser,
  filters: ComplaintQueryFilters = {}
): PublicStudentComplaint[] {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Student access required');
  }
  const mine = store.complaints.filter((c) => c.studentId === user.studentId);
  return applyComplaintFilters(mine, filters).map(
    (c) => sanitizeComplaintForUser(c, user) as PublicStudentComplaint
  );
}

export function getStudentComplaintStats(user: PublicUser) {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Student access required');
  }
  const mine = store.complaints.filter((c) => c.studentId === user.studentId);
  return {
    total: mine.length,
    open: mine.filter((c) => ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length,
    inProgress: mine.filter(
      (c) =>
        c.status === 'assigned' ||
        c.status === 'acknowledged' ||
        c.status === 'in_progress' ||
        c.status === 'on_hold' ||
        c.status === 'resolution_submitted'
    ).length,
    resolved: mine.filter((c) => c.status === 'resolved' || c.status === 'closed').length,
    pendingReview: mine.filter((c) => c.status === 'submitted' || c.status === 'under_review')
      .length,
  };
}

export function getComplaintDetail(user: PublicUser, idOrCode: string) {
  const complaint = store.complaints.find(
    (c) => c.id === idOrCode || c.ticketCode.toLowerCase() === idOrCode.toLowerCase()
  );
  if (!complaint) {
    throw new NotFoundError('Complaint not found');
  }
  assertComplaintAccess(user, complaint);
  return sanitizeComplaintForUser(complaint, user);
}

export function addStudentComment(
  user: PublicUser,
  complaintId: string,
  rawMessage: unknown
): PublicStudentComplaint {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Only students can add resident comments');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (complaint.status === 'closed' || complaint.status === 'rejected') {
    throw new ValidationError('Comments cannot be added to a closed or rejected complaint');
  }

  const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  if (message.length < 2 || message.length > 500) {
    throw new ValidationError('Comment must be between 2 and 500 characters');
  }

  const nowIso = new Date().toISOString();
  complaint.comments.push({
    id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
    authorName: user.fullName,
    authorRole: 'student',
    message,
    kind: 'student_comment',
    createdAt: nowIso,
  });
  complaint.updatedAt = nowIso;

  notifyHostelWardens(
    complaint.hostelId,
    `New Resident Comment on ${complaint.ticketCode}`,
    `${user.fullName} added a note: "${message.slice(0, 80)}"`,
    'info',
    '/warden/complaints'
  );

  return sanitizeComplaintForUser(complaint, user) as PublicStudentComplaint;
}

export function reopenComplaintByStudent(
  user: PublicUser,
  complaintId: string,
  rawReason: unknown
): PublicStudentComplaint {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Student access required');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (complaint.status !== 'resolved') {
    throw new ValidationError('Only resolved complaints can be reopened by a student');
  }

  const reason = typeof rawReason === 'string' ? rawReason.trim() : '';
  if (reason.length < 5 || reason.length > 400) {
    throw new ValidationError('Please provide a clear reason (5–400 characters) to reopen');
  }

  const nowIso = new Date().toISOString();
  complaint.status = 'in_progress';
  complaint.reopenedCount += 1;
  complaint.lastReopenReason = reason;
  complaint.completedAt = undefined;
  complaint.resolutionNotes = undefined;
  complaint.resolutionDetails = undefined;
  complaint.resolutionSubmittedAt = undefined;
  complaint.resolutionSubmittedBy = undefined;
  complaint.wardenReviewRemarks = undefined;
  complaint.updatedAt = nowIso;
  syncStaffAvailability(complaint.assignedStaffId);
  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: 'in_progress',
    label: 'Reopened by Student',
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: 'student',
    note: reason,
  });
  complaint.comments.push({
    id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
    authorName: user.fullName,
    authorRole: 'student',
    message: `Reopened issue: ${reason}`,
    kind: 'student_comment',
    createdAt: nowIso,
  });

  addActivityLog(
    complaint.hostelId,
    complaint.hostelName,
    user.fullName,
    'student',
    `Reopened complaint ${complaint.ticketCode}`
  );

  notifyHostelWardens(
    complaint.hostelId,
    `Complaint ${complaint.ticketCode} Reopened`,
    `${user.fullName} reopened ${complaint.ticketCode}: ${reason}`,
    'warning',
    '/warden/complaints'
  );

  return sanitizeComplaintForUser(complaint, user) as PublicStudentComplaint;
}

export function cancelComplaintByStudent(
  user: PublicUser,
  complaintId: string,
  rawReason?: unknown
): PublicStudentComplaint {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Student access required');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (complaint.status !== 'submitted' && complaint.status !== 'under_review') {
    throw new ValidationError(
      'Only newly submitted or under-review complaints can be cancelled before assignment/work begins'
    );
  }

  const reason =
    typeof rawReason === 'string' && rawReason.trim()
      ? rawReason.trim().slice(0, 300)
      : 'Cancelled by resident';

  const nowIso = new Date().toISOString();
  complaint.status = 'closed';
  complaint.resolutionNotes = `Closed by student: ${reason}`;
  complaint.updatedAt = nowIso;
  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: 'closed',
    label: 'Cancelled by Resident',
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: 'student',
    note: reason,
  });

  addActivityLog(
    complaint.hostelId,
    complaint.hostelName,
    user.fullName,
    'student',
    `Cancelled complaint ${complaint.ticketCode}`
  );

  return sanitizeComplaintForUser(complaint, user) as PublicStudentComplaint;
}

export function getWardenComplaints(
  user: PublicUser,
  filters: ComplaintQueryFilters = {}
): MaintenanceComplaint[] {
  if (user.role !== 'warden') {
    throw new ForbiddenError('Warden access required');
  }
  const scope = user.assignedHostelIds ?? [];
  if (filters.hostelId && filters.hostelId !== 'all' && !scope.includes(filters.hostelId)) {
    throw new ForbiddenError('Requested hostel is outside your assigned scope');
  }
  const scoped = store.complaints.filter((c) => scope.includes(c.hostelId));
  return applyComplaintFilters(scoped, filters);
}

export function getWardenComplaintStats(user: PublicUser) {
  if (user.role !== 'warden') {
    throw new ForbiddenError('Warden access required');
  }
  const scope = user.assignedHostelIds ?? [];
  const scoped = store.complaints.filter((c) => scope.includes(c.hostelId)).map(enrichComplaint);

  return {
    total: scoped.length,
    submitted: scoped.filter((c) => c.status === 'submitted').length,
    underReview: scoped.filter((c) => c.status === 'under_review').length,
    assigned: scoped.filter((c) => c.status === 'assigned').length,
    acknowledged: scoped.filter((c) => c.status === 'acknowledged').length,
    unassigned: scoped.filter(
      (c) => !c.assignedStaffId && ACTIVE_COMPLAINT_STATUSES.includes(c.status)
    ).length,
    inProgress: scoped.filter((c) => c.status === 'in_progress').length,
    onHold: scoped.filter((c) => c.status === 'on_hold').length,
    resolutionSubmitted: scoped.filter((c) => c.status === 'resolution_submitted').length,
    resolved: scoped.filter((c) => c.status === 'resolved' || c.status === 'closed').length,
    overdue: scoped.filter((c) => Boolean(c.isOverdue)).length,
    urgent: scoped.filter(
      (c) => c.priority === 'urgent' && ACTIVE_COMPLAINT_STATUSES.includes(c.status)
    ).length,
  };
}

export function getAdminComplaints(
  user: PublicUser,
  filters: ComplaintQueryFilters = {}
): MaintenanceComplaint[] {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }
  return applyComplaintFilters(store.complaints, filters);
}

export function getAdminComplaintStats(user: PublicUser) {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }
  const all = store.complaints.map(enrichComplaint);
  const resolvedOrClosed = all.filter(
    (c) => c.status === 'resolved' || c.status === 'closed'
  );

  let avgResolutionHours = 0;
  if (resolvedOrClosed.length > 0) {
    const totalHours = resolvedOrClosed.reduce((sum, c) => {
      const endMs = c.resolutionDetails?.resolvedAt
        ? new Date(c.resolutionDetails.resolvedAt).getTime()
        : new Date(c.updatedAt).getTime();
      const diffHours = Math.max(1, (endMs - new Date(c.createdAt).getTime()) / (1000 * 60 * 60));
      return sum + diffHours;
    }, 0);
    avgResolutionHours = Math.round(totalHours / resolvedOrClosed.length);
  }

  return {
    total: all.length,
    open: all.filter((c) => ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length,
    submitted: all.filter((c) => c.status === 'submitted').length,
    inProgress: all.filter((c) => c.status === 'in_progress').length,
    resolved: resolvedOrClosed.length,
    rejected: all.filter((c) => c.status === 'rejected').length,
    urgent: all.filter(
      (c) => c.priority === 'urgent' && ACTIVE_COMPLAINT_STATUSES.includes(c.status)
    ).length,
    overdue: all.filter((c) => Boolean(c.isOverdue)).length,
    escalated: all.filter((c) => c.escalated && ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length,
    avgResolutionHours,
    resolutionRate: all.length > 0 ? Math.round((resolvedOrClosed.length / all.length) * 100) : 0,
  };
}

export function getAdminComplaintAnalytics(user: PublicUser) {
  if (user.role !== 'admin') {
    throw new ForbiddenError('Admin access required');
  }
  const all = store.complaints.map(enrichComplaint);

  const byCategory = COMPLAINT_CATEGORIES.map((cat) => ({
    category: cat.id,
    count: all.filter((c) => c.category === cat.id).length,
  })).filter((x) => x.count > 0);

  const byHostel = store.hostels.map((h) => {
    const hc = all.filter((c) => c.hostelId === h.id);
    return {
      hostelId: h.id,
      hostelCode: h.code,
      hostelName: h.name,
      total: hc.length,
      open: hc.filter((c) => ACTIVE_COMPLAINT_STATUSES.includes(c.status)).length,
      resolved: hc.filter((c) => c.status === 'resolved' || c.status === 'closed').length,
      overdue: hc.filter((c) => Boolean(c.isOverdue)).length,
    };
  });

  const byStatus = [
    { status: 'Submitted', count: all.filter((c) => c.status === 'submitted').length },
    { status: 'Under Review', count: all.filter((c) => c.status === 'under_review').length },
    { status: 'Assigned', count: all.filter((c) => c.status === 'assigned').length },
    { status: 'Acknowledged', count: all.filter((c) => c.status === 'acknowledged').length },
    { status: 'In Progress', count: all.filter((c) => c.status === 'in_progress').length },
    { status: 'On Hold', count: all.filter((c) => c.status === 'on_hold').length },
    {
      status: 'Resolution Submitted',
      count: all.filter((c) => c.status === 'resolution_submitted').length,
    },
    { status: 'Resolved', count: all.filter((c) => c.status === 'resolved').length },
    { status: 'Closed', count: all.filter((c) => c.status === 'closed').length },
    { status: 'Rejected', count: all.filter((c) => c.status === 'rejected').length },
  ].filter((x) => x.count > 0);

  const byPriority = (['low', 'medium', 'high', 'urgent'] as const).map((p) => ({
    priority: capitalizeStatus(p),
    count: all.filter((c) => c.priority === p).length,
  }));

  return {
    stats: getAdminComplaintStats(user),
    byCategory,
    byHostel,
    byStatus,
    byPriority,
  };
}

export function assignStaffToComplaint(
  user: PublicUser,
  complaintId: string,
  rawStaffId: unknown,
  rawRemarks?: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can assign maintenance staff');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (complaint.status === 'closed' || complaint.status === 'rejected') {
    throw new ValidationError('Cannot assign personnel to a closed or rejected complaint');
  }

  const staffId = typeof rawStaffId === 'string' ? rawStaffId.trim() : '';
  const staff = store.staff.find((s) => s.id === staffId && s.active);
  if (!staff) throw new NotFoundError('Active maintenance staff member not found');

  if (!staff.assignedHostelIds.includes(complaint.hostelId)) {
    throw new ValidationError(
      `${staff.fullName} is not assigned to ${complaint.hostelName}`
    );
  }

  const remarks =
    typeof rawRemarks === 'string' && rawRemarks.trim() ? rawRemarks.trim().slice(0, 300) : undefined;
  const nowIso = new Date().toISOString();
  const prevStaffId = complaint.assignedStaffId;
  const isReassign = Boolean(prevStaffId);

  complaint.assignedStaffId = staff.id;
  complaint.assignedStaffName = staff.fullName;
  complaint.assignedStaffTrade = staff.specialty;
  if (
    complaint.status === 'submitted' ||
    complaint.status === 'under_review' ||
    (isReassign && prevStaffId !== staff.id)
  ) {
    complaint.status = 'assigned';
    complaint.acknowledgedAt = undefined;
    complaint.acknowledgedBy = undefined;
    complaint.startedAt = undefined;
    complaint.startedBy = undefined;
    complaint.holdReason = undefined;
    complaint.holdDetails = undefined;
    complaint.holdExpectedResumeDate = undefined;
    complaint.holdTimestamp = undefined;
    complaint.resolutionSubmittedAt = undefined;
    complaint.resolutionSubmittedBy = undefined;
  }
  complaint.updatedAt = nowIso;
  syncStaffAvailability(prevStaffId);
  syncStaffAvailability(staff.id);

  complaint.assignmentHistory.push({
    id: `asg-${crypto.randomUUID().slice(0, 8)}`,
    staffId: staff.id,
    staffName: staff.fullName,
    staffTrade: staff.specialty,
    assignedBy: user.fullName,
    assignedAt: nowIso,
    action: isReassign ? 'reassigned' : 'assigned',
    remarks,
  });

  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: complaint.status,
    label: isReassign
      ? `Reassigned to ${staff.fullName} (${staff.specialty})`
      : `Assigned to ${staff.fullName} (${staff.specialty})`,
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
    note: remarks,
  });

  addActivityLog(
    complaint.hostelId,
    complaint.hostelName,
    user.fullName,
    user.role,
    `${isReassign ? 'Reassigned' : 'Assigned'} ${complaint.ticketCode} to ${staff.fullName}`
  );

  pushNotificationOnce(
    getStudentUserId(complaint.studentId),
    `Technician Assigned (${complaint.ticketCode})`,
    `${staff.fullName} (${staff.roleTitle}) has been assigned to your complaint.`,
    'info',
    '/student/complaints'
  );

  pushNotificationOnce(
    getStaffUserId(staff.id),
    `${isReassign ? 'Task Reassigned' : 'New Task Assigned'}: ${complaint.ticketCode}`,
    `${user.fullName} assigned ${complaint.title} (Room ${complaint.roomNumber}, ${complaint.hostelName}).`,
    complaint.priority === 'urgent' || complaint.priority === 'high' ? 'alert' : 'info',
    `/staff/tasks/${complaint.id}`
  );

  return enrichComplaint(complaint);
}

export function unassignStaffFromComplaint(
  user: PublicUser,
  complaintId: string,
  rawRemarks?: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can unassign personnel');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (!complaint.assignedStaffId) {
    throw new ValidationError('No personnel is currently assigned to this complaint');
  }

  const prevStaffId = complaint.assignedStaffId;
  const prevStaffName = complaint.assignedStaffName || 'Staff';
  const prevTrade = complaint.assignedStaffTrade || 'General Maintenance';
  const remarks =
    typeof rawRemarks === 'string' && rawRemarks.trim() ? rawRemarks.trim().slice(0, 300) : undefined;
  const nowIso = new Date().toISOString();

  complaint.assignmentHistory.push({
    id: `asg-${crypto.randomUUID().slice(0, 8)}`,
    staffId: prevStaffId,
    staffName: prevStaffName,
    staffTrade: prevTrade,
    assignedBy: user.fullName,
    assignedAt: nowIso,
    action: 'unassigned',
    remarks,
  });

  complaint.assignedStaffId = undefined;
  complaint.assignedStaffName = undefined;
  complaint.assignedStaffTrade = undefined;
  if (
    complaint.status === 'assigned' ||
    complaint.status === 'acknowledged' ||
    complaint.status === 'in_progress' ||
    complaint.status === 'on_hold' ||
    complaint.status === 'resolution_submitted'
  ) {
    complaint.status = 'under_review';
    complaint.acknowledgedAt = undefined;
    complaint.acknowledgedBy = undefined;
    complaint.startedAt = undefined;
    complaint.startedBy = undefined;
    complaint.holdReason = undefined;
    complaint.holdDetails = undefined;
    complaint.holdExpectedResumeDate = undefined;
    complaint.holdTimestamp = undefined;
    complaint.resolutionSubmittedAt = undefined;
    complaint.resolutionSubmittedBy = undefined;
  }
  complaint.updatedAt = nowIso;
  syncStaffAvailability(prevStaffId);
  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: complaint.status,
    label: `Unassigned ${prevStaffName}`,
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
    note: remarks,
  });

  return enrichComplaint(complaint);
}

export function updateComplaintPriority(
  user: PublicUser,
  complaintId: string,
  rawPriority: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can change complaint priority');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (complaint.status === 'closed' || complaint.status === 'rejected') {
    throw new ValidationError('Cannot change priority of a closed or rejected complaint');
  }
  if (!isValidPriority(rawPriority)) {
    throw new ValidationError('Invalid priority value');
  }

  const prevPriority = complaint.priority;
  if (prevPriority === rawPriority) {
    return enrichComplaint(complaint);
  }

  const nowIso = new Date().toISOString();
  complaint.priority = rawPriority;
  complaint.dueAt = calculateDueAt(complaint.createdAt, rawPriority);
  complaint.updatedAt = nowIso;

  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: complaint.status,
    label: `Priority Updated (${capitalizeStatus(prevPriority)} → ${capitalizeStatus(rawPriority)})`,
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
  });

  if (rawPriority === 'urgent') {
    notifyAdmins(
      `Complaint ${complaint.ticketCode} Marked Urgent`,
      `${user.fullName} updated ${complaint.ticketCode} (${complaint.hostelName}) to Urgent priority.`,
      'alert',
      '/admin/complaints'
    );
  }

  if (complaint.assignedStaffId) {
    pushNotificationOnce(
      getStaffUserId(complaint.assignedStaffId),
      `Priority Updated: ${complaint.ticketCode}`,
      `${user.fullName} set priority to ${capitalizeStatus(rawPriority)} for ${complaint.title}.`,
      rawPriority === 'urgent' || rawPriority === 'high' ? 'alert' : 'info',
      `/staff/tasks/${complaint.id}`
    );
  }

  return enrichComplaint(complaint);
}

export function updateComplaintStatus(
  user: PublicUser,
  complaintId: string,
  rawStatus: unknown,
  rawReason?: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can update complaint status');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (!isValidStatus(rawStatus)) {
    throw new ValidationError('Invalid target status');
  }

  const allowedNext = VALID_STATUS_TRANSITIONS[complaint.status] ?? [];
  if (!allowedNext.includes(rawStatus)) {
    throw new ValidationError(
      `Invalid status transition: cannot move from "${capitalizeStatus(
        complaint.status
      )}" to "${capitalizeStatus(rawStatus)}"`
    );
  }

  const reason = typeof rawReason === 'string' ? rawReason.trim() : '';
  const isReopen =
    (complaint.status === 'resolved' ||
      complaint.status === 'closed' ||
      complaint.status === 'rejected') &&
    (rawStatus === 'in_progress' || rawStatus === 'under_review');

  if (
    (rawStatus === 'on_hold' || rawStatus === 'rejected' || isReopen) &&
    reason.length < 4
  ) {
    throw new ValidationError(
      `A reason (at least 4 characters) is required when setting status to ${capitalizeStatus(rawStatus)}`
    );
  }

  if (rawStatus === 'resolved') {
    throw new ValidationError('Please use the resolution workflow with a resolution summary');
  }
  if (rawStatus === 'assigned' && !complaint.assignedStaffId) {
    throw new ValidationError('Assign a maintenance technician before moving status to Assigned');
  }
  if (rawStatus === 'resolution_submitted' && !complaint.resolutionDetails?.summary) {
    throw new ValidationError('Resolution details must be submitted before setting status to Resolution Submitted');
  }

  const nowIso = new Date().toISOString();
  const prevStatus = complaint.status;
  complaint.status = rawStatus;
  if (rawStatus === 'rejected') {
    complaint.rejectionReason = reason;
  }
  if (rawStatus === 'on_hold') {
    complaint.holdReason = reason;
    complaint.holdTimestamp = nowIso;
  } else if (prevStatus === 'on_hold') {
    complaint.holdReason = undefined;
    complaint.holdDetails = undefined;
    complaint.holdExpectedResumeDate = undefined;
    complaint.holdTimestamp = undefined;
  }
  if (rawStatus === 'closed') {
    complaint.completedAt = complaint.completedAt ?? nowIso;
    complaint.resolutionNotes =
      complaint.resolutionNotes ?? complaint.resolutionDetails?.summary ?? 'Closed by warden/admin.';
  }
  if (prevStatus === 'resolution_submitted' && rawStatus === 'in_progress') {
    complaint.wardenReviewRemarks = reason || 'Additional work requested by Warden/Admin.';
    complaint.lastReopenReason = complaint.wardenReviewRemarks;
  }
  if (isReopen) {
    complaint.reopenedCount += 1;
    complaint.lastReopenReason = reason;
    complaint.completedAt = undefined;
    complaint.resolutionNotes = undefined;
    complaint.resolutionDetails = undefined;
    complaint.resolutionSubmittedAt = undefined;
    complaint.resolutionSubmittedBy = undefined;
    complaint.wardenReviewRemarks = undefined;
  }
  complaint.updatedAt = nowIso;
  syncStaffAvailability(complaint.assignedStaffId);

  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: rawStatus,
    label: isReopen
      ? `Reopened (${capitalizeStatus(rawStatus)})`
      : prevStatus === 'resolution_submitted' && rawStatus === 'in_progress'
        ? 'Revision Requested by Warden/Admin'
        : `Moved to ${capitalizeStatus(rawStatus)}`,
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
    note: reason || undefined,
  });

  if (complaint.assignedStaffId && (isReopen || (prevStatus === 'resolution_submitted' && rawStatus === 'in_progress'))) {
    pushNotificationOnce(
      getStaffUserId(complaint.assignedStaffId),
      isReopen ? `Task Reopened: ${complaint.ticketCode}` : `Revision Requested: ${complaint.ticketCode}`,
      `${user.fullName}: ${reason || 'Please inspect and follow up.'}`,
      'warning',
      `/staff/tasks/${complaint.id}`
    );
  }

  addActivityLog(
    complaint.hostelId,
    complaint.hostelName,
    user.fullName,
    user.role,
    `Updated ${complaint.ticketCode} status to ${capitalizeStatus(rawStatus)}`
  );

  pushNotificationOnce(
    getStudentUserId(complaint.studentId),
    `Complaint ${complaint.ticketCode}: ${capitalizeStatus(rawStatus)}`,
    reason
      ? `Your complaint status changed to ${capitalizeStatus(rawStatus)} (${reason}).`
      : `Your complaint status changed to ${capitalizeStatus(rawStatus)}.`,
    rawStatus === 'rejected' ? 'alert' : 'info',
    '/student/complaints'
  );

  return enrichComplaint(complaint);
}

export function resolveComplaint(
  user: PublicUser,
  complaintId: string,
  rawPayload: Record<string, unknown>
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can resolve complaints');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  const allowedNext = VALID_STATUS_TRANSITIONS[complaint.status] ?? [];
  if (!allowedNext.includes('resolved')) {
    throw new ValidationError(
      `Complaint must be In Progress before resolving (current status: ${capitalizeStatus(
        complaint.status
      )})`
    );
  }

  const summary =
    typeof rawPayload.summary === 'string' && rawPayload.summary.trim()
      ? rawPayload.summary.trim()
      : complaint.resolutionDetails?.summary ?? '';
  const workPerformed =
    typeof rawPayload.workPerformed === 'string' && rawPayload.workPerformed.trim()
      ? rawPayload.workPerformed.trim()
      : complaint.resolutionDetails?.workPerformed ?? '';
  const materialsUsed =
    typeof rawPayload.materialsUsed === 'string' && rawPayload.materialsUsed.trim()
      ? rawPayload.materialsUsed.trim()
      : complaint.resolutionDetails?.materialsUsed;

  if (summary.length < 5 || summary.length > 400) {
    throw new ValidationError('Resolution summary is required (5–400 characters)');
  }
  if (workPerformed.length < 5 || workPerformed.length > 500) {
    throw new ValidationError('Work performed description is required (5–500 characters)');
  }

  const nowIso = new Date().toISOString();
  complaint.status = 'resolved';
  complaint.completedAt = nowIso;
  complaint.wardenReviewRemarks =
    typeof rawPayload.wardenReviewRemarks === 'string' && rawPayload.wardenReviewRemarks.trim()
      ? rawPayload.wardenReviewRemarks.trim()
      : undefined;
  complaint.resolutionNotes = summary;
  complaint.resolutionDetails = {
    summary,
    workPerformed,
    materialsUsed,
    resolvedBy: user.fullName,
    resolvedAt: nowIso,
  };
  complaint.updatedAt = nowIso;
  syncStaffAvailability(complaint.assignedStaffId);

  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: 'resolved',
    label: 'Complaint Resolved',
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
    note: summary,
  });

  addActivityLog(
    complaint.hostelId,
    complaint.hostelName,
    user.fullName,
    user.role,
    `Resolved complaint ${complaint.ticketCode}`
  );

  pushNotificationOnce(
    getStudentUserId(complaint.studentId),
    `Complaint ${complaint.ticketCode} Resolved`,
    `Resolution: ${summary}`,
    'success',
    '/student/complaints'
  );

  if (complaint.assignedStaffId) {
    pushNotificationOnce(
      getStaffUserId(complaint.assignedStaffId),
      `Resolution Approved: ${complaint.ticketCode}`,
      `${user.fullName} approved completion of ${complaint.title}.`,
      'success',
      `/staff/tasks/${complaint.id}`
    );
  }

  return enrichComplaint(complaint);
}

export function rejectComplaint(
  user: PublicUser,
  complaintId: string,
  rawReason: unknown
): MaintenanceComplaint {
  return updateComplaintStatus(user, complaintId, 'rejected', rawReason);
}

export function escalateComplaint(
  user: PublicUser,
  complaintId: string,
  rawReason: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can escalate complaints');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);

  if (!ACTIVE_COMPLAINT_STATUSES.includes(complaint.status)) {
    throw new ValidationError('Only active complaints can be escalated');
  }
  if (complaint.escalated) {
    throw new ConflictError(`Complaint ${complaint.ticketCode} has already been escalated`);
  }

  const reason = typeof rawReason === 'string' ? rawReason.trim() : '';
  if (reason.length < 5 || reason.length > 300) {
    throw new ValidationError('Escalation reason is required (5–300 characters)');
  }

  const nowIso = new Date().toISOString();
  complaint.escalated = true;
  complaint.escalationReason = reason;
  complaint.escalatedBy = user.fullName;
  complaint.escalatedAt = nowIso;
  if (complaint.priority !== 'urgent') {
    complaint.priority = 'high';
    complaint.dueAt = calculateDueAt(complaint.createdAt, 'high');
  }
  complaint.updatedAt = nowIso;

  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: complaint.status,
    label: 'Complaint Escalated',
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
    note: reason,
  });

  addActivityLog(
    complaint.hostelId,
    complaint.hostelName,
    user.fullName,
    user.role,
    `Escalated complaint ${complaint.ticketCode}`
  );

  notifyHostelWardens(
    complaint.hostelId,
    `Escalated Complaint ${complaint.ticketCode}`,
    `${user.fullName} escalated ${complaint.ticketCode}: ${reason}`,
    'alert',
    '/warden/complaints'
  );
  notifyAdmins(
    `Escalated Complaint ${complaint.ticketCode}`,
    `${complaint.hostelName} • ${complaint.title}: ${reason}`,
    'alert',
    '/admin/complaints'
  );

  return enrichComplaint(complaint);
}

export function addInternalNote(
  user: PublicUser,
  complaintId: string,
  rawNote: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Internal notes are restricted to Warden and Admin personnel');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);
  if (complaint.status === 'closed' || complaint.status === 'rejected') {
    throw new ValidationError('Cannot add internal notes to a closed or rejected complaint');
  }

  const note = typeof rawNote === 'string' ? rawNote.trim() : '';
  if (note.length < 3 || note.length > 500) {
    throw new ValidationError('Internal note must be between 3 and 500 characters');
  }

  const nowIso = new Date().toISOString();
  complaint.internalNotes.push({
    id: `in-${crypto.randomUUID().slice(0, 8)}`,
    authorName: user.fullName,
    authorRole: user.role,
    note,
    createdAt: nowIso,
  });
  complaint.updatedAt = nowIso;

  return enrichComplaint(complaint);
}

export function addStudentVisibleUpdate(
  user: PublicUser,
  complaintId: string,
  rawMessage: unknown
): MaintenanceComplaint {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can post official updates');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);
  if (complaint.status === 'closed' || complaint.status === 'rejected') {
    throw new ValidationError('Cannot post updates to a closed or rejected complaint');
  }

  const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
  if (message.length < 3 || message.length > 500) {
    throw new ValidationError('Update message must be between 3 and 500 characters');
  }

  const nowIso = new Date().toISOString();
  complaint.comments.push({
    id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
    authorName: user.fullName,
    authorRole: user.role,
    message,
    kind: 'official_update',
    createdAt: nowIso,
  });
  complaint.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    status: complaint.status,
    label: 'Official Update Posted',
    timestamp: nowIso,
    actor: user.fullName,
    actorRole: user.role,
    note: message,
  });
  complaint.updatedAt = nowIso;

  pushNotificationOnce(
    getStudentUserId(complaint.studentId),
    `Update on ${complaint.ticketCode}`,
    `${user.fullName}: ${message}`,
    'info',
    '/student/complaints'
  );

  return enrichComplaint(complaint);
}

export function getAvailableStaffForComplaint(
  user: PublicUser,
  hostelId?: string,
  category?: string
): StaffMember[] {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can view assignable personnel');
  }

  let staffList = store.staff.filter((s) => s.active);

  if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    if (hostelId && !scope.includes(hostelId)) {
      throw new ForbiddenError('Requested hostel is outside your assigned scope');
    }
    staffList = staffList.filter((s) =>
      s.assignedHostelIds.some((hid) => (hostelId ? hid === hostelId : scope.includes(hid)))
    );
  } else if (hostelId) {
    staffList = staffList.filter((s) => s.assignedHostelIds.includes(hostelId));
  }

  const recommendedTrade = isValidCategory(category)
    ? COMPLAINT_CATEGORIES.find((c) => c.id === category)?.recommendedTrade
    : undefined;

  return [...staffList].sort((a, b) => {
    const aMatch = recommendedTrade && a.specialty === recommendedTrade ? 1 : 0;
    const bMatch = recommendedTrade && b.specialty === recommendedTrade ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    const availRank = { available: 2, busy: 1, off_duty: 0 };
    return availRank[b.availability] - availRank[a.availability];
  });
}

export function getAssignmentHistory(user: PublicUser, complaintId: string) {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Assignment history is restricted to Warden and Admin personnel');
  }
  const complaint = store.complaints.find((c) => c.id === complaintId);
  if (!complaint) throw new NotFoundError('Complaint not found');
  assertComplaintAccess(user, complaint);
  return complaint.assignmentHistory;
}

export function getComplaintsMetadata() {
  return {
    categories: COMPLAINT_CATEGORIES,
    slaHours: DEMO_SLA_HOURS,
    validTransitions: VALID_STATUS_TRANSITIONS,
  };
}
