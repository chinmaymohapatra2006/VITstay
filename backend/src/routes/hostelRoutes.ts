import { Router } from 'express';
import {
  getHostelById,
  getHostels,
  getOccupancySummary,
  getRooms,
  getStudentById,
  getStudents,
  getUsers,
  patchUserStatus,
} from '../controllers/hostelController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.get('/hostels', authenticate, authorizeRoles('student', 'warden', 'admin'), getHostels);
router.get('/hostels/:id', authenticate, authorizeRoles('student', 'warden', 'admin'), getHostelById);
router.get('/rooms', authenticate, authorizeRoles('student', 'warden', 'admin'), getRooms);
router.get('/students', authenticate, authorizeRoles('student', 'warden', 'admin'), getStudents);
router.get('/students/:id', authenticate, authorizeRoles('student', 'warden', 'admin'), getStudentById);
router.get('/occupancy', authenticate, authorizeRoles('student', 'warden', 'admin'), getOccupancySummary);
router.get('/users', authenticate, authorizeRoles('admin'), getUsers);
router.patch('/users/:id/status', authenticate, authorizeRoles('admin'), patchUserStatus);

export default router;
