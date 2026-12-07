import { env } from '../config/env.js';
import { isPrimaryLoginRole } from '../config/rbac.js';
import { store } from '../data/store.js';
import { toPublicUser } from '../middleware/authMiddleware.js';
import { PrimaryLoginRole, PublicUser } from '../types/index.js';
import { ForbiddenError, UnauthorizedError, ValidationError } from '../utils/errors.js';
import { generateSessionToken } from '../utils/token.js';
import { requireNonEmptyString } from '../utils/validation.js';

export interface LoginResult {
  token: string;
  expiresAt: string;
  user: PublicUser;
}

export interface DemoAccountHint {
  role: PrimaryLoginRole;
  label: string;
  fullName: string;
  email: string;
  username: string;
  password: string;
  scopeSummary: string;
}

export function loginUser(identifierRaw: unknown, passwordRaw: unknown, roleRaw: unknown): LoginResult {
  const identifier = requireNonEmptyString(identifierRaw, 'Email or username').toLowerCase();
  const password = requireNonEmptyString(passwordRaw, 'Password');
  const selectedRoleStr = requireNonEmptyString(roleRaw, 'Role').toLowerCase();

  if (!isPrimaryLoginRole(selectedRoleStr)) {
    throw new ValidationError('Invalid login role. Please select Student, Warden, or Admin.');
  }

  const user = store.users.find(
    (u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier
  );

  if (!user || user.password !== password) {
    throw new UnauthorizedError('Invalid email/username or password.');
  }

  if (user.status !== 'active') {
    throw new ForbiddenError('This account has been deactivated. Contact the hostel administrator.');
  }

  if (user.role !== selectedRoleStr) {
    throw new ForbiddenError(
      `Role mismatch: this account is registered as "${user.role}", not "${selectedRoleStr}". Please choose the matching role tab.`
    );
  }

  const token = generateSessionToken();
  const now = Date.now();
  const expiresAtMs = now + env.sessionTtlHours * 60 * 60 * 1000;

  store.sessions.set(token, {
    token,
    userId: user.id,
    role: user.role,
    createdAt: now,
    expiresAt: expiresAtMs,
  });

  return {
    token,
    expiresAt: new Date(expiresAtMs).toISOString(),
    user: toPublicUser(user),
  };
}

export function logoutUser(token: string | undefined): void {
  if (token) {
    store.sessions.delete(token);
  }
}

export interface StaffDemoAccountHint {
  staffCode: string;
  fullName: string;
  email: string;
  username: string;
  password: string;
  specialty: string;
  roleTitle: string;
  scopeSummary: string;
}

export function loginStaffUser(identifierRaw: unknown, passwordRaw: unknown): LoginResult {
  const identifier = requireNonEmptyString(identifierRaw, 'Email or staff ID').toLowerCase();
  const password = requireNonEmptyString(passwordRaw, 'Password');

  const user = store.users.find(
    (u) =>
      u.role === 'staff' &&
      (u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier)
  );

  if (!user || user.password !== password) {
    throw new UnauthorizedError('Invalid staff credentials. Please check your email/staff ID and password.');
  }

  const staffMember = store.staff.find((s) => s.id === user.staffId);
  if (user.status !== 'active' || (staffMember && !staffMember.active)) {
    throw new ForbiddenError('This staff account is inactive or suspended. Contact hostel administration.');
  }

  const token = generateSessionToken();
  const now = Date.now();
  const expiresAtMs = now + env.sessionTtlHours * 60 * 60 * 1000;

  store.sessions.set(token, {
    token,
    userId: user.id,
    role: 'staff',
    createdAt: now,
    expiresAt: expiresAtMs,
  });

  return {
    token,
    expiresAt: new Date(expiresAtMs).toISOString(),
    user: toPublicUser(user),
  };
}

export function getStaffDemoAccountHints(): StaffDemoAccountHint[] {
  const staffUserIds = ['user-staff-1', 'user-staff-2', 'user-staff-3'];
  return staffUserIds
    .map((id) => store.users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u && u.status === 'active'))
    .map((u) => {
      const staffMember = store.staff.find((s) => s.id === u.staffId);
      const hostelCodes = (u.assignedHostelIds ?? [])
        .map((hId) => store.hostels.find((h) => h.id === hId)?.code)
        .filter(Boolean)
        .join(', ');
      return {
        staffCode: u.staffCode ?? staffMember?.staffCode ?? u.username,
        fullName: u.fullName,
        email: u.email,
        username: u.username,
        password: u.password,
        specialty: u.specialty ?? staffMember?.specialty ?? 'General Maintenance',
        roleTitle: u.designation ?? staffMember?.roleTitle ?? 'Maintenance Staff',
        scopeSummary: hostelCodes ? `Hostels: ${hostelCodes}` : 'Assigned Campus Ops',
      };
    });
}

export function getDemoAccountHints(): DemoAccountHint[] {
  const primaryIds = ['user-student-1', 'user-warden-1', 'user-admin-1'];
  return primaryIds
    .map((id) => store.users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u && u.status === 'active'))
    .map((u) => ({
      role: u.role as PrimaryLoginRole,
      label: u.role === 'student' ? 'Student Demo' : u.role === 'warden' ? 'Warden Demo' : 'Admin Demo',
      fullName: u.fullName,
      email: u.email,
      username: u.username,
      password: u.password,
      scopeSummary:
        u.role === 'student'
          ? 'Sapphire Block (MH-A) • Room A-101'
          : u.role === 'warden'
          ? 'Assigned: Sapphire Block (MH-A) only'
          : 'System-wide access (All 3 Hostels)',
    }));
}
