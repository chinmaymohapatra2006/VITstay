import crypto from 'node:crypto';
import { canAccessHostel } from '../config/rbac.js';
import { store } from '../data/store.js';
import { PublicUser, VisitorRequest, VisitorStatus } from '../types/index.js';
import {
  ConflictError,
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

function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number.parseInt(hStr ?? '0', 10);
  const m = Number.parseInt(mStr ?? '0', 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function isValidTime24(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function assertWardenScopeOrAdmin(user: PublicUser, hostelId: string): void {
  if (user.role === 'admin') return;
  if (user.role === 'warden') {
    if (!(user.assignedHostelIds ?? []).includes(hostelId)) {
      throw new ForbiddenError('Access denied: visitor request belongs to a hostel outside your scope');
    }
    return;
  }
  throw new ForbiddenError('Insufficient permissions for visitor management action');
}

export function listVisitorsDetailedForUser(
  user: PublicUser,
  filters?: {
    status?: string;
    hostelId?: string;
    visitDate?: string;
    checkedInOnly?: boolean;
    q?: string;
  }
): VisitorRequest[] {
  if (filters?.hostelId && filters.hostelId !== 'all' && !canAccessHostel(user, filters.hostelId)) {
    throw new ForbiddenError('Access denied: requested hostel is outside your assigned scope');
  }

  let items: VisitorRequest[];
  if (user.role === 'admin') {
    items = [...store.visitorRequests];
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    items = store.visitorRequests.filter((v) => scope.includes(v.hostelId));
  } else if (user.role === 'student') {
    items = store.visitorRequests.filter((v) => v.studentId === user.studentId);
  } else {
    items = [];
  }

  if (filters?.hostelId && filters.hostelId !== 'all') {
    items = items.filter((v) => v.hostelId === filters.hostelId);
  }
  if (filters?.checkedInOnly) {
    items = items.filter((v) => v.status === 'checked_in');
  } else if (filters?.status && filters.status !== 'all') {
    items = items.filter((v) => v.status === filters.status);
  }
  if (filters?.visitDate && filters.visitDate.trim()) {
    items = items.filter((v) => v.visitDate === filters.visitDate?.trim());
  }
  if (filters?.q && filters.q.trim()) {
    const term = filters.q.trim().toLowerCase();
    items = items.filter(
      (v) =>
        v.visitorCode.toLowerCase().includes(term) ||
        v.visitorName.toLowerCase().includes(term) ||
        v.studentName.toLowerCase().includes(term) ||
        (v.registrationNumber ?? '').toLowerCase().includes(term) ||
        v.roomNumber.toLowerCase().includes(term) ||
        v.relationship.toLowerCase().includes(term) ||
        v.purpose.toLowerCase().includes(term)
    );
  }

  return items.sort(
    (a, b) =>
      new Date(b.updatedAt ?? b.createdAt).getTime() -
      new Date(a.updatedAt ?? a.createdAt).getTime()
  );
}

export function getVisitorStatsForUser(user: PublicUser, hostelIdFilter?: string) {
  const scoped = listVisitorsDetailedForUser(user, { hostelId: hostelIdFilter });
  const todayStr = new Date().toISOString().slice(0, 10);

  return {
    total: scoped.length,
    pending: scoped.filter((v) => v.status === 'pending' || v.status === 'under_review').length,
    approved: scoped.filter((v) => v.status === 'approved').length,
    checkedIn: scoped.filter((v) => v.status === 'checked_in').length,
    checkedOut: scoped.filter((v) => v.status === 'checked_out').length,
    rejected: scoped.filter((v) => v.status === 'rejected').length,
    cancelled: scoped.filter((v) => v.status === 'cancelled').length,
    expectedToday: scoped.filter(
      (v) =>
        v.visitDate === todayStr &&
        (v.status === 'approved' || v.status === 'pending' || v.status === 'checked_in')
    ).length,
  };
}

export function createVisitorRequestForStudent(
  user: PublicUser,
  payload: {
    visitorName: string;
    relationship: string;
    visitorPhone: string;
    visitDate: string;
    expectedArrivalTime?: string;
    expectedDepartureTime?: string;
    timeSlot?: string;
    visitorCount?: number;
    organization?: string;
    vehicleInfo?: string;
    purpose: string;
    notes?: string;
  }
): VisitorRequest {
  if (user.role !== 'student' || !user.studentId) {
    throw new ForbiddenError('Only students can register visitor requests');
  }

  const student = store.students.find((s) => s.id === user.studentId);
  if (!student) throw new NotFoundError('Student profile not found');
  if (!student.hostelId || !student.roomId) {
    throw new ValidationError('An active room allocation is required before registering visitors');
  }

  const hostel = store.hostels.find((h) => h.id === student.hostelId);
  const room = store.rooms.find((r) => r.id === student.roomId);
  if (!hostel || !room) throw new NotFoundError('Student hostel/room allocation not found');

  const visitorName = (payload.visitorName ?? '').trim();
  const relationship = (payload.relationship ?? '').trim();
  const visitorPhone = (payload.visitorPhone ?? '').trim();
  const purpose = (payload.purpose ?? '').trim();
  const visitDate = (payload.visitDate ?? '').trim();

  if (visitorName.length < 2 || visitorName.length > 80) {
    throw new ValidationError('Visitor full name must be between 2 and 80 characters');
  }
  if (relationship.length < 2 || relationship.length > 40) {
    throw new ValidationError('Relationship to student must be between 2 and 40 characters');
  }
  if (visitorPhone.length < 8 || visitorPhone.length > 20 || !/^[+\d\s()-]+$/.test(visitorPhone)) {
    throw new ValidationError('Please provide a valid visitor phone number (8-20 digits/symbols)');
  }
  if (purpose.length < 5 || purpose.length > 240) {
    throw new ValidationError('Purpose of visit must be between 5 and 240 characters');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
    throw new ValidationError('Visit date must be in YYYY-MM-DD format');
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  if (visitDate < todayStr) {
    throw new ValidationError('Visit date cannot be in the past');
  }

  const arrTime = payload.expectedArrivalTime?.trim();
  const depTime = payload.expectedDepartureTime?.trim();
  let formattedSlot = payload.timeSlot?.trim() || '';

  if (arrTime || depTime) {
    if (!arrTime || !depTime || !isValidTime24(arrTime) || !isValidTime24(depTime)) {
      throw new ValidationError('Arrival and departure times must be valid HH:MM (24h) values');
    }
    if (depTime <= arrTime) {
      throw new ValidationError('Expected departure time must be after expected arrival time');
    }
    formattedSlot = `${formatTime12h(arrTime)} - ${formatTime12h(depTime)}`;
  } else if (!formattedSlot) {
    formattedSlot = '10:00 AM - 01:00 PM';
  }

  const visitorCount = payload.visitorCount !== undefined ? Number(payload.visitorCount) : 1;
  if (!Number.isInteger(visitorCount) || visitorCount < 1 || visitorCount > 5) {
    throw new ValidationError('Number of visitors must be between 1 and 5');
  }

  const maxCode = store.visitorRequests.reduce((max, item) => {
    const num = Number.parseInt(item.visitorCode.replace('VIS-', ''), 10);
    return Number.isNaN(num) ? max : Math.max(max, num);
  }, 420);

  const now = new Date().toISOString();
  const visitor: VisitorRequest = {
    id: `vis-${crypto.randomUUID().slice(0, 8)}`,
    visitorCode: `VIS-${maxCode + 1}`,
    studentId: student.id,
    studentName: student.fullName,
    registrationNumber: student.registrationNumber,
    hostelId: hostel.id,
    hostelName: hostel.name,
    roomNumber: room.roomNumber,
    visitorName,
    relationship,
    visitorPhone,
    visitDate,
    expectedArrivalTime: arrTime,
    expectedDepartureTime: depTime,
    timeSlot: formattedSlot,
    visitorCount,
    organization: payload.organization?.trim() || undefined,
    vehicleInfo: payload.vehicleInfo?.trim() || undefined,
    purpose,
    notes: payload.notes?.trim() || undefined,
    status: 'pending',
    history: [
      {
        id: `vh-${crypto.randomUUID().slice(0, 8)}`,
        action: 'Visitor request submitted',
        timestamp: now,
        actor: student.fullName,
        actorRole: 'student',
        note: payload.notes?.trim() || undefined,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  store.visitorRequests.unshift(visitor);

  notifyHostelWardens(
    hostel.id,
    'New Visitor Approval Request',
    `${student.fullName} (${room.roomNumber}) registered visitor ${visitorName} (${relationship}) for ${visitDate}.`,
    'info',
    '/warden/visitors'
  );

  recordActivityLog(
    hostel.id,
    hostel.name,
    student.fullName,
    'student',
    `Registered visitor pass ${visitor.visitorCode} for ${visitorName} on ${visitDate}`,
    'visitor'
  );

  return visitor;
}

export function cancelVisitorRequestForStudent(user: PublicUser, visitorId: string): VisitorRequest {
  const visitor = store.visitorRequests.find((v) => v.id === visitorId);
  if (!visitor) throw new NotFoundError('Visitor request not found');

  if (user.role !== 'student' || visitor.studentId !== user.studentId) {
    throw new ForbiddenError('Access denied: you can only cancel your own visitor requests');
  }

  const cancellable: VisitorStatus[] = ['pending', 'under_review', 'approved'];
  if (!cancellable.includes(visitor.status)) {
    throw new ValidationError(
      `Visitor request ${visitor.visitorCode} with status '${visitor.status}' cannot be cancelled`
    );
  }

  const now = new Date().toISOString();
  visitor.status = 'cancelled';
  visitor.updatedAt = now;
  visitor.history = [
    ...(visitor.history ?? []),
    {
      id: `vh-${crypto.randomUUID().slice(0, 8)}`,
      action: 'Cancelled by student',
      timestamp: now,
      actor: user.fullName,
      actorRole: user.role,
    },
  ];

  recordActivityLog(
    visitor.hostelId,
    visitor.hostelName,
    user.fullName,
    user.role,
    `Cancelled visitor pass ${visitor.visitorCode}`,
    'visitor'
  );

  return visitor;
}

export function reviewVisitorRequest(
  user: PublicUser,
  visitorId: string,
  payload: {
    decision: 'under_review' | 'approve' | 'reject';
    remarks?: string;
    rejectionReason?: string;
  }
): VisitorRequest {
  const visitor = store.visitorRequests.find((v) => v.id === visitorId);
  if (!visitor) throw new NotFoundError('Visitor request not found');
  assertWardenScopeOrAdmin(user, visitor.hostelId);

  if (visitor.status !== 'pending' && visitor.status !== 'under_review') {
    throw new ValidationError(
      `Visitor request ${visitor.visitorCode} has status '${visitor.status}' and cannot be reviewed again`
    );
  }

  const now = new Date().toISOString();

  if (payload.decision === 'under_review') {
    visitor.status = 'under_review';
    visitor.reviewedBy = user.fullName;
    visitor.updatedAt = now;
    visitor.history = [
      ...(visitor.history ?? []),
      {
        id: `vh-${crypto.randomUUID().slice(0, 8)}`,
        action: 'Marked under review',
        timestamp: now,
        actor: user.fullName,
        actorRole: user.role,
        note: payload.remarks?.trim() || undefined,
      },
    ];
    return visitor;
  }

  if (payload.decision === 'reject') {
    const reason = (payload.rejectionReason ?? payload.remarks ?? '').trim();
    if (reason.length < 5) {
      throw new ValidationError('Please provide a clear rejection reason (at least 5 characters)');
    }
    visitor.status = 'rejected';
    visitor.reviewedBy = user.fullName;
    visitor.reviewedAt = now;
    visitor.rejectionReason = reason;
    visitor.updatedAt = now;
    visitor.history = [
      ...(visitor.history ?? []),
      {
        id: `vh-${crypto.randomUUID().slice(0, 8)}`,
        action: 'Rejected',
        timestamp: now,
        actor: user.fullName,
        actorRole: user.role,
        note: reason,
      },
    ];

    pushNotificationOnce(
      getStudentUserId(visitor.studentId),
      'Visitor Request Rejected',
      `Visitor request ${visitor.visitorCode} (${visitor.visitorName}) was rejected: ${reason}`,
      'warning',
      '/student/visitors'
    );

    recordActivityLog(
      visitor.hostelId,
      visitor.hostelName,
      user.fullName,
      user.role,
      `Rejected visitor request ${visitor.visitorCode} for ${visitor.visitorName}`,
      'visitor'
    );

    return visitor;
  }

  // Approve
  const details =
    payload.remarks?.trim() ||
    `Gate pass approved; report at ${visitor.hostelName} reception with valid photo ID.`;
  visitor.status = 'approved';
  visitor.reviewedBy = user.fullName;
  visitor.reviewedAt = now;
  visitor.approvalDetails = details;
  visitor.updatedAt = now;
  visitor.history = [
    ...(visitor.history ?? []),
    {
      id: `vh-${crypto.randomUUID().slice(0, 8)}`,
      action: 'Approved by warden/admin',
      timestamp: now,
      actor: user.fullName,
      actorRole: user.role,
      note: details,
    },
  ];

  pushNotificationOnce(
    getStudentUserId(visitor.studentId),
    'Visitor Pass Approved',
    `Visitor pass ${visitor.visitorCode} for ${visitor.visitorName} (${visitor.visitDate}) is approved.`,
    'success',
    '/student/visitors'
  );

  recordActivityLog(
    visitor.hostelId,
    visitor.hostelName,
    user.fullName,
    user.role,
    `Approved visitor pass ${visitor.visitorCode} for ${visitor.visitorName}`,
    'visitor'
  );

  return visitor;
}

export function checkInVisitor(
  user: PublicUser,
  visitorId: string,
  note?: string
): VisitorRequest {
  const visitor = store.visitorRequests.find((v) => v.id === visitorId);
  if (!visitor) throw new NotFoundError('Visitor request not found');
  assertWardenScopeOrAdmin(user, visitor.hostelId);

  if (visitor.status === 'checked_in') {
    throw new ConflictError(`Visitor ${visitor.visitorName} (${visitor.visitorCode}) is already checked in`);
  }
  if (visitor.status === 'checked_out') {
    throw new ConflictError(`Visitor pass ${visitor.visitorCode} has already completed check-out`);
  }
  if (visitor.status !== 'approved') {
    throw new ValidationError(
      `Only approved visitor requests can be checked in (current status: '${visitor.status}')`
    );
  }

  const now = new Date().toISOString();
  visitor.status = 'checked_in';
  visitor.actualCheckInAt = now;
  visitor.checkInActor = user.fullName;
  visitor.updatedAt = now;
  visitor.history = [
    ...(visitor.history ?? []),
    {
      id: `vh-${crypto.randomUUID().slice(0, 8)}`,
      action: 'Visitor checked in',
      timestamp: now,
      actor: user.fullName,
      actorRole: user.role,
      note: note?.trim() || undefined,
    },
  ];

  pushNotificationOnce(
    getStudentUserId(visitor.studentId),
    'Visitor Checked In',
    `${visitor.visitorName} (${visitor.visitorCode}) has checked in at ${visitor.hostelName} reception.`,
    'info',
    '/student/visitors'
  );

  recordActivityLog(
    visitor.hostelId,
    visitor.hostelName,
    user.fullName,
    user.role,
    `Checked in visitor ${visitor.visitorName} (${visitor.visitorCode})`,
    'visitor'
  );

  return visitor;
}

export function checkOutVisitor(
  user: PublicUser,
  visitorId: string,
  note?: string
): VisitorRequest {
  const visitor = store.visitorRequests.find((v) => v.id === visitorId);
  if (!visitor) throw new NotFoundError('Visitor request not found');
  assertWardenScopeOrAdmin(user, visitor.hostelId);

  if (visitor.status === 'checked_out') {
    throw new ConflictError(`Visitor ${visitor.visitorName} (${visitor.visitorCode}) is already checked out`);
  }
  if (visitor.status !== 'checked_in') {
    throw new ValidationError(
      `Visitor must be checked in before check-out (current status: '${visitor.status}')`
    );
  }

  const now = new Date().toISOString();
  visitor.status = 'checked_out';
  visitor.actualCheckOutAt = now;
  visitor.checkOutActor = user.fullName;
  visitor.updatedAt = now;
  visitor.history = [
    ...(visitor.history ?? []),
    {
      id: `vh-${crypto.randomUUID().slice(0, 8)}`,
      action: 'Visitor checked out',
      timestamp: now,
      actor: user.fullName,
      actorRole: user.role,
      note: note?.trim() || undefined,
    },
  ];

  pushNotificationOnce(
    getStudentUserId(visitor.studentId),
    'Visitor Checked Out',
    `${visitor.visitorName} (${visitor.visitorCode}) has checked out from ${visitor.hostelName}.`,
    'info',
    '/student/visitors'
  );

  recordActivityLog(
    visitor.hostelId,
    visitor.hostelName,
    user.fullName,
    user.role,
    `Checked out visitor ${visitor.visitorName} (${visitor.visitorCode})`,
    'visitor'
  );

  return visitor;
}
