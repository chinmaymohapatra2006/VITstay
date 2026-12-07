import { NextFunction, Response } from 'express';
import {
  copyMessDayMenu,
  getMessMenuOverview,
  listMessFeedbackForUser,
  publishMessAnnouncement,
  setMessDayPublicationStatus,
  submitMessFeedback,
  updateMessMeal,
  updateMessTimings,
} from '../services/messService.js';
import { AuthenticatedRequest, MessMeal } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { ensurePlainObject, requireEnumValue, requireNonEmptyString } from '../utils/validation.js';

export function getMessMenuDetailed(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const overview = getMessMenuOverview(req.user, {
      day: typeof req.query.day === 'string' ? req.query.day : undefined,
      dietaryTag: typeof req.query.dietaryTag === 'string' ? req.query.dietaryTag : undefined,
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
    });
    sendSuccess(res, overview, 'Mess menu retrieved');
  } catch (err) {
    next(err);
  }
}

export function getMessFeedback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const data = listMessFeedbackForUser(req.user, {
      hostelId: typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined,
      mealType: typeof req.query.mealType === 'string' ? req.query.mealType : undefined,
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
    });
    sendSuccess(res, data, 'Mess feedback retrieved');
  } catch (err) {
    next(err);
  }
}

export function postMessFeedback(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const feedback = submitMessFeedback(req.user, req.body);
    sendSuccess(res, { feedback }, 'Dining feedback submitted', 201);
  } catch (err) {
    next(err);
  }
}

export function patchMessMeal(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const dayEntry = updateMessMeal(
      req.user,
      String(req.params.day),
      String(req.params.mealType) as MessMeal['mealType'],
      req.body
    );
    sendSuccess(res, { dayMenu: dayEntry }, 'Mess meal updated');
  } catch (err) {
    next(err);
  }
}

export function postCopyMessMenu(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const dayEntry = copyMessDayMenu(
      req.user,
      requireNonEmptyString(body.sourceDay, 'Source day'),
      requireNonEmptyString(body.targetDay, 'Target day')
    );
    sendSuccess(res, { dayMenu: dayEntry }, 'Mess menu copied');
  } catch (err) {
    next(err);
  }
}

export function patchMessDayPublication(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const status = requireEnumValue(
      body.publicationStatus,
      ['published', 'draft'] as const,
      'Publication status'
    );
    const dayEntry = setMessDayPublicationStatus(req.user, String(req.params.day), status);
    sendSuccess(res, { dayMenu: dayEntry }, `Menu status set to ${status}`);
  } catch (err) {
    next(err);
  }
}

export function patchMessTimings(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const timings = updateMessTimings(req.user, req.body?.timings);
    sendSuccess(res, { timings }, 'Mess meal timings updated');
  } catch (err) {
    next(err);
  }
}

export function postMessAnnouncement(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const announcement = publishMessAnnouncement(req.user, req.body);
    sendSuccess(res, { announcement }, 'Mess announcement published', 201);
  } catch (err) {
    next(err);
  }
}
