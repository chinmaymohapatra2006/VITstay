import { Router } from 'express';
import {
  adminDashboard,
  studentDashboard,
  wardenDashboard,
} from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/student', authorizeRoles('student'), studentDashboard);
router.get('/warden', authorizeRoles('warden'), wardenDashboard);
router.get('/admin', authorizeRoles('admin'), adminDashboard);

export default router;
