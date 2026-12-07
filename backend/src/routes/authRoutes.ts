import { NextFunction, Response, Router } from 'express';
import {
  getAuthStatus,
  getCurrentUser,
  getDemoAccounts,
  login,
  logout,
} from '../controllers/authController.js';
import { authenticate, toPublicUser } from '../middleware/authMiddleware.js';
import { store } from '../data/store.js';
import { AuthenticatedRequest } from '../types/index.js';
import { extractBearerToken } from '../utils/token.js';

const router = Router();

function optionalAuthenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const session = store.sessions.get(token);
    if (session) {
      if (Date.now() > session.expiresAt) {
        store.sessions.delete(token);
      } else {
        const user = store.users.find((u) => u.id === session.userId && u.status === 'active');
        if (user) {
          req.user = toPublicUser(user);
          req.authToken = token;
        } else {
          store.sessions.delete(token);
        }
      }
    }
  }
  next();
}

router.post('/login', login);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getCurrentUser);
router.get('/status', optionalAuthenticate, getAuthStatus);
router.get('/demo-accounts', getDemoAccounts);

export default router;
