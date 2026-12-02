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

router.use(authenticate);

router.get('/hostels', authorizeRoles('student', 'warden', 'admin'), getHostels);
router.get('/hostels/:id', authorizeRoles('student', 'warden', 'admin'), getHostelById);
router.get('/rooms', authorizeRoles('student', 'warden', 'admin'), getRooms);
router.get('/students', authorizeRoles('student', 'warden', 'admin'), getStudents);
router.get('/students/:id', authorizeRoles('student', 'warden', 'admin'), getStudentById);
router.get('/occupancy', authorizeRoles('student', 'warden', 'admin'), getOccupancySummary);
router.get('/users', authorizeRoles('admin'), getUsers);
router.patch('/users/:id/status', authorizeRoles('admin'), patchUserStatus);

export default router;
