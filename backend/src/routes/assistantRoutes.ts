import { Router } from 'express';
import {
  chat,
  createConversation,
  deleteConversation,
  getConversation,
} from '../controllers/assistantController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('student'));

router.post('/chat', chat);
router.post('/conversations', createConversation);
router.get('/conversations/:id', getConversation);
router.delete('/conversations/:id', deleteConversation);

export default router;
