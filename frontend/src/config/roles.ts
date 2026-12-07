import { PrimaryLoginRole, UserRole } from '../types/auth';

export interface RoleMeta {
  role: PrimaryLoginRole;
  label: string;
  shortTitle: string;
  description: string;
  dashboardPath: string;
  portalName: string;
  accentClasses: string;
}

export const PRIMARY_LOGIN_ROLES: readonly RoleMeta[] = [
  {
    role: 'student',
    label: 'Student',
    shortTitle: 'Resident Portal',
    description: 'Room info, mess menu, outpass & maintenance requests',
    dashboardPath: '/student/dashboard',
    portalName: 'Student Portal',
    accentClasses: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    role: 'warden',
    label: 'Warden',
    shortTitle: 'Hostel Operations',
    description: 'Assigned block residents, approvals & block operations',
    dashboardPath: '/warden/dashboard',
    portalName: 'Warden Portal',
    accentClasses: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    role: 'admin',
    label: 'Admin',
    shortTitle: 'System Governance',
    description: 'Campus-wide hostels, allocations, accounts & analytics',
    dashboardPath: '/admin/dashboard',
    portalName: 'Admin Portal',
    accentClasses: 'bg-slate-900 text-white border-slate-900',
  },
];

export function getDashboardPathByRole(role: UserRole): string {
  switch (role) {
    case 'student':
      return '/student/dashboard';
    case 'warden':
      return '/warden/dashboard';
    case 'admin':
      return '/admin/dashboard';
    case 'staff':
      return '/staff/dashboard';
    default:
      return '/unauthorized';
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'student':
      return 'Student';
    case 'warden':
      return 'Warden';
    case 'admin':
      return 'Admin';
    case 'staff':
      return 'Operations Staff';
    default:
      return 'User';
  }
}

interface RedirectLocationLike {
  pathname?: string;
  search?: string;
  hash?: string;
}

export function resolvePostLoginPath(role: UserRole, locationState: unknown): string {
  const fallback = getDashboardPathByRole(role);
  if (!locationState || typeof locationState !== 'object') return fallback;
  const from = (locationState as { from?: RedirectLocationLike }).from;
  if (!from || typeof from.pathname !== 'string') return fallback;
  const prefix = `/${role}`;
  if (from.pathname === prefix || from.pathname.startsWith(`${prefix}/`)) {
    return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`;
  }
  return fallback;
}
