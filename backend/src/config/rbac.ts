import { Permission, PrimaryLoginRole, PublicUser, UserRole } from '../types/index.js';

export const PRIMARY_LOGIN_ROLES: readonly PrimaryLoginRole[] = ['student', 'warden', 'admin'];

export const ALL_ROLES: readonly UserRole[] = ['student', 'warden', 'admin', 'staff'];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  student: [
    'dashboard:student:read',
    'profile:self:read',
    'profile:self:update',
    'room:self:read',
    'complaint:self:read',
    'complaint:self:create',
    'leave:self:read',
    'leave:self:create',
    'visitor:self:read',
    'visitor:self:create',
    'mess:read',
    'announcement:read',
    'notification:self:read',
  ],
  warden: [
    'dashboard:warden:read',
    'profile:self:read',
    'hostel:scoped:read',
    'room:scoped:read',
    'student:scoped:read',
    'complaint:scoped:read',
    'complaint:scoped:manage',
    'leave:scoped:read',
    'leave:scoped:manage',
    'visitor:scoped:read',
    'visitor:scoped:manage',
    'mess:read',
    'mess:manage',
    'announcement:read',
    'announcement:scoped:create',
    'notification:self:read',
    'analytics:scoped:read',
  ],
  admin: [
    'dashboard:admin:read',
    'profile:self:read',
    'user:all:read',
    'user:all:manage',
    'hostel:all:read',
    'hostel:all:manage',
    'room:all:read',
    'room:all:manage',
    'student:all:read',
    'student:all:manage',
    'complaint:all:read',
    'complaint:all:manage',
    'leave:all:read',
    'leave:all:manage',
    'visitor:all:read',
    'visitor:all:manage',
    'mess:read',
    'mess:manage',
    'announcement:read',
    'announcement:all:create',
    'notification:self:read',
    'analytics:all:read',
    'settings:manage',
  ],
  // Staff / Operations Portal (Prompt 7)
  staff: [
    'dashboard:staff:read',
    'profile:self:read',
    'profile:self:update',
    'complaint:assigned:read',
    'complaint:assigned:update',
    'announcement:read',
    'notification:self:read',
  ],
};

export function isPrimaryLoginRole(role: string): role is PrimaryLoginRole {
  return (PRIMARY_LOGIN_ROLES as readonly string[]).includes(role);
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canAccessHostel(user: PublicUser, hostelId: string): boolean {
  if (user.role === 'admin') return true;
  if (user.role === 'warden' || user.role === 'staff') {
    return (user.assignedHostelIds ?? []).includes(hostelId);
  }
  if (user.role === 'student') {
    return user.hostelId === hostelId;
  }
  return false;
}
