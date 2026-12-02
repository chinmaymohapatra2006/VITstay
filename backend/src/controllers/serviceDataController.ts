import { NextFunction, Response } from 'express';
import {
  cancelLeaveRequest,
  createAnnouncementForUser,
  createLeaveRequest,
  deleteAnnouncement,
  reviewLeaveRequest,
  togglePinAnnouncement,
} from '../services/leaveAnnouncementService.js';
import {
  getComplaintByIdForUser,
  getMessOverview,
  listAnnouncementsForUser,
  listComplaintsForUser,
  listLeaveRequestsForUser,
  listNotificationsForUser,
  listVisitorsForUser,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/serviceDataService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

export function getComplaints(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaints = listComplaintsForUser(req.user);
    sendSuccess(res, { complaints }, 'Maintenance complaints retrieved');
  } catch (err) {
    next(err);
  }
}

export function getComplaintById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = getComplaintByIdForUser(req.user, String(req.params.id));
    sendSuccess(res, { complaint }, 'Complaint details retrieved');
  } catch (err) {
    next(err);
  }
}

export function getLeaveRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const leaveRequests = listLeaveRequestsForUser(req.user);
    sendSuccess(res, { leaveRequests }, 'Leave and outpass requests retrieved');
  } catch (err) {
    next(err);
  }
}

export function getVisitors(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const visitors = listVisitorsForUser(req.user);
    sendSuccess(res, { visitors }, 'Visitor requests retrieved');
  } catch (err) {
    next(err);
  }
}

export function getMessMenu(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const mess = getMessOverview(req.user);
    sendSuccess(res, mess, 'Mess menu retrieved');
  } catch (err) {
    next(err);
  }
}

export function getAnnouncements(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const announcements = listAnnouncementsForUser(req.user, { category, priority, q });
    sendSuccess(res, { announcements }, 'Announcements retrieved');
  } catch (err) {
    next(err);
  }
}

export function getNotifications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const notifications = listNotificationsForUser(req.user);
    sendSuccess(res, { notifications }, 'Notifications retrieved');
  } catch (err) {
    next(err);
  }
}

export function readNotification(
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

export function readAllNotifications(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const notifications = markAllNotificationsAsRead(req.user);
    sendSuccess(res, { notifications }, 'All notifications marked as read');
  } catch (err) {
    next(err);
  }
}

export function postLeaveRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const leaveRequest = createLeaveRequest(req.user, req.body);
    sendSuccess(res, { leaveRequest }, 'Leave/outpass request submitted', 201);
  } catch (err) {
    next(err);
  }
}

export function patchCancelLeaveRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const leaveRequest = cancelLeaveRequest(req.user, String(req.params.id));
    sendSuccess(res, { leaveRequest }, 'Leave/outpass request cancelled');
  } catch (err) {
    next(err);
  }
}

export function patchReviewLeaveRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const leaveRequest = reviewLeaveRequest(req.user, String(req.params.id), {
      decision: req.body?.decision,
      remarks: req.body?.remarks,
    });
    sendSuccess(res, { leaveRequest }, 'Leave/outpass request updated');
  } catch (err) {
    next(err);
  }
}

export function postAnnouncement(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const announcement = createAnnouncementForUser(req.user, req.body);
    sendSuccess(res, { announcement }, 'Announcement published', 201);
  } catch (err) {
    next(err);
  }
}

export function patchTogglePinAnnouncement(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const announcement = togglePinAnnouncement(req.user, String(req.params.id));
    sendSuccess(res, { announcement }, 'Announcement pin status updated');
  } catch (err) {
    next(err);
  }
}

export function deleteAnnouncementHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const result = deleteAnnouncement(req.user, String(req.params.id));
    sendSuccess(res, result, 'Announcement deleted');
  } catch (err) {
    next(err);
  }
}
