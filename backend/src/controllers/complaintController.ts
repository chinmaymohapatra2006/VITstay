import { NextFunction, Request, Response } from 'express';
import {
  ComplaintQueryFilters,
  addInternalNote,
  addStudentComment,
  addStudentVisibleUpdate,
  assignStaffToComplaint,
  cancelComplaintByStudent,
  createComplaint,
  escalateComplaint,
  getAdminComplaintAnalytics,
  getAdminComplaintStats,
  getAdminComplaints,
  getAssignmentHistory,
  getAvailableStaffForComplaint,
  getComplaintDetail,
  getComplaintsMetadata,
  getStudentComplaintStats,
  getStudentComplaints,
  getWardenComplaintStats,
  getWardenComplaints,
  rejectComplaint,
  reopenComplaintByStudent,
  resolveComplaint,
  unassignStaffFromComplaint,
  updateComplaintPriority,
  updateComplaintStatus,
} from '../services/complaintService.js';
import { listComplaintsForUser } from '../services/serviceDataService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';

function parseFilters(req: Request): ComplaintQueryFilters {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const priority = typeof req.query.priority === 'string' ? req.query.priority : undefined;
  const hostelId = typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined;
  const roomNumber = typeof req.query.roomNumber === 'string' ? req.query.roomNumber : undefined;
  const overdueOnly = req.query.overdueOnly === 'true';
  const sortByRaw = typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined;
  const sortOrderRaw = typeof req.query.sortOrder === 'string' ? req.query.sortOrder : undefined;

  const allowedSorts = ['createdAt', 'priority', 'updatedAt', 'dueAt'] as const;
  const sortBy = allowedSorts.includes(sortByRaw as typeof allowedSorts[number])
    ? (sortByRaw as typeof allowedSorts[number])
    : 'createdAt';
  const sortOrder = sortOrderRaw === 'asc' ? 'asc' : 'desc';

  return {
    q,
    status,
    category,
    priority,
    hostelId,
    roomNumber,
    overdueOnly,
    sortBy,
    sortOrder,
  };
}

export function getMeta(_req: Request, res: Response): void {
  sendSuccess(res, getComplaintsMetadata(), 'Complaint metadata retrieved');
}

export function getRoleScopedComplaints(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaints = listComplaintsForUser(req.user);
    sendSuccess(res, { complaints }, 'Maintenance complaints retrieved');
  } catch (err) {
    next(err);
  }
}

export function getMyComplaintsList(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaints = getStudentComplaints(req.user, parseFilters(req));
    sendSuccess(res, { complaints }, 'Student complaints retrieved');
  } catch (err) {
    next(err);
  }
}

export function getMyComplaintsSummaryStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const stats = getStudentComplaintStats(req.user);
    sendSuccess(res, { stats }, 'Student complaint statistics retrieved');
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
    const complaint = getComplaintDetail(req.user, String(req.params.id));
    sendSuccess(res, { complaint }, 'Complaint details retrieved');
  } catch (err) {
    next(err);
  }
}

export function submitComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = createComplaint(req.user, req.body ?? {});
    sendSuccess(res, { complaint }, 'Complaint submitted successfully', 201);
  } catch (err) {
    next(err);
  }
}

export function postStudentComment(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = addStudentComment(req.user, String(req.params.id), req.body?.message);
    sendSuccess(res, { complaint }, 'Comment added');
  } catch (err) {
    next(err);
  }
}

export function reopenComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = reopenComplaintByStudent(
      req.user,
      String(req.params.id),
      req.body?.reason
    );
    sendSuccess(res, { complaint }, 'Complaint reopened');
  } catch (err) {
    next(err);
  }
}

export function cancelComplaint(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = cancelComplaintByStudent(
      req.user,
      String(req.params.id),
      req.body?.reason
    );
    sendSuccess(res, { complaint }, 'Complaint cancelled');
  } catch (err) {
    next(err);
  }
}

export function listWardenComplaints(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaints = getWardenComplaints(req.user, parseFilters(req));
    sendSuccess(res, { complaints }, 'Warden complaints retrieved');
  } catch (err) {
    next(err);
  }
}

export function wardenComplaintStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const stats = getWardenComplaintStats(req.user);
    sendSuccess(res, { stats }, 'Warden complaint statistics retrieved');
  } catch (err) {
    next(err);
  }
}

export function listAdminComplaints(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaints = getAdminComplaints(req.user, parseFilters(req));
    sendSuccess(res, { complaints }, 'Admin complaints retrieved');
  } catch (err) {
    next(err);
  }
}

export function adminComplaintStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const stats = getAdminComplaintStats(req.user);
    sendSuccess(res, { stats }, 'Admin complaint statistics retrieved');
  } catch (err) {
    next(err);
  }
}

export function adminComplaintAnalytics(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const analytics = getAdminComplaintAnalytics(req.user);
    sendSuccess(res, analytics, 'Admin complaint analytics retrieved');
  } catch (err) {
    next(err);
  }
}

export function assignStaff(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = assignStaffToComplaint(
      req.user,
      String(req.params.id),
      req.body?.staffId,
      req.body?.remarks
    );
    sendSuccess(res, { complaint }, 'Personnel assigned successfully');
  } catch (err) {
    next(err);
  }
}

export function unassignStaff(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = unassignStaffFromComplaint(
      req.user,
      String(req.params.id),
      req.body?.remarks
    );
    sendSuccess(res, { complaint }, 'Personnel unassigned');
  } catch (err) {
    next(err);
  }
}

export function patchStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = updateComplaintStatus(
      req.user,
      String(req.params.id),
      req.body?.status,
      req.body?.reason
    );
    sendSuccess(res, { complaint }, 'Complaint status updated');
  } catch (err) {
    next(err);
  }
}

export function patchPriority(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = updateComplaintPriority(
      req.user,
      String(req.params.id),
      req.body?.priority
    );
    sendSuccess(res, { complaint }, 'Complaint priority updated');
  } catch (err) {
    next(err);
  }
}

export function postInternalNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = addInternalNote(req.user, String(req.params.id), req.body?.note);
    sendSuccess(res, { complaint }, 'Internal note added');
  } catch (err) {
    next(err);
  }
}

export function postStudentUpdate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = addStudentVisibleUpdate(
      req.user,
      String(req.params.id),
      req.body?.message
    );
    sendSuccess(res, { complaint }, 'Student-visible update posted');
  } catch (err) {
    next(err);
  }
}

export function postResolve(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = resolveComplaint(req.user, String(req.params.id), req.body ?? {});
    sendSuccess(res, { complaint }, 'Complaint marked as resolved');
  } catch (err) {
    next(err);
  }
}

export function postReject(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = rejectComplaint(req.user, String(req.params.id), req.body?.reason);
    sendSuccess(res, { complaint }, 'Complaint rejected');
  } catch (err) {
    next(err);
  }
}

export function postEscalate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const complaint = escalateComplaint(req.user, String(req.params.id), req.body?.reason);
    sendSuccess(res, { complaint }, 'Complaint escalated');
  } catch (err) {
    next(err);
  }
}

export function listAssignableStaff(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostelId = typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const staff = getAvailableStaffForComplaint(req.user, hostelId, category);
    sendSuccess(res, { staff }, 'Assignable personnel retrieved');
  } catch (err) {
    next(err);
  }
}

export function listComplaintAssignmentHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const history = getAssignmentHistory(req.user, String(req.params.id));
    sendSuccess(res, { history }, 'Assignment history retrieved');
  } catch (err) {
    next(err);
  }
}
