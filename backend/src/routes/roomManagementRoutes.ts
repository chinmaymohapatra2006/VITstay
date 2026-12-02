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

router.use(authenticate);

// Shared / Scoped Room & Allocation views
router.get('/rooms/detailed', authorizeRoles('student', 'warden', 'admin'), getDetailedRooms);
router.get('/room-analytics', authorizeRoles('warden', 'admin'), getRoomAnalytics);
router.get('/allocations', authorizeRoles('student', 'warden', 'admin'), getAllocations);

// Room-Change workflow
router.get('/room-changes', authorizeRoles('student', 'warden', 'admin'), getRoomChangeRequests);
router.post('/room-changes', authorizeRoles('student'), postRoomChangeRequest);
router.patch('/room-changes/:id/cancel', authorizeRoles('student'), patchCancelRoomChange);
router.patch('/room-changes/:id/review', authorizeRoles('warden', 'admin'), patchReviewRoomChange);

// Warden / Admin room maintenance toggle
router.patch('/rooms/:id/maintenance', authorizeRoles('warden', 'admin'), patchRoomMaintenance);

// Admin Hostel / Block / Room Inventory & Student Allocation
router.post('/admin/hostels', authorizeRoles('admin'), postAdminHostel);
router.patch('/admin/hostels/:id', authorizeRoles('admin'), patchAdminHostel);
router.post('/admin/hostels/:id/buildings', authorizeRoles('admin'), postAdminBuilding);
router.patch('/admin/hostels/:id/buildings/:buildingId', authorizeRoles('admin'), patchAdminBuilding);

router.post('/admin/rooms', authorizeRoles('admin'), postAdminRoom);
router.patch('/admin/rooms/:id', authorizeRoles('admin'), patchAdminRoom);
router.delete('/admin/rooms/:id', authorizeRoles('admin'), deleteAdminRoom);

router.post('/admin/allocations', authorizeRoles('admin'), postAdminAllocation);
router.post('/admin/allocations/release', authorizeRoles('admin'), postAdminReleaseAllocation);

export default router;
