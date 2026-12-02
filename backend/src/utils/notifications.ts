import crypto from 'node:crypto';
import { store } from '../data/store.js';
import { ActivityLog, PublicUser } from '../types/index.js';

export function pushNotificationOnce(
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

export function notifyHostelWardens(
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

export function notifyAdmins(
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

export function getStudentUserId(studentId: string): string | undefined {
  return store.students.find((s) => s.id === studentId)?.userId;
}

export function recordActivityLog(
  hostelId: string,
  hostelName: string,
  actorName: string,
  actorRole: PublicUser['role'],
  action: string,
  category: ActivityLog['category']
): void {
  store.activityLogs.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    hostelId,
    hostelName,
    actorName,
    actorRole,
    action,
    category,
    timestamp: new Date().toISOString(),
  });
}
