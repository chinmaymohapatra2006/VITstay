import { Router } from 'express';
import {
  getStaffDashboardHandler,
  getStaffDemoAccounts,
  getStaffMe,
  getStaffNotificationsHandler,
  getStaffProfileHandler,
  getStaffTaskDetailHandler,
  getStaffTaskHistoryHandler,
  getStaffTasksHandler,
  getStaffWorkloadHandler,
  patchStaffNotificationReadHandler,
  patchStaffProfileHandler,
  postAcknowledgeTaskHandler,
  postHoldTaskHandler,
  postProgressTaskHandler,
  postResolutionTaskHandler,
  postResumeTaskHandler,
  postStaffLogin,
  postStaffLogout,
  postStaffNotificationsReadAllHandler,
  postStartTaskHandler,
} from '../controllers/staffPortalController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();
const staffGuard = [authenticate, authorizeRoles('staff')] as const;

// Public Staff Auth routes (separate from primary Student/Warden/Admin selector)
router.post('/auth/login', postStaffLogin);
router.get('/auth/demo-accounts', getStaffDemoAccounts);

// Protected Staff Portal routes (applied per-route so sibling /api/staff/available-for-assignment in complaintRoutes is never shadowed)
router.post('/auth/logout', ...staffGuard, postStaffLogout);
router.get('/auth/me', ...staffGuard, getStaffMe);

router.get('/dashboard', ...staffGuard, getStaffDashboardHandler);
router.get('/workload', ...staffGuard, getStaffWorkloadHandler);

router.get('/tasks', ...staffGuard, getStaffTasksHandler);
router.get('/tasks/:id', ...staffGuard, getStaffTaskDetailHandler);
router.get('/tasks/:id/history', ...staffGuard, getStaffTaskHistoryHandler);
router.post('/tasks/:id/acknowledge', ...staffGuard, postAcknowledgeTaskHandler);
router.post('/tasks/:id/start', ...staffGuard, postStartTaskHandler);
router.post('/tasks/:id/progress', ...staffGuard, postProgressTaskHandler);
router.post('/tasks/:id/hold', ...staffGuard, postHoldTaskHandler);
router.post('/tasks/:id/resume', ...staffGuard, postResumeTaskHandler);
router.post('/tasks/:id/resolution', ...staffGuard, postResolutionTaskHandler);

router.get('/notifications', ...staffGuard, getStaffNotificationsHandler);
router.patch('/notifications/:id/read', ...staffGuard, patchStaffNotificationReadHandler);
router.post('/notifications/read-all', ...staffGuard, postStaffNotificationsReadAllHandler);

router.get('/profile', ...staffGuard, getStaffProfileHandler);
router.patch('/profile', ...staffGuard, patchStaffProfileHandler);

export default router;
