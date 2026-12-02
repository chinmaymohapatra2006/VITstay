import { NextFunction, Response } from 'express';
import { canAccessHostel, hasPermission } from '../config/rbac.js';
import { AuthenticatedRequest, Permission, UserRole } from '../types/index.js';
import { ForbiddenError, UnauthorizedError } from '../utils/errors.js';

export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          `Access denied. Required role: ${allowedRoles.join(' or ')}. Current role: ${req.user.role}.`
        )
      );
    }
    next();
  };
}

export function requirePermission(permission: Permission) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    if (!hasPermission(req.user.role, permission)) {
      return next(new ForbiddenError(`Missing required permission: ${permission}`));
    }
    next();
  };
}

export function requireHostelScope(paramName = 'hostelId') {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }
    const rawParam = req.params[paramName] ?? req.query[paramName];
    const firstVal = Array.isArray(rawParam) ? rawParam[0] : rawParam;
    const targetHostelId = typeof firstVal === 'string' ? firstVal : undefined;
    if (targetHostelId && !canAccessHostel(req.user, targetHostelId)) {
      return next(new ForbiddenError('Access denied: hostel is outside your assigned scope'));
    }
    next();
  };
}
