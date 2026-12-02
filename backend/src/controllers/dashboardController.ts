import { NextFunction, Response } from 'express';
import {
  getAdminDashboard,
  getStudentDashboard,
  getWardenDashboard,
} from '../services/dashboardService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export function studentDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = getStudentDashboard(req.user);
    sendSuccess(res, data, 'Student dashboard summary retrieved');
  } catch (err) {
    next(err);
  }
}

export function wardenDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = getWardenDashboard(req.user);
    sendSuccess(res, data, 'Warden dashboard summary retrieved');
  } catch (err) {
    next(err);
  }
}

export function adminDashboard(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = getAdminDashboard(req.user);
    sendSuccess(res, data, 'Admin dashboard summary retrieved');
  } catch (err) {
    next(err);
  }
}
