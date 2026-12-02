import { NextFunction, Response } from 'express';
import { getStaffDemoAccountHints, loginStaffUser, logoutUser } from '../services/authService.js';
import {
  listNotificationsForUser,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/serviceDataService.js';
import {
  acknowledgeStaffTask,
  addStaffProgressNote,
  getStaffDashboard,
  getStaffProfile,
  getStaffTaskDetail,
  getStaffTaskHistory,
  getStaffWorkload,
  holdStaffTask,
  listStaffTasks,
  resumeStaffTask,
  startStaffTask,
  submitStaffResolution,
  updateStaffProfile,
} from '../services/staffPortalService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export function postStaffLogin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    const result = loginStaffUser(req.body?.identifier, req.body?.password);
    sendSuccess(res, result, 'Staff login successful');
  } catch (err) {
    next(err);
  }
}

export function postStaffLogout(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    logoutUser(req.authToken);
    sendSuccess(res, { loggedOut: true }, 'Staff logged out successfully');
  } catch (err) {
    next(err);
  }
}

export function getStaffMe(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const profile = getStaffProfile(req.user);
    sendSuccess(res, profile, 'Authenticated staff session retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStaffDemoAccounts(
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const accounts = getStaffDemoAccountHints();
    sendSuccess(res, { accounts }, 'Demo staff accounts retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStaffDashboardHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const dashboard = getStaffDashboard(req.user);
    sendSuccess(res, dashboard, 'Staff dashboard retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStaffTasksHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const tasks = listStaffTasks(req.user, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      priority: typeof req.query.priority === 'string' ? req.query.priority : undefined,
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      hostelId: typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined,
      overdueOnly: req.query.overdueOnly === 'true',
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
      sortBy:
        typeof req.query.sortBy === 'string'
          ? (req.query.sortBy as 'priority' | 'assignedAt' | 'dueAt' | 'status' | 'category')
          : undefined,
      sortOrder:
        req.query.sortOrder === 'asc' || req.query.sortOrder === 'desc'
          ? req.query.sortOrder
          : undefined,
    });
    sendSuccess(res, { tasks }, 'Assigned tasks retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStaffTaskDetailHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = getStaffTaskDetail(req.user, String(req.params.id));
    sendSuccess(res, { task }, 'Task work order retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStaffTaskHistoryHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const history = getStaffTaskHistory(req.user, String(req.params.id));
    sendSuccess(res, history, 'Task history retrieved');
  } catch (err) {
    next(err);
  }
}

export function postAcknowledgeTaskHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = acknowledgeStaffTask(
      req.user,
      String(req.params.id),
      typeof req.body?.note === 'string' ? req.body.note : undefined
    );
    sendSuccess(res, { task }, 'Task assignment acknowledged');
  } catch (err) {
    next(err);
  }
}

export function postStartTaskHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = startStaffTask(
      req.user,
      String(req.params.id),
      typeof req.body?.note === 'string' ? req.body.note : undefined
    );
    sendSuccess(res, { task }, 'Work started on task');
  } catch (err) {
    next(err);
  }
}

export function postProgressTaskHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = addStaffProgressNote(req.user, String(req.params.id), {
      note: req.body?.note,
      visibleToStudent: Boolean(req.body?.visibleToStudent),
    });
    sendSuccess(res, { task }, 'Work progress updated');
  } catch (err) {
    next(err);
  }
}

export function postHoldTaskHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = holdStaffTask(req.user, String(req.params.id), {
      reason: req.body?.reason,
      details: req.body?.details,
      expectedResumeDate: req.body?.expectedResumeDate,
    });
    sendSuccess(res, { task }, 'Task placed on hold');
  } catch (err) {
    next(err);
  }
}

export function postResumeTaskHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = resumeStaffTask(
      req.user,
      String(req.params.id),
      typeof req.body?.note === 'string' ? req.body.note : undefined
    );
    sendSuccess(res, { task }, 'Task work resumed');
  } catch (err) {
    next(err);
  }
}

export function postResolutionTaskHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const task = submitStaffResolution(req.user, String(req.params.id), {
      summary: req.body?.summary,
      workPerformed: req.body?.workPerformed,
      materialsUsed: req.body?.materialsUsed,
      remarks: req.body?.remarks,
    });
    sendSuccess(res, { task }, 'Resolution submitted for warden review');
  } catch (err) {
    next(err);
  }
}

export function getStaffWorkloadHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const workload = getStaffWorkload(req.user);
    sendSuccess(res, workload, 'Staff workload summary retrieved');
  } catch (err) {
    next(err);
  }
}

export function getStaffNotificationsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const notifications = listNotificationsForUser(req.user);
    sendSuccess(res, { notifications }, 'Staff notifications retrieved');
  } catch (err) {
    next(err);
  }
}

export function patchStaffNotificationReadHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const notification = markNotificationAsRead(req.user, String(req.params.id));
    sendSuccess(res, { notification }, 'Notification marked as read');
  } catch (err) {
    next(err);
  }
}

export function postStaffNotificationsReadAllHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const notifications = markAllNotificationsAsRead(req.user);
    sendSuccess(res, { notifications }, 'All staff notifications marked as read');
  } catch (err) {
    next(err);
  }
}

export function getStaffProfileHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const profile = getStaffProfile(req.user);
    sendSuccess(res, profile, 'Staff profile retrieved');
  } catch (err) {
    next(err);
  }
}

export function patchStaffProfileHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const profile = updateStaffProfile(req.user, req.body);
    sendSuccess(res, profile, 'Staff profile updated');
  } catch (err) {
    next(err);
  }
}
