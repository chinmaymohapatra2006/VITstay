import { Router } from 'express';
import {
  getVisitorsDetailed,
  getVisitorStats,
  patchCancelVisitor,
  patchCheckInVisitor,
  patchCheckOutVisitor,
  patchReviewVisitor,
  postVisitorRequest,
} from '../controllers/visitorController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.get('/visitors', authenticate, authorizeRoles('student', 'warden', 'admin'), getVisitorsDetailed);
router.get('/visitors/stats', authenticate, authorizeRoles('student', 'warden', 'admin'), getVisitorStats);
router.post('/visitors', authenticate, authorizeRoles('student'), postVisitorRequest);
router.patch('/visitors/:id/cancel', authenticate, authorizeRoles('student'), patchCancelVisitor);
router.patch('/visitors/:id/review', authenticate, authorizeRoles('warden', 'admin'), patchReviewVisitor);
router.patch('/visitors/:id/check-in', authenticate, authorizeRoles('warden', 'admin'), patchCheckInVisitor);
router.patch('/visitors/:id/check-out', authenticate, authorizeRoles('warden', 'admin'), patchCheckOutVisitor);

export default router;
