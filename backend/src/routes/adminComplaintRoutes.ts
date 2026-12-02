import { Router } from 'express';
import {
  adminComplaintAnalytics,
  adminComplaintStats,
  assignStaff,
  getComplaintById,
  listAdminComplaints,
  patchPriority,
  patchStatus,
  postEscalate,
  postInternalNote,
  postReject,
  postResolve,
  postStudentUpdate,
  unassignStaff,
} from '../controllers/complaintController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/', listAdminComplaints);
router.get('/stats', adminComplaintStats);
router.get('/analytics', adminComplaintAnalytics);
router.get('/:id', getComplaintById);
router.patch('/:id/priority', patchPriority);
router.patch('/:id/status', patchStatus);
router.post('/:id/assign', assignStaff);
router.post('/:id/unassign', unassignStaff);
router.post('/:id/escalate', postEscalate);
router.post('/:id/notes', postInternalNote);
router.post('/:id/updates', postStudentUpdate);
router.post('/:id/resolve', postResolve);
router.post('/:id/reject', postReject);

export default router;
