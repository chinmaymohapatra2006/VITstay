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

router.use(authenticate);

router.get('/mess-menu', authorizeRoles('student', 'warden', 'admin'), getMessMenuDetailed);
router.get('/mess/feedback', authorizeRoles('student', 'warden', 'admin'), getMessFeedback);
router.post('/mess/feedback', authorizeRoles('student'), postMessFeedback);

router.post('/mess/menu/copy', authorizeRoles('warden', 'admin'), postCopyMessMenu);
router.patch('/mess/menu/:day/publication', authorizeRoles('warden', 'admin'), patchMessDayPublication);
router.patch('/mess/menu/:day/:mealType', authorizeRoles('warden', 'admin'), patchMessMeal);
router.patch('/mess/timings', authorizeRoles('warden', 'admin'), patchMessTimings);
router.post('/mess/announcements', authorizeRoles('warden', 'admin'), postMessAnnouncement);

export default router;
