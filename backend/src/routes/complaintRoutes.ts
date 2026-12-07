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

// Shared complaint metadata
router.get('/complaints/meta', authenticate, getMeta);

// Student complaint endpoints
router.get('/complaints/my', authenticate, authorizeRoles('student'), getMyComplaintsList);
router.get('/complaints/my/stats', authenticate, authorizeRoles('student'), getMyComplaintsSummaryStats);
router.post('/complaints', authenticate, authorizeRoles('student'), submitComplaint);
router.post('/complaints/:id/comments', authenticate, authorizeRoles('student'), postStudentComment);
router.post('/complaints/:id/reopen', authenticate, authorizeRoles('student'), reopenComplaint);
router.post('/complaints/:id/cancel', authenticate, authorizeRoles('student'), cancelComplaint);

// Staff assignment foundation endpoints
router.get(
  '/staff/available-for-assignment',
  authenticate,
  authorizeRoles('warden', 'admin'),
  listAssignableStaff
);
router.get(
  '/complaints/:id/assignment-history',
  authenticate,
  authorizeRoles('warden', 'admin'),
  listComplaintAssignmentHistory
);

// Shared role-scoped complaint reads
router.get(
  '/complaints',
  authenticate,
  authorizeRoles('student', 'warden', 'admin'),
  getRoleScopedComplaints
);
router.get(
  '/complaints/:id',
  authenticate,
  authorizeRoles('student', 'warden', 'admin'),
  getComplaintById
);

export default router;
