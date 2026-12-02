import { NextFunction, Response } from 'express';
import {
  getStudentProfile,
  getStudentRequests,
  getStudentRoom,
  updateStudentProfile,
} from '../services/studentService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export function getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const profile = getStudentProfile(req.user);
    sendSuccess(res, profile, 'Student profile retrieved');
  } catch (err) {
    next(err);
  }
}

export function patchProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const updated = updateStudentProfile(req.user, req.body ?? {});
    sendSuccess(res, updated, 'Profile updated successfully');
  } catch (err) {
    next(err);
  }
}

export function getRoom(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const roomData = getStudentRoom(req.user);
    sendSuccess(res, roomData, 'Student room details retrieved');
  } catch (err) {
    next(err);
  }
}

export function getRequests(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;
    const requests = getStudentRequests(req.user, { status, type });
    sendSuccess(res, { requests }, 'Student requests retrieved');
  } catch (err) {
    next(err);
  }
}
