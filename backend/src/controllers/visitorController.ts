import { NextFunction, Response } from 'express';
import {
  cancelVisitorRequestForStudent,
  checkInVisitor,
  checkOutVisitor,
  createVisitorRequestForStudent,
  getVisitorStatsForUser,
  listVisitorsDetailedForUser,
  reviewVisitorRequest,
} from '../services/visitorService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { ensurePlainObject, optionalTrimmedString } from '../utils/validation.js';

export function getVisitorsDetailed(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const visitors = listVisitorsDetailedForUser(req.user, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      hostelId: typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined,
      visitDate: typeof req.query.visitDate === 'string' ? req.query.visitDate : undefined,
      checkedInOnly: req.query.checkedInOnly === 'true',
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
    });
    sendSuccess(res, { visitors }, 'Visitor requests retrieved');
  } catch (err) {
    next(err);
  }
}

export function getVisitorStats(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostelId = typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined;
    const stats = getVisitorStatsForUser(req.user, hostelId);
    sendSuccess(res, { stats }, 'Visitor statistics retrieved');
  } catch (err) {
    next(err);
  }
}

export function postVisitorRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const visitor = createVisitorRequestForStudent(req.user, req.body);
    sendSuccess(res, { visitor }, 'Visitor pass request submitted', 201);
  } catch (err) {
    next(err);
  }
}

export function patchCancelVisitor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const visitor = cancelVisitorRequestForStudent(req.user, String(req.params.id));
    sendSuccess(res, { visitor }, 'Visitor request cancelled');
  } catch (err) {
    next(err);
  }
}

export function patchReviewVisitor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const visitor = reviewVisitorRequest(req.user, String(req.params.id), {
      decision: body.decision as 'under_review' | 'approve' | 'reject',
      remarks: optionalTrimmedString(body.remarks, 'Remarks'),
      rejectionReason: optionalTrimmedString(body.rejectionReason, 'Rejection reason'),
    });
    sendSuccess(res, { visitor }, 'Visitor request updated');
  } catch (err) {
    next(err);
  }
}

export function patchCheckInVisitor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const visitor = checkInVisitor(
      req.user,
      String(req.params.id),
      typeof req.body?.note === 'string' ? req.body.note : undefined
    );
    sendSuccess(res, { visitor }, 'Visitor checked in successfully');
  } catch (err) {
    next(err);
  }
}

export function patchCheckOutVisitor(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const visitor = checkOutVisitor(
      req.user,
      String(req.params.id),
      typeof req.body?.note === 'string' ? req.body.note : undefined
    );
    sendSuccess(res, { visitor }, 'Visitor checked out successfully');
  } catch (err) {
    next(err);
  }
}
