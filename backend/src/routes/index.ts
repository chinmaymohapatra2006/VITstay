import { Router } from 'express';
import { sendSuccess } from '../utils/response.js';
import adminComplaintRoutes from './adminComplaintRoutes.js';
import assistantRoutes from './assistantRoutes.js';
import authRoutes from './authRoutes.js';
import complaintRoutes from './complaintRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import hostelRoutes from './hostelRoutes.js';
import messRoutes from './messRoutes.js';
import roomManagementRoutes from './roomManagementRoutes.js';
import serviceDataRoutes from './serviceDataRoutes.js';
import staffPortalRoutes from './staffPortalRoutes.js';
import studentRoutes from './studentRoutes.js';
import visitorRoutes from './visitorRoutes.js';
import wardenComplaintRoutes from './wardenComplaintRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  sendSuccess(
    res,
    {
      service: 'VITStay API',
      status: 'healthy',
      mode: 'in-memory-demo',
    },
    'VITStay API is running'
  );
});

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/student', studentRoutes);
router.use('/staff', staffPortalRoutes);
router.use('/assistant', assistantRoutes);
router.use('/warden/complaints', wardenComplaintRoutes);
router.use('/admin/complaints', adminComplaintRoutes);
router.use('/', complaintRoutes);
router.use('/', hostelRoutes);
router.use('/', roomManagementRoutes);
router.use('/', visitorRoutes);
router.use('/', messRoutes);
router.use('/', serviceDataRoutes);

export default router;
