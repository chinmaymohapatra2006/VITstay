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

router.use(authenticate);

router.get('/leave-requests', authorizeRoles('student', 'warden', 'admin'), getLeaveRequests);
router.post('/leave-requests', authorizeRoles('student'), postLeaveRequest);
router.patch('/leave-requests/:id/cancel', authorizeRoles('student'), patchCancelLeaveRequest);
router.patch('/leave-requests/:id/review', authorizeRoles('warden', 'admin'), patchReviewLeaveRequest);

router.get('/announcements', authorizeRoles('student', 'warden', 'admin'), getAnnouncements);
router.post('/announcements', authorizeRoles('warden', 'admin'), postAnnouncement);
router.patch('/announcements/:id/pin', authorizeRoles('warden', 'admin'), patchTogglePinAnnouncement);
router.delete('/announcements/:id', authorizeRoles('warden', 'admin'), deleteAnnouncementHandler);
router.get('/notifications', getNotifications);
router.patch('/notifications/read-all', readAllNotifications);
router.patch('/notifications/:id/read', readNotification);

export default router;
