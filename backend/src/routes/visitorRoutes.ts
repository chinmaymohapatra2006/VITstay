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

router.use(authenticate);

router.get('/visitors', authorizeRoles('student', 'warden', 'admin'), getVisitorsDetailed);
router.get('/visitors/stats', authorizeRoles('student', 'warden', 'admin'), getVisitorStats);
router.post('/visitors', authorizeRoles('student'), postVisitorRequest);
router.patch('/visitors/:id/cancel', authorizeRoles('student'), patchCancelVisitor);
router.patch('/visitors/:id/review', authorizeRoles('warden', 'admin'), patchReviewVisitor);
router.patch('/visitors/:id/check-in', authorizeRoles('warden', 'admin'), patchCheckInVisitor);
router.patch('/visitors/:id/check-out', authorizeRoles('warden', 'admin'), patchCheckOutVisitor);

export default router;
