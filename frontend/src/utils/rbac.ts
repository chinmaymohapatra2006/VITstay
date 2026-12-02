import { PublicUser, UserRole } from '../types/auth';

export function hasPermission(user: PublicUser | null, permission: string): boolean {
  if (!user) return false;
  return user.permissions.includes(permission);
}

export function hasAnyRole(user: PublicUser | null, allowedRoles: readonly UserRole[]): boolean {
  if (!user) return false;
  return allowedRoles.includes(user.role);
}
