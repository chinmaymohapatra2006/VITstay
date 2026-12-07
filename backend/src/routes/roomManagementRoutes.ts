import { Router } from 'express';
import {
  deleteAdminRoom,
  getAllocations,
  getDetailedRooms,
  getRoomAnalytics,
  getRoomChangeRequests,
  patchAdminBuilding,
  patchAdminHostel,
  patchAdminRoom,
  patchCancelRoomChange,
  patchReviewRoomChange,
  patchRoomMaintenance,
  postAdminAllocation,
  postAdminBuilding,
  postAdminHostel,
  postAdminReleaseAllocation,
  postAdminRoom,
  postRoomChangeRequest,
} from '../controllers/roomManagementController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

// Shared / Scoped Room & Allocation views
router.get(
  '/rooms/detailed',
  authenticate,
  authorizeRoles('student', 'warden', 'admin'),
  getDetailedRooms
);
router.get('/room-analytics', authenticate, authorizeRoles('warden', 'admin'), getRoomAnalytics);
router.get('/allocations', authenticate, authorizeRoles('student', 'warden', 'admin'), getAllocations);

// Room-Change workflow
router.get(
  '/room-changes',
  authenticate,
  authorizeRoles('student', 'warden', 'admin'),
  getRoomChangeRequests
);
router.post('/room-changes', authenticate, authorizeRoles('student'), postRoomChangeRequest);
router.patch('/room-changes/:id/cancel', authenticate, authorizeRoles('student'), patchCancelRoomChange);
router.patch(
  '/room-changes/:id/review',
  authenticate,
  authorizeRoles('warden', 'admin'),
  patchReviewRoomChange
);

// Warden / Admin room maintenance toggle
router.patch(
  '/rooms/:id/maintenance',
  authenticate,
  authorizeRoles('warden', 'admin'),
  patchRoomMaintenance
);

// Admin Hostel / Block / Room Inventory & Student Allocation
router.post('/admin/hostels', authenticate, authorizeRoles('admin'), postAdminHostel);
router.patch('/admin/hostels/:id', authenticate, authorizeRoles('admin'), patchAdminHostel);
router.post('/admin/hostels/:id/buildings', authenticate, authorizeRoles('admin'), postAdminBuilding);
router.patch(
  '/admin/hostels/:id/buildings/:buildingId',
  authenticate,
  authorizeRoles('admin'),
  patchAdminBuilding
);

router.post('/admin/rooms', authenticate, authorizeRoles('admin'), postAdminRoom);
router.patch('/admin/rooms/:id', authenticate, authorizeRoles('admin'), patchAdminRoom);
router.delete('/admin/rooms/:id', authenticate, authorizeRoles('admin'), deleteAdminRoom);

router.post('/admin/allocations', authenticate, authorizeRoles('admin'), postAdminAllocation);
router.post(
  '/admin/allocations/release',
  authenticate,
  authorizeRoles('admin'),
  postAdminReleaseAllocation
);

export default router;
