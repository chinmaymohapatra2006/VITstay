import { Router } from 'express';
import {
  assignStaff,
  getComplaintById,
  listWardenComplaints,
  patchPriority,
  patchStatus,
  postEscalate,
  postInternalNote,
  postReject,
  postResolve,
  postStudentUpdate,
  unassignStaff,
  wardenComplaintStats,
} from '../controllers/complaintController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('warden'));

router.get('/', listWardenComplaints);
router.get('/stats', wardenComplaintStats);
router.get('/:id', getComplaintById);
router.post('/:id/assign', assignStaff);
router.post('/:id/unassign', unassignStaff);
router.patch('/:id/status', patchStatus);
router.patch('/:id/priority', patchPriority);
router.post('/:id/notes', postInternalNote);
router.post('/:id/updates', postStudentUpdate);
router.post('/:id/resolve', postResolve);
router.post('/:id/reject', postReject);
router.post('/:id/escalate', postEscalate);

export default router;
