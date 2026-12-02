import { store } from '../data/store.js';
import {
  Announcement,
  LeaveRequest,
  MaintenanceComplaint,
  MessOverview,
  NotificationItem,
  PublicStudentComplaint,
  PublicUser,
  VisitorRequest,
} from '../types/index.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { getComplaintDetail, sanitizeComplaintForUser } from './complaintService.js';
import { getMessMenuOverview } from './messService.js';
import { listVisitorsDetailedForUser } from './visitorService.js';

export function listComplaintsForUser(
  user: PublicUser
): (MaintenanceComplaint | PublicStudentComplaint)[] {
  if (user.role === 'admin') {
    return store.complaints.map((c) => sanitizeComplaintForUser(c, user));
  }
  if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    return store.complaints
      .filter((c) => scope.includes(c.hostelId))
      .map((c) => sanitizeComplaintForUser(c, user));
  }
  if (user.role === 'student') {
    return store.complaints
      .filter((c) => c.studentId === user.studentId)
      .map((c) => sanitizeComplaintForUser(c, user));
  }
  return [];
}

export function getComplaintByIdForUser(
  user: PublicUser,
  complaintId: string
): MaintenanceComplaint | PublicStudentComplaint {
  return getComplaintDetail(user, complaintId);
}

export function listLeaveRequestsForUser(user: PublicUser): LeaveRequest[] {
  if (user.role === 'admin') return store.leaveRequests;
  if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    return store.leaveRequests.filter((l) => scope.includes(l.hostelId));
  }
  if (user.role === 'student') {
    return store.leaveRequests.filter((l) => l.studentId === user.studentId);
  }
  return [];
}

export function listVisitorsForUser(user: PublicUser): VisitorRequest[] {
  return listVisitorsDetailedForUser(user);
}

export function getMessOverview(user: PublicUser): MessOverview {
  return getMessMenuOverview(user);
}

export function listAnnouncementsForUser(
  user: PublicUser,
  filters?: { category?: string; priority?: string; q?: string }
): Announcement[] {
  let scoped: Announcement[];
  if (user.role === 'admin') {
    scoped = store.announcements;
  } else if (user.role === 'warden') {
    const scope = user.assignedHostelIds ?? [];
    scoped = store.announcements.filter(
      (a) => a.targetHostelId === 'all' || scope.includes(a.targetHostelId)
    );
  } else if (user.role === 'student') {
    scoped = store.announcements.filter(
      (a) => a.targetHostelId === 'all' || a.targetHostelId === user.hostelId
    );
  } else {
    scoped = store.announcements.filter((a) => a.targetHostelId === 'all');
  }

  if (filters?.category && filters.category !== 'all') {
    scoped = scoped.filter(
      (a) => a.category.toLowerCase() === filters.category?.toLowerCase()
    );
  }

  if (filters?.priority && filters.priority !== 'all') {
    if (filters.priority === 'urgent_important') {
      scoped = scoped.filter((a) => a.priority === 'urgent' || a.priority === 'important');
    } else {
      scoped = scoped.filter(
        (a) => a.priority.toLowerCase() === filters.priority?.toLowerCase()
      );
    }
  }

  if (filters?.q && filters.q.trim().length > 0) {
    const term = filters.q.trim().toLowerCase();
    scoped = scoped.filter(
      (a) =>
        a.title.toLowerCase().includes(term) ||
        a.content.toLowerCase().includes(term) ||
        a.authorName.toLowerCase().includes(term)
    );
  }

  return scoped;
}

export function listNotificationsForUser(user: PublicUser): NotificationItem[] {
  return store.notifications.filter((n) => n.userId === user.id);
}

export function markNotificationAsRead(user: PublicUser, notificationId: string): NotificationItem {
  const notif = store.notifications.find((n) => n.id === notificationId);
  if (!notif) {
    throw new NotFoundError('Notification not found');
  }
  if (notif.userId !== user.id) {
    throw new ForbiddenError('Cannot modify another user’s notification');
  }
  notif.read = true;
  return notif;
}

export function markAllNotificationsAsRead(user: PublicUser): NotificationItem[] {
  const userNotifs = store.notifications.filter((n) => n.userId === user.id);
  for (const notif of userNotifs) {
    notif.read = true;
  }
  return userNotifs;
}
