import { NextFunction, Response } from 'express';
import {
  getHostelByIdForUser,
  getOccupancySummaryForUser,
  getStudentByIdForUser,
  listAllUsersForAdmin,
  listHostelsForUser,
  listRoomsForUser,
  listStudentsForUser,
} from '../services/hostelService.js';
import { toggleUserStatusForAdmin } from '../services/leaveAnnouncementService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { ensurePlainObject, requireEnumValue } from '../utils/validation.js';

export function getHostels(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostels = listHostelsForUser(req.user);
    sendSuccess(res, { hostels }, 'Hostels retrieved');
  } catch (err) {
    next(err);
  }
}

export function getHostelById(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostel = getHostelByIdForUser(req.user, String(req.params.id));
    sendSuccess(res, { hostel }, 'Hostel details retrieved');
  } catch (err) {
    next(err);
  }
}

export function getRooms(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostelId = typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined;
    const rooms = listRoomsForUser(req.user, hostelId);
    sendSuccess(res, { rooms }, 'Rooms retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStudents(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostelId = typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined;
    const students = listStudentsForUser(req.user, hostelId);
    sendSuccess(res, { students }, 'Students retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStudentById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const student = getStudentByIdForUser(req.user, String(req.params.id));
    sendSuccess(res, { student }, 'Student record retrieved');
  } catch (err) {
    next(err);
  }
}

export function getOccupancySummary(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const occupancy = getOccupancySummaryForUser(req.user);
    sendSuccess(res, { occupancy }, 'Occupancy summary retrieved');
  } catch (err) {
    next(err);
  }
}

export function getUsers(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const users = listAllUsersForAdmin();
    sendSuccess(res, { users }, 'System users retrieved');
  } catch (err) {
    next(err);
  }
}

export function patchUserStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const status = requireEnumValue(body.status, ['active', 'inactive'] as const, 'Status');
    const user = toggleUserStatusForAdmin(req.user, String(req.params.id), status);
    sendSuccess(res, { user }, `User account status updated to ${status}`);
  } catch (err) {
    next(err);
  }
}
