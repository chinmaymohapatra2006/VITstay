import crypto from 'node:crypto';
import { store } from '../data/store.js';
import { toPublicUser } from '../middleware/authMiddleware.js';
import { Announcement, LeaveRequest, LeaveType, PublicUser } from '../types/index.js';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../utils/errors.js';
import {
  getStudentUserId,
  notifyHostelWardens,
  pushNotificationOnce,
  recordActivityLog,
} from '../utils/notifications.js';
import {
  ensurePlainObject,
  getLocalTodayIsoDate,
  optionalTrimmedString,
  requireEnumValue,
  requireNonEmptyString,
  requireValidCalendarDate,
} from '../utils/validation.js';

const LEAVE_TYPES: readonly LeaveType[] = [
  'Home Visit',
  'Weekend Outpass',
  'Medical Leave',
  'Academic Event',
];

const ANNOUNCEMENT_CATEGORIES: readonly Announcement['category'][] = [
  'General',
  'Maintenance',
  'Mess',
  'Security',
  'Events',
];

export function createLeaveRequest(
  user: PublicUser,
  rawPayload: unknown
): LeaveRequest {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Only students can submit leave/outpass requests');
  }

  const payload = ensurePlainObject(rawPayload);

  const student = store.students.find((s) => s.id === user.studentId);
  if (!student) throw new NotFoundError('Student profile not found');
  if (!student.hostelId || !student.roomId) {
    throw new ValidationError('Active hostel/room allocation is required before applying for leave');
  }

  const hostel = store.hostels.find((h) => h.id === student.hostelId);
  const room = store.rooms.find((r) => r.id === student.roomId);
  if (!hostel || !room) throw new NotFoundError('Student hostel or room not found');

  const leaveType = requireEnumValue(payload.leaveType, LEAVE_TYPES, 'Leave type');
  const fromDate = requireValidCalendarDate(payload.fromDate, 'Departure date');
  const toDate = requireValidCalendarDate(payload.toDate, 'Return date');
  const destination = requireNonEmptyString(payload.destination, 'Destination');
  const reason = requireNonEmptyString(payload.reason, 'Reason');
  const departureTime = optionalTrimmedString(payload.departureTime, 'Departure time');
  const returnTime = optionalTrimmedString(payload.returnTime, 'Return time');

  const todayStr = getLocalTodayIsoDate();
  if (fromDate < todayStr) {
    throw new ValidationError('Departure date cannot be in the past');
  }
  if (toDate < fromDate) {
    throw new ValidationError('Return date cannot be earlier than departure date');
  }
  if (destination.length < 3 || destination.length > 120) {
    throw new ValidationError('Destination must be between 3 and 120 characters');
  }
  if (reason.length < 6 || reason.length > 300) {
    throw new ValidationError('Reason must be between 6 and 300 characters');
  }

  const maxCode = store.leaveRequests.reduce((max, item) => {
    const num = Number.parseInt(item.requestCode.replace('OUT-', ''), 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 910);

  const leave: LeaveRequest = {
    id: `lv-${crypto.randomUUID().slice(0, 8)}`,
    requestCode: `OUT-${maxCode + 1}`,
    studentId: student.id,
    studentName: student.fullName,
    registrationNumber: student.registrationNumber,
    hostelId: hostel.id,
    hostelName: hostel.name,
    roomNumber: room.roomNumber,
    leaveType,
    fromDate,
    toDate,
    departureTime,
    returnTime,
    destination,
    reason,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  store.leaveRequests.unshift(leave);

  notifyHostelWardens(
    hostel.id,
    'New Outpass / Leave Request',
    `${student.fullName} (${room.roomNumber}) requested ${leave.leaveType} (${fromDate} to ${toDate}).`,
    'info',
    '/warden/leave-approvals'
  );

  recordActivityLog(
    hostel.id,
    hostel.name,
    student.fullName,
    'student',
    `Submitted ${leave.leaveType} request ${leave.requestCode}`,
    'leave'
  );

  return leave;
}

export function cancelLeaveRequest(user: PublicUser, leaveId: string): LeaveRequest {
  const leave = store.leaveRequests.find((l) => l.id === leaveId);
  if (!leave) throw new NotFoundError('Leave request not found');
  if (user.role !== 'student' || leave.studentId !== user.studentId) {
    throw new ForbiddenError('Access denied: you can only cancel your own leave requests');
  }
  if (leave.status !== 'pending') {
    throw new ValidationError(`Cannot cancel a leave request with status '${leave.status}'`);
  }

  leave.status = 'cancelled';

  recordActivityLog(
    leave.hostelId,
    leave.hostelName,
    user.fullName,
    user.role,
    `Cancelled outpass request ${leave.requestCode}`,
    'leave'
  );

  return leave;
}

export function reviewLeaveRequest(
  user: PublicUser,
  leaveId: string,
  rawPayload: unknown
): LeaveRequest {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can approve or reject leave requests');
  }

  const payload = ensurePlainObject(rawPayload);
  const leave = store.leaveRequests.find((l) => l.id === leaveId);
  if (!leave) throw new NotFoundError('Leave request not found');

  if (user.role === 'warden' && !(user.assignedHostelIds ?? []).includes(leave.hostelId)) {
    throw new ForbiddenError('Access denied: leave request belongs to a hostel outside your scope');
  }
  if (leave.status !== 'pending') {
    throw new ValidationError(`Leave request ${leave.requestCode} has already been ${leave.status}`);
  }

  const decision = requireEnumValue(payload.decision, ['approve', 'reject'] as const, 'Decision');
  const remarks = optionalTrimmedString(payload.remarks, 'Remarks') ?? '';
  if (decision === 'reject' && remarks.length < 4) {
    throw new ValidationError('Please provide rejection remarks (at least 4 characters)');
  }

  leave.status = decision === 'approve' ? 'approved' : 'rejected';
  leave.reviewedBy = user.fullName;
  leave.wardenRemarks =
    remarks ||
    (decision === 'approve' ? 'Outpass approved by hostel office.' : 'Declined.');

  pushNotificationOnce(
    getStudentUserId(leave.studentId),
    `Outpass ${leave.requestCode} ${leave.status === 'approved' ? 'Approved' : 'Rejected'}`,
    `${user.fullName}: ${leave.wardenRemarks}`,
    leave.status === 'approved' ? 'success' : 'warning',
    '/student/leave-outpass'
  );

  recordActivityLog(
    leave.hostelId,
    leave.hostelName,
    user.fullName,
    user.role,
    `${leave.status === 'approved' ? 'Approved' : 'Rejected'} outpass ${leave.requestCode} for ${leave.studentName}`,
    'leave'
  );

  return leave;
}

export function createAnnouncementForUser(
  user: PublicUser,
  rawPayload: unknown
): Announcement {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Only wardens and administrators can publish announcements');
  }

  const payload = ensurePlainObject(rawPayload);
  const title = requireNonEmptyString(payload.title, 'Announcement title');
  const content = requireNonEmptyString(payload.content, 'Announcement content');
  if (title.length < 4 || title.length > 140) {
    throw new ValidationError('Announcement title must be between 4 and 140 characters');
  }
  if (content.length < 10 || content.length > 800) {
    throw new ValidationError('Announcement content must be between 10 and 800 characters');
  }

  const category: Announcement['category'] =
    typeof payload.category === 'string' &&
    ANNOUNCEMENT_CATEGORIES.includes(payload.category as Announcement['category'])
      ? (payload.category as Announcement['category'])
      : 'General';
  const priority: Announcement['priority'] =
    payload.priority === 'urgent' || payload.priority === 'important'
      ? payload.priority
      : 'normal';

  let targetHostelId =
    optionalTrimmedString(payload.targetHostelId, 'Target hostel') ??
    (user.role === 'admin' ? 'all' : '');
  if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    if (!targetHostelId) {
      targetHostelId = scope[0] ?? '';
    }
    if (targetHostelId === 'all' || !scope.includes(targetHostelId)) {
      throw new ForbiddenError('Wardens can only publish announcements to their assigned hostel(s)');
    }
  }

  const targetHostel =
    targetHostelId === 'all' ? undefined : store.hostels.find((h) => h.id === targetHostelId);
  if (targetHostelId !== 'all' && !targetHostel) {
    throw new NotFoundError('Target hostel not found');
  }

  const announcement: Announcement = {
    id: `ann-${crypto.randomUUID().slice(0, 8)}`,
    title,
    content,
    category,
    priority,
    targetHostelId,
    targetHostelName: targetHostel ? targetHostel.name : 'All Hostels',
    authorName: user.fullName,
    authorRole: user.role,
    publishedAt: new Date().toISOString(),
    pinned: Boolean(payload.pinned),
  };

  store.announcements.unshift(announcement);

  for (const student of store.students) {
    if (targetHostelId === 'all' || student.hostelId === targetHostelId) {
      pushNotificationOnce(
        student.userId,
        `${category} Notice: ${title}`,
        content.slice(0, 120),
        priority === 'urgent' ? 'alert' : priority === 'important' ? 'warning' : 'info',
        '/student/announcements'
      );
    }
  }

  recordActivityLog(
    targetHostelId === 'all' ? 'system' : targetHostelId,
    announcement.targetHostelName,
    user.fullName,
    user.role,
    `Published announcement: ${title}`,
    'announcement'
  );

  return announcement;
}

