import { Router } from 'express';
import {
  getProfile,
  getRequests,
  getRoom,
  patchProfile,
} from '../controllers/studentController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('student'));

router.get('/profile', getProfile);
router.patch('/profile', patchProfile);
router.get('/room', getRoom);
router.get('/requests', getRequests);

export default router;
