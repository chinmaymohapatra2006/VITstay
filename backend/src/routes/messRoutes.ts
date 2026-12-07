import { Router } from 'express';
import {
  getMessFeedback,
  getMessMenuDetailed,
  patchMessDayPublication,
  patchMessMeal,
  patchMessTimings,
  postCopyMessMenu,
  postMessAnnouncement,
  postMessFeedback,
} from '../controllers/messController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.get('/mess-menu', authenticate, authorizeRoles('student', 'warden', 'admin'), getMessMenuDetailed);
router.get('/mess/feedback', authenticate, authorizeRoles('student', 'warden', 'admin'), getMessFeedback);
router.post('/mess/feedback', authenticate, authorizeRoles('student'), postMessFeedback);

router.post('/mess/menu/copy', authenticate, authorizeRoles('warden', 'admin'), postCopyMessMenu);
router.patch(
  '/mess/menu/:day/publication',
  authenticate,
  authorizeRoles('warden', 'admin'),
  patchMessDayPublication
);
router.patch('/mess/menu/:day/:mealType', authenticate, authorizeRoles('warden', 'admin'), patchMessMeal);
router.patch('/mess/timings', authenticate, authorizeRoles('warden', 'admin'), patchMessTimings);
router.post('/mess/announcements', authenticate, authorizeRoles('warden', 'admin'), postMessAnnouncement);

export default router;
