import { Router } from 'express';
import {
  deleteAnnouncementHandler,
  getAnnouncements,
  getLeaveRequests,
  getNotifications,
  patchCancelLeaveRequest,
  patchReviewLeaveRequest,
  patchTogglePinAnnouncement,
  postAnnouncement,
  postLeaveRequest,
  readAllNotifications,
  readNotification,
} from '../controllers/serviceDataController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.get('/leave-requests', authenticate, authorizeRoles('student', 'warden', 'admin'), getLeaveRequests);
router.post('/leave-requests', authenticate, authorizeRoles('student'), postLeaveRequest);
router.patch('/leave-requests/:id/cancel', authenticate, authorizeRoles('student'), patchCancelLeaveRequest);
router.patch(
  '/leave-requests/:id/review',
  authenticate,
  authorizeRoles('warden', 'admin'),
  patchReviewLeaveRequest
);

router.get(
  '/announcements',
  authenticate,
  authorizeRoles('student', 'warden', 'admin', 'staff'),
  getAnnouncements
);
router.post('/announcements', authenticate, authorizeRoles('warden', 'admin'), postAnnouncement);
router.patch(
  '/announcements/:id/pin',
  authenticate,
  authorizeRoles('warden', 'admin'),
  patchTogglePinAnnouncement
);
router.delete(
  '/announcements/:id',
  authenticate,
  authorizeRoles('warden', 'admin'),
  deleteAnnouncementHandler
);
router.get('/notifications', authenticate, getNotifications);
router.patch('/notifications/read-all', authenticate, readAllNotifications);
router.patch('/notifications/:id/read', authenticate, readNotification);

export default router;
