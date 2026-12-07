import { NextFunction, Response } from 'express';
import {
  addBuildingForAdmin,
  cancelRoomChangeRequest,
  createHostelForAdmin,
  createRoomChangeRequest,
  createRoomForAdmin,
  deleteOrDeactivateRoomForAdmin,
  executeStudentAllocationTransfer,
  getRoomOccupancyAnalytics,
  listAllocationsForUser,
  listDetailedRoomsForUser,
  listRoomChangeRequestsForUser,
  releaseStudentAllocation,
  reviewRoomChangeRequest,
  setRoomMaintenanceState,
  updateBuildingForAdmin,
  updateHostelForAdmin,
  updateRoomForAdmin,
} from '../services/roomManagementService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError, ValidationError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { ensurePlainObject, optionalTrimmedString } from '../utils/validation.js';

export function getDetailedRooms(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const rooms = listDetailedRoomsForUser(req.user, {
      hostelId: typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined,
      buildingId: typeof req.query.buildingId === 'string' ? req.query.buildingId : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      type: typeof req.query.type === 'string' ? req.query.type : undefined,
      floor:
        typeof req.query.floor === 'string' && req.query.floor !== 'all'
          ? Number(req.query.floor)
          : undefined,
      availableOnly: req.query.availableOnly === 'true',
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
    });
    sendSuccess(res, { rooms }, 'Detailed rooms retrieved');
  } catch (err) {
    next(err);
  }
}

export function getRoomAnalytics(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostelId = typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined;
    const analytics = getRoomOccupancyAnalytics(req.user, hostelId);
    sendSuccess(res, analytics, 'Room occupancy analytics retrieved');
  } catch (err) {
    next(err);
  }
}

export function getRoomChangeRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const requests = listRoomChangeRequestsForUser(req.user, {
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      hostelId: typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined,
      q: typeof req.query.q === 'string' ? req.query.q : undefined,
    });
    sendSuccess(res, { roomChangeRequests: requests }, 'Room-change requests retrieved');
  } catch (err) {
    next(err);
  }
}

export function postRoomChangeRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const request = createRoomChangeRequest(req.user, body);
    sendSuccess(res, { roomChangeRequest: request }, 'Room-change request submitted', 201);
  } catch (err) {
    next(err);
  }
}

export function patchCancelRoomChange(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const request = cancelRoomChangeRequest(req.user, String(req.params.id));
    sendSuccess(res, { roomChangeRequest: request }, 'Room-change request cancelled');
  } catch (err) {
    next(err);
  }
}

export function patchReviewRoomChange(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const request = reviewRoomChangeRequest(req.user, String(req.params.id), {
      decision: body.decision as 'under_review' | 'approve' | 'reject',
      targetRoomId: optionalTrimmedString(body.targetRoomId, 'Target room'),
      bedNumber: optionalTrimmedString(body.bedNumber, 'Bed number'),
      remarks: optionalTrimmedString(body.remarks, 'Remarks'),
      rejectionReason: optionalTrimmedString(body.rejectionReason, 'Rejection reason'),
    });
    sendSuccess(res, { roomChangeRequest: request }, 'Room-change request updated');
  } catch (err) {
    next(err);
  }
}

export function patchRoomMaintenance(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    if (typeof body.maintenance !== 'boolean') {
      throw new ValidationError('maintenance boolean flag is required');
    }
    const room = setRoomMaintenanceState(
      req.user,
      String(req.params.id),
      body.maintenance,
      optionalTrimmedString(body.note, 'Maintenance note')
    );
    sendSuccess(res, { room }, 'Room maintenance status updated');
  } catch (err) {
    next(err);
  }
}

export function getAllocations(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const allocations = listAllocationsForUser(req.user, {
      hostelId: typeof req.query.hostelId === 'string' ? req.query.hostelId : undefined,
      studentId: typeof req.query.studentId === 'string' ? req.query.studentId : undefined,
    });
    sendSuccess(res, { allocations }, 'Allocation history retrieved');
  } catch (err) {
    next(err);
  }
}

export function postAdminHostel(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostel = createHostelForAdmin(req.user, req.body);
    sendSuccess(res, { hostel }, 'Hostel created', 201);
  } catch (err) {
    next(err);
  }
}

export function patchAdminHostel(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostel = updateHostelForAdmin(req.user, String(req.params.id), req.body);
    sendSuccess(res, { hostel }, 'Hostel updated');
  } catch (err) {
    next(err);
  }
}

export function postAdminBuilding(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostel = addBuildingForAdmin(req.user, String(req.params.id), req.body);
    sendSuccess(res, { hostel }, 'Block/wing added', 201);
  } catch (err) {
    next(err);
  }
}

export function patchAdminBuilding(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const hostel = updateBuildingForAdmin(
      req.user,
      String(req.params.id),
      String(req.params.buildingId),
      req.body
    );
    sendSuccess(res, { hostel }, 'Block/wing updated');
  } catch (err) {
    next(err);
  }
}

export function postAdminRoom(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const room = createRoomForAdmin(req.user, req.body);
    sendSuccess(res, { room }, 'Room created', 201);
  } catch (err) {
    next(err);
  }
}

export function patchAdminRoom(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const body = ensurePlainObject(req.body);
    const room = updateRoomForAdmin(req.user, String(req.params.id), body);
    sendSuccess(res, { room }, 'Room updated');
  } catch (err) {
    next(err);
  }
}

export function deleteAdminRoom(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const mode = req.query.mode === 'delete' ? 'delete' : 'deactivate';
    const result = deleteOrDeactivateRoomForAdmin(req.user, String(req.params.id), mode);
    sendSuccess(res, result, `Room ${mode} completed`);
  } catch (err) {
    next(err);
  }
}

export function postAdminAllocation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const allocation = executeStudentAllocationTransfer({
      studentId: String(req.body?.studentId ?? ''),
      targetRoomId: String(req.body?.targetRoomId ?? ''),
      bedNumber: typeof req.body?.bedNumber === 'string' ? req.body.bedNumber : undefined,
      actor: req.user,
      remarks: typeof req.body?.remarks === 'string' ? req.body.remarks : undefined,
    });
    sendSuccess(res, { allocation }, 'Student room allocation updated', 201);
  } catch (err) {
    next(err);
  }
}

export function postAdminReleaseAllocation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    if (!req.user) throw new UnauthorizedError();
    const allocation = releaseStudentAllocation(
      req.user,
      String(req.body?.studentId ?? ''),
      typeof req.body?.remarks === 'string' ? req.body.remarks : undefined
    );
    sendSuccess(res, { allocation }, 'Student room allocation released');
  } catch (err) {
    next(err);
  }
}
