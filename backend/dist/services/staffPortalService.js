import crypto from 'node:crypto';
import { ACTIVE_COMPLAINT_STATUSES, COMPLAINT_PRIORITIES, TERMINAL_COMPLAINT_STATUSES, computeIsOverdue, } from '../config/complaints.js';
import { store } from '../data/store.js';
import { toPublicUser } from '../middleware/authMiddleware.js';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError, } from '../utils/errors.js';
import { notifyAdmins, notifyHostelWardens, pushNotificationOnce, recordActivityLog, } from '../utils/notifications.js';
import { ensurePlainObject, optionalTrimmedString, requireNonEmptyString, requireValidCalendarDate, requireValidPhone, } from '../utils/validation.js';
import { syncStaffAvailability } from './complaintService.js';
const PRIORITY_WEIGHT = {
    low: 1,
    medium: 2,
    high: 3,
    urgent: 4,
};
const PROTECTED_STAFF_PROFILE_FIELDS = [
    'role',
    'staffId',
    'staffCode',
    'specialty',
    'assignedHostelIds',
    'active',
    'permissions',
    'status',
    'email',
    'username',
];
function capitalizeStatus(status) {
    return status
        .split('_')
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(' ');
}
export function getAuthenticatedStaffContext(user) {
    if (user.role !== 'staff' || !user.staffId) {
        throw new ForbiddenError('This resource is restricted to authenticated maintenance staff accounts');
    }
    const staff = store.staff.find((s) => s.id === user.staffId);
    if (!staff) {
        throw new NotFoundError('Staff member profile not found');
    }
    if (!staff.active || user.status !== 'active') {
        throw new ForbiddenError('Your staff account is inactive');
    }
    const assignedHostels = store.hostels
        .filter((h) => staff.assignedHostelIds.includes(h.id))
        .map((h) => ({ id: h.id, code: h.code, name: h.name }));
    return { staff, assignedHostels };
}
function getAssignedComplaintOrThrow(staff, idOrCode) {
    const normalized = idOrCode.trim().toLowerCase();
    const complaint = store.complaints.find((c) => c.id.toLowerCase() === normalized || c.ticketCode.toLowerCase() === normalized);
    if (!complaint) {
        throw new NotFoundError('Assigned maintenance task not found');
    }
    if (complaint.assignedStaffId !== staff.id) {
        throw new ForbiddenError('Access denied: this task is not assigned to your staff account');
    }
    return complaint;
}
export function sanitizeTaskForStaff(c) {
    const room = store.rooms.find((r) => r.id === c.roomId);
    const hostel = store.hostels.find((h) => h.id === c.hostelId);
    const building = hostel?.buildings.find((b) => b.id === room?.buildingId);
    const latestAssignment = [...c.assignmentHistory]
        .reverse()
        .find((a) => a.staffId === c.assignedStaffId && a.action !== 'unassigned');
    return {
        id: c.id,
        ticketCode: c.ticketCode,
        title: c.title,
        description: c.description,
        category: c.category,
        priority: c.priority,
        status: c.status,
        hostelId: c.hostelId,
        hostelName: c.hostelName,
        buildingName: building?.name ?? 'Main Wing',
        floor: room?.floor ?? 1,
        roomId: c.roomId,
        roomNumber: c.roomNumber,
        location: c.location,
        studentName: c.studentName,
        registrationNumber: c.registrationNumber,
        assignedStaffId: c.assignedStaffId,
        assignedStaffName: c.assignedStaffName,
        assignedStaffTrade: c.assignedStaffTrade,
        assignedBy: latestAssignment?.assignedBy ?? 'Hostel Warden',
        assignedAt: latestAssignment?.assignedAt ?? c.updatedAt,
        wardenInstructions: latestAssignment?.remarks,
        dueAt: c.dueAt,
        isOverdue: computeIsOverdue(c.status, c.dueAt),
        escalated: c.escalated,
        escalationReason: c.escalationReason,
        reopenedCount: c.reopenedCount,
        lastReopenReason: c.lastReopenReason,
        acknowledgedAt: c.acknowledgedAt,
        acknowledgedBy: c.acknowledgedBy,
        startedAt: c.startedAt,
        startedBy: c.startedBy,
        holdReason: c.holdReason,
        holdDetails: c.holdDetails,
        holdExpectedResumeDate: c.holdExpectedResumeDate,
        holdTimestamp: c.holdTimestamp,
        resolutionSubmittedAt: c.resolutionSubmittedAt,
        resolutionSubmittedBy: c.resolutionSubmittedBy,
        wardenReviewRemarks: c.wardenReviewRemarks,
        completedAt: c.completedAt,
        resolutionNotes: c.resolutionNotes,
        resolutionDetails: c.resolutionDetails,
        comments: c.comments,
        internalNotes: c.internalNotes,
        assignmentHistory: c.assignmentHistory,
        statusHistory: c.statusHistory,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
    };
}
export function getStaffDashboard(user) {
    const { staff, assignedHostels } = getAuthenticatedStaffContext(user);
    const allAssigned = store.complaints
        .filter((c) => c.assignedStaffId === staff.id)
        .map(sanitizeTaskForStaff);
    const active = allAssigned.filter((t) => ACTIVE_COMPLAINT_STATUSES.includes(t.status));
    const completed = allAssigned.filter((t) => t.status === 'resolved' || t.status === 'closed');
    const newUnacknowledged = allAssigned.filter((t) => t.status === 'assigned');
    const acknowledged = allAssigned.filter((t) => t.status === 'acknowledged');
    const inProgress = allAssigned.filter((t) => t.status === 'in_progress');
    const onHold = allAssigned.filter((t) => t.status === 'on_hold');
    const resolutionSubmitted = allAssigned.filter((t) => t.status === 'resolution_submitted');
    const highPriority = active.filter((t) => t.priority === 'urgent' || t.priority === 'high');
    const overdue = active.filter((t) => t.isOverdue);
    const todaysTasks = [...active]
        .sort((a, b) => {
        const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (pDiff !== 0)
            return pDiff;
        return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    })
        .slice(0, 6);
    const recentAssignments = [...allAssigned]
        .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime())
        .slice(0, 5);
    const assignedTicketCodes = new Set(allAssigned.map((t) => t.ticketCode));
    const recentActivity = store.activityLogs
        .filter((a) => a.category === 'complaint' &&
        Array.from(assignedTicketCodes).some((code) => a.action.includes(code)))
        .slice(0, 8);
    const unreadNotifications = store.notifications.filter((n) => n.userId === user.id && !n.read).length;
    return {
        staff,
        assignedHostels,
        unreadNotifications,
        stats: {
            totalAssigned: allAssigned.length,
            newUnacknowledged: newUnacknowledged.length,
            acknowledged: acknowledged.length,
            pending: newUnacknowledged.length + acknowledged.length + onHold.length,
            inProgress: inProgress.length,
            onHold: onHold.length,
            resolutionSubmitted: resolutionSubmitted.length,
            completed: completed.length,
            highPriority: highPriority.length,
            overdue: overdue.length,
        },
        todaysTasks,
        priorityTasks: highPriority.slice(0, 5),
        recentAssignments,
        recentActivity,
    };
}
export function listStaffTasks(user, filters) {
    const { staff } = getAuthenticatedStaffContext(user);
    let tasks = store.complaints
        .filter((c) => c.assignedStaffId === staff.id)
        .map(sanitizeTaskForStaff);
    if (filters?.hostelId && filters.hostelId !== 'all') {
        if (!staff.assignedHostelIds.includes(filters.hostelId)) {
            throw new ForbiddenError('Access denied: hostel is outside your assigned operational scope');
        }
        tasks = tasks.filter((t) => t.hostelId === filters.hostelId);
    }
    if (filters?.status && filters.status !== 'all') {
        const s = filters.status.toLowerCase();
        if (s === 'new' || s === 'unacknowledged') {
            tasks = tasks.filter((t) => t.status === 'assigned');
        }
        else if (s === 'completed') {
            tasks = tasks.filter((t) => t.status === 'resolved' || t.status === 'closed');
        }
        else if (s === 'active') {
            tasks = tasks.filter((t) => ACTIVE_COMPLAINT_STATUSES.includes(t.status));
        }
        else {
            tasks = tasks.filter((t) => t.status === s);
        }
    }
    if (filters?.priority && filters.priority !== 'all') {
        tasks = tasks.filter((t) => t.priority === filters.priority);
    }
    if (filters?.category && filters.category !== 'all') {
        tasks = tasks.filter((t) => t.category === filters.category);
    }
    if (filters?.overdueOnly) {
        tasks = tasks.filter((t) => t.isOverdue);
    }
    if (filters?.q && filters.q.trim()) {
        const term = filters.q.trim().toLowerCase();
        tasks = tasks.filter((t) => t.ticketCode.toLowerCase().includes(term) ||
            t.title.toLowerCase().includes(term) ||
            t.description.toLowerCase().includes(term) ||
            t.roomNumber.toLowerCase().includes(term) ||
            t.category.toLowerCase().includes(term) ||
            t.hostelName.toLowerCase().includes(term) ||
            t.studentName.toLowerCase().includes(term));
    }
    const sortBy = filters?.sortBy ?? 'priority';
    const sortOrder = filters?.sortOrder ?? 'desc';
    const dir = sortOrder === 'asc' ? 1 : -1;
    tasks.sort((a, b) => {
        switch (sortBy) {
            case 'priority':
                return (PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]) * dir;
            case 'dueAt':
                return (new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()) * dir;
            case 'assignedAt':
                return (new Date(a.assignedAt).getTime() - new Date(b.assignedAt).getTime()) * dir;
            case 'status':
                return a.status.localeCompare(b.status) * dir;
            case 'category':
                return a.category.localeCompare(b.category) * dir;
            default:
                return 0;
        }
    });
    return tasks;
}
export function getStaffTaskDetail(user, idOrCode) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    return sanitizeTaskForStaff(complaint);
}
export function getStaffTaskHistory(user, idOrCode) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    return {
        ticketCode: complaint.ticketCode,
        statusHistory: complaint.statusHistory,
        assignmentHistory: complaint.assignmentHistory,
    };
}
export function acknowledgeStaffTask(user, idOrCode, note) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    if (complaint.acknowledgedAt || complaint.status !== 'assigned') {
        throw new ConflictError(`Task ${complaint.ticketCode} is already ${capitalizeStatus(complaint.status)}`);
    }
    const nowIso = new Date().toISOString();
    complaint.status = 'acknowledged';
    complaint.acknowledgedAt = nowIso;
    complaint.acknowledgedBy = staff.fullName;
    complaint.updatedAt = nowIso;
    complaint.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: 'acknowledged',
        label: 'Assignment Acknowledged by Staff',
        timestamp: nowIso,
        actor: staff.fullName,
        actorRole: 'staff',
        note: note?.trim() || undefined,
    });
    notifyHostelWardens(complaint.hostelId, `Assignment Acknowledged (${complaint.ticketCode})`, `${staff.fullName} acknowledged task ${complaint.ticketCode} (${complaint.roomNumber}).`, 'info', '/warden/complaints');
    recordActivityLog(complaint.hostelId, complaint.hostelName, staff.fullName, 'staff', `Acknowledged assignment ${complaint.ticketCode}`, 'complaint');
    return sanitizeTaskForStaff(complaint);
}
export function startStaffTask(user, idOrCode, note) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    if (complaint.status === 'in_progress') {
        throw new ConflictError(`Work on ${complaint.ticketCode} has already started`);
    }
    if (complaint.status !== 'assigned' && complaint.status !== 'acknowledged') {
        throw new ValidationError(`Cannot start work from status "${capitalizeStatus(complaint.status)}"`);
    }
    const nowIso = new Date().toISOString();
    if (!complaint.acknowledgedAt) {
        complaint.acknowledgedAt = nowIso;
        complaint.acknowledgedBy = staff.fullName;
    }
    complaint.status = 'in_progress';
    complaint.startedAt = complaint.startedAt ?? nowIso;
    complaint.startedBy = staff.fullName;
    complaint.updatedAt = nowIso;
    staff.availability = 'busy';
    complaint.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: 'in_progress',
        label: 'Work Started by Staff',
        timestamp: nowIso,
        actor: staff.fullName,
        actorRole: 'staff',
        note: note?.trim() || undefined,
    });
    notifyHostelWardens(complaint.hostelId, `Work Started (${complaint.ticketCode})`, `${staff.fullName} started maintenance work on ${complaint.ticketCode} (${complaint.roomNumber}).`, 'info', '/warden/complaints');
    const studentUserId = store.students.find((s) => s.id === complaint.studentId)?.userId;
    pushNotificationOnce(studentUserId, `Technician Started Work (${complaint.ticketCode})`, `${staff.fullName} has begun resolving your complaint in Room ${complaint.roomNumber}.`, 'info', '/student/complaints');
    recordActivityLog(complaint.hostelId, complaint.hostelName, staff.fullName, 'staff', `Started work on ${complaint.ticketCode} (${complaint.roomNumber})`, 'complaint');
    return sanitizeTaskForStaff(complaint);
}
export function addStaffProgressNote(user, idOrCode, rawPayload) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    if (TERMINAL_COMPLAINT_STATUSES.includes(complaint.status)) {
        throw new ValidationError('Cannot add progress updates to a closed or resolved task');
    }
    const payload = ensurePlainObject(rawPayload);
    const note = requireNonEmptyString(payload.note, 'Progress note');
    if (note.length < 4 || note.length > 400) {
        throw new ValidationError('Progress note must be between 4 and 400 characters');
    }
    const nowIso = new Date().toISOString();
    complaint.internalNotes.push({
        id: `in-${crypto.randomUUID().slice(0, 8)}`,
        authorName: staff.fullName,
        authorRole: 'staff',
        note,
        createdAt: nowIso,
    });
    if (Boolean(payload.visibleToStudent)) {
        complaint.comments.push({
            id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
            authorName: staff.fullName,
            authorRole: 'staff',
            message: note,
            kind: 'official_update',
            createdAt: nowIso,
        });
        const studentUserId = store.students.find((s) => s.id === complaint.studentId)?.userId;
        pushNotificationOnce(studentUserId, `Technician Update on ${complaint.ticketCode}`, `${staff.fullName}: ${note}`, 'info', '/student/complaints');
    }
    complaint.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: complaint.status,
        label: 'Work Progress Updated',
        timestamp: nowIso,
        actor: staff.fullName,
        actorRole: 'staff',
        note,
    });
    complaint.updatedAt = nowIso;
    recordActivityLog(complaint.hostelId, complaint.hostelName, staff.fullName, 'staff', `Updated progress on ${complaint.ticketCode}: ${note.slice(0, 80)}`, 'complaint');
    return sanitizeTaskForStaff(complaint);
}
export function holdStaffTask(user, idOrCode, rawPayload) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    if (complaint.status !== 'in_progress' &&
        complaint.status !== 'acknowledged' &&
        complaint.status !== 'assigned') {
        throw new ValidationError(`Cannot place task on hold from status "${capitalizeStatus(complaint.status)}"`);
    }
    const payload = ensurePlainObject(rawPayload);
    const reason = requireNonEmptyString(payload.reason, 'Hold reason');
    if (reason.length < 4 || reason.length > 160) {
        throw new ValidationError('Hold reason is required (4–160 characters)');
    }
    const details = optionalTrimmedString(payload.details, 'Hold details');
    const expectedResumeDate = payload.expectedResumeDate !== undefined && payload.expectedResumeDate !== ''
        ? requireValidCalendarDate(payload.expectedResumeDate, 'Expected resume date')
        : undefined;
    const nowIso = new Date().toISOString();
    complaint.status = 'on_hold';
    complaint.holdReason = reason;
    complaint.holdDetails = details;
    complaint.holdExpectedResumeDate = expectedResumeDate;
    complaint.holdTimestamp = nowIso;
    complaint.updatedAt = nowIso;
    syncStaffAvailability(staff.id);
    const combinedNote = details ? `${reason} — ${details}` : reason;
    complaint.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: 'on_hold',
        label: 'Task Placed On Hold',
        timestamp: nowIso,
        actor: staff.fullName,
        actorRole: 'staff',
        note: combinedNote,
    });
    notifyHostelWardens(complaint.hostelId, `Task On Hold (${complaint.ticketCode})`, `${staff.fullName} placed ${complaint.ticketCode} on hold: ${reason}`, 'warning', '/warden/complaints');
    const studentUserId = store.students.find((s) => s.id === complaint.studentId)?.userId;
    pushNotificationOnce(studentUserId, `Complaint ${complaint.ticketCode} Placed On Hold`, `Reason: ${reason}`, 'warning', '/student/complaints');
    recordActivityLog(complaint.hostelId, complaint.hostelName, staff.fullName, 'staff', `Placed ${complaint.ticketCode} on hold (${reason})`, 'complaint');
    return sanitizeTaskForStaff(complaint);
}
export function resumeStaffTask(user, idOrCode, note) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    if (complaint.status !== 'on_hold') {
        throw new ValidationError(`Only tasks currently On Hold can be resumed (current status: ${capitalizeStatus(complaint.status)})`);
    }
    const nowIso = new Date().toISOString();
    complaint.status = 'in_progress';
    complaint.startedAt = complaint.startedAt ?? nowIso;
    complaint.holdReason = undefined;
    complaint.holdDetails = undefined;
    complaint.holdExpectedResumeDate = undefined;
    complaint.holdTimestamp = undefined;
    complaint.updatedAt = nowIso;
    staff.availability = 'busy';
    complaint.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: 'in_progress',
        label: 'Work Resumed from Hold',
        timestamp: nowIso,
        actor: staff.fullName,
        actorRole: 'staff',
        note: note?.trim() || 'Resumed maintenance work',
    });
    notifyHostelWardens(complaint.hostelId, `Work Resumed (${complaint.ticketCode})`, `${staff.fullName} resumed work on ${complaint.ticketCode}.`, 'info', '/warden/complaints');
    recordActivityLog(complaint.hostelId, complaint.hostelName, staff.fullName, 'staff', `Resumed work on ${complaint.ticketCode}`, 'complaint');
    return sanitizeTaskForStaff(complaint);
}
export function submitStaffResolution(user, idOrCode, rawPayload) {
    const { staff } = getAuthenticatedStaffContext(user);
    const complaint = getAssignedComplaintOrThrow(staff, idOrCode);
    if (complaint.status === 'resolution_submitted' ||
        complaint.status === 'resolved' ||
        complaint.status === 'closed') {
        throw new ConflictError(`Resolution has already been submitted for ${complaint.ticketCode}`);
    }
    if (complaint.status !== 'in_progress') {
        throw new ValidationError(`Start work on ${complaint.ticketCode} (In Progress) before submitting resolution`);
    }
    const payload = ensurePlainObject(rawPayload);
    const summary = requireNonEmptyString(payload.summary, 'Resolution summary');
    const workPerformed = requireNonEmptyString(payload.workPerformed, 'Work performed');
    if (summary.length < 5 || summary.length > 400) {
        throw new ValidationError('Resolution summary is required (5–400 characters)');
    }
    if (workPerformed.length < 5 || workPerformed.length > 500) {
        throw new ValidationError('Work performed details are required (5–500 characters)');
    }
    const materialsUsed = optionalTrimmedString(payload.materialsUsed, 'Materials used');
    const remarks = optionalTrimmedString(payload.remarks, 'Remarks');
    const nowIso = new Date().toISOString();
    complaint.status = 'resolution_submitted';
    complaint.resolutionSubmittedAt = nowIso;
    complaint.resolutionSubmittedBy = staff.fullName;
    complaint.resolutionNotes = summary;
    complaint.resolutionDetails = {
        summary,
        workPerformed,
        materialsUsed,
        resolvedBy: staff.fullName,
        resolvedAt: nowIso,
    };
    complaint.updatedAt = nowIso;
    // Free up technician availability if no other active in_progress tasks remain
    syncStaffAvailability(staff.id);
    complaint.statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        status: 'resolution_submitted',
        label: 'Resolution Submitted for Warden Review',
        timestamp: nowIso,
        actor: staff.fullName,
        actorRole: 'staff',
        note: remarks ? `${summary} (${remarks})` : summary,
    });
    complaint.comments.push({
        id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
        authorName: staff.fullName,
        authorRole: 'staff',
        message: `Work completed and submitted for warden verification: ${summary}`,
        kind: 'official_update',
        createdAt: nowIso,
    });
    notifyHostelWardens(complaint.hostelId, `Resolution Ready for Review: ${complaint.ticketCode}`, `${staff.fullName} submitted completion notes for ${complaint.title} (${complaint.roomNumber}).`, 'success', '/warden/complaints');
    notifyAdmins(`Staff Resolution Submitted (${complaint.ticketCode})`, `${staff.fullName} submitted resolution for ${complaint.ticketCode} (${complaint.hostelName}).`, 'info', '/admin/complaints');
    recordActivityLog(complaint.hostelId, complaint.hostelName, staff.fullName, 'staff', `Submitted resolution for ${complaint.ticketCode}`, 'complaint');
    return sanitizeTaskForStaff(complaint);
}
export function getStaffWorkload(user) {
    const { staff } = getAuthenticatedStaffContext(user);
    const all = store.complaints
        .filter((c) => c.assignedStaffId === staff.id)
        .map(sanitizeTaskForStaff);
    const active = all.filter((t) => ACTIVE_COMPLAINT_STATUSES.includes(t.status));
    const completed = all.filter((t) => t.status === 'resolved' || t.status === 'closed');
    const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const completedThisWeek = completed.filter((t) => new Date(t.completedAt ?? t.updatedAt).getTime() >= weekAgoMs).length;
    const durationsHours = completed
        .map((t) => {
        const start = new Date(t.startedAt ?? t.assignedAt ?? t.createdAt).getTime();
        const end = new Date(t.completedAt ?? t.resolutionDetails?.resolvedAt ?? t.updatedAt).getTime();
        return end > start ? (end - start) / 3_600_000 : null;
    })
        .filter((v) => v !== null);
    const averageCompletionHours = durationsHours.length > 0
        ? Number((durationsHours.reduce((sum, v) => sum + v, 0) / durationsHours.length).toFixed(1))
        : null;
    const statusBuckets = [
        'assigned',
        'acknowledged',
        'in_progress',
        'on_hold',
        'resolution_submitted',
        'resolved',
        'closed',
    ];
    const byStatus = statusBuckets.map((st) => ({
        status: capitalizeStatus(st),
        key: st,
        count: all.filter((t) => t.status === st).length,
    }));
    const byPriority = COMPLAINT_PRIORITIES.map((p) => ({
        priority: capitalizeStatus(p),
        key: p,
        count: active.filter((t) => t.priority === p).length,
    }));
    return {
        summary: {
            totalAssignments: all.length,
            activeAssignments: active.length,
            completedAssignments: completed.length,
            onHoldCount: all.filter((t) => t.status === 'on_hold').length,
            highPriorityCount: active.filter((t) => t.priority === 'high' || t.priority === 'urgent')
                .length,
            overdueCount: active.filter((t) => t.isOverdue).length,
            completedThisWeek,
            averageCompletionHours,
        },
        byStatus,
        byPriority,
    };
}
export function getStaffProfile(user) {
    const { staff, assignedHostels } = getAuthenticatedStaffContext(user);
    const workload = getStaffWorkload(user);
    return {
        user,
        staff,
        assignedHostels,
        workloadSummary: workload.summary,
    };
}
export function updateStaffProfile(user, rawPayload) {
    const { staff, assignedHostels } = getAuthenticatedStaffContext(user);
    if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
        throw new ValidationError('Invalid request body');
    }
    for (const field of PROTECTED_STAFF_PROFILE_FIELDS) {
        if (field in rawPayload) {
            throw new ForbiddenError(`Field "${field}" cannot be modified by staff`);
        }
    }
    const { phone, availability } = rawPayload;
    if (phone === undefined && availability === undefined) {
        throw new ValidationError('Provide phone or availability status to update');
    }
    if (phone !== undefined) {
        const cleanPhone = requireValidPhone(phone, 'Phone number');
        staff.phone = cleanPhone;
        const userRecord = store.users.find((u) => u.id === user.id);
        if (userRecord)
            userRecord.phone = cleanPhone;
    }
    if (availability !== undefined) {
        if (availability !== 'available' &&
            availability !== 'busy' &&
            availability !== 'off_duty') {
            throw new ValidationError('Availability must be available, busy, or off_duty');
        }
        staff.availability = availability;
    }
    const updatedUser = store.users.find((u) => u.id === user.id);
    return {
        user: updatedUser ? toPublicUser(updatedUser) : user,
        staff,
        assignedHostels,
    };
}
