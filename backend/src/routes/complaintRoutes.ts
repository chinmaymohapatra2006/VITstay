import { Router } from 'express';
import {
  cancelComplaint,
  getComplaintById,
  getMeta,
  getMyComplaintsList,
  getMyComplaintsSummaryStats,
  getRoleScopedComplaints,
  listAssignableStaff,
  listComplaintAssignmentHistory,
  postStudentComment,
  reopenComplaint,
  submitComplaint,
} from '../controllers/complaintController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticate);

// Shared complaint metadata
router.get('/complaints/meta', getMeta);

// Student complaint endpoints
router.get('/complaints/my', authorizeRoles('student'), getMyComplaintsList);
router.get('/complaints/my/stats', authorizeRoles('student'), getMyComplaintsSummaryStats);
router.post('/complaints', authorizeRoles('student'), submitComplaint);
router.post('/complaints/:id/comments', authorizeRoles('student'), postStudentComment);
router.post('/complaints/:id/reopen', authorizeRoles('student'), reopenComplaint);
router.post('/complaints/:id/cancel', authorizeRoles('student'), cancelComplaint);

// Staff assignment foundation endpoints
router.get('/staff/available-for-assignment', authorizeRoles('warden', 'admin'), listAssignableStaff);
router.get(
  '/complaints/:id/assignment-history',
  authorizeRoles('warden', 'admin'),
  listComplaintAssignmentHistory
);

// Shared role-scoped complaint reads
router.get('/complaints', authorizeRoles('student', 'warden', 'admin'), getRoleScopedComplaints);
router.get('/complaints/:id', authorizeRoles('student', 'warden', 'admin'), getComplaintById);

export default router;