export function togglePinAnnouncement(user: PublicUser, id: string): Announcement {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Insufficient permissions');
  }
  const ann = store.announcements.find((a) => a.id === id);
  if (!ann) throw new NotFoundError('Announcement not found');
  if (
    user.role === 'warden' &&
    (ann.targetHostelId === 'all' || !(user.assignedHostelIds ?? []).includes(ann.targetHostelId))
  ) {
    throw new ForbiddenError('Wardens can only manage announcements in their assigned hostel');
  }
  ann.pinned = !ann.pinned;
  return ann;
}

export function deleteAnnouncement(user: PublicUser, id: string): { id: string; deleted: boolean } {
  if (user.role !== 'warden' && user.role !== 'admin') {
    throw new ForbiddenError('Insufficient permissions');
  }
  const idx = store.announcements.findIndex((a) => a.id === id);
  if (idx === -1) throw new NotFoundError('Announcement not found');
  const ann = store.announcements[idx];
  if (
    user.role === 'warden' &&
    (ann.targetHostelId === 'all' || !(user.assignedHostelIds ?? []).includes(ann.targetHostelId))
  ) {
    throw new ForbiddenError('Wardens can only delete announcements in their assigned hostel');
  }
  store.announcements.splice(idx, 1);
  return { id, deleted: true };
}

export function toggleUserStatusForAdmin(
  actor: PublicUser,
  targetUserId: string,
  status: 'active' | 'inactive'
) {
  if (actor.role !== 'admin') throw new ForbiddenError('Admin access required');
  const user = store.users.find((u) => u.id === targetUserId);
  if (!user) throw new NotFoundError('User account not found');
  if (user.id === actor.id && status === 'inactive') {
    throw new ValidationError('Administrators cannot deactivate their own active session account');
  }
  user.status = status === 'inactive' ? 'inactive' : 'active';
  if (user.status === 'inactive') {
    for (const [token, session] of store.sessions.entries()) {
      if (session.userId === user.id) {
        store.sessions.delete(token);
      }
    }
  }
  if (user.staffId) {
    const staff = store.staff.find((s) => s.id === user.staffId);
    if (staff) staff.active = user.status === 'active';
  }
  recordActivityLog(
    'system',
    'Campus Wide',
    actor.fullName,
    actor.role,
    `Set user ${user.fullName} (${user.role}) status to ${user.status}`,
    'auth'
  );
  return toPublicUser(user);
}
