import { NextFunction, Request, Response } from 'express';
import { getDemoAccountHints, loginUser, logoutUser } from '../services/authService.js';
import { AuthenticatedRequest } from '../types/index.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { extractBearerToken } from '../utils/token.js';

export function login(req: Request, res: Response, next: NextFunction): void {
  try {
    const { identifier, email, username, password, role } = req.body ?? {};
    const loginId = identifier ?? email ?? username;
    const result = loginUser(loginId, password, role);
    sendSuccess(res, result, 'Authenticated successfully');
  } catch (err) {
    next(err);
  }
}

export function logout(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    const token = req.authToken ?? extractBearerToken(req) ?? undefined;
    logoutUser(token);
    sendSuccess(res, { loggedOut: true }, 'Logged out successfully');
  } catch (err) {
    next(err);
  }
}

export function getCurrentUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  try {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    sendSuccess(res, { user: req.user }, 'Current user retrieved');
  } catch (err) {
    next(err);
  }
}

export function getAuthStatus(req: AuthenticatedRequest, res: Response): void {
  sendSuccess(
    res,
    {
      authenticated: Boolean(req.user),
      user: req.user ?? null,
    },
    'Authentication status retrieved'
  );
}

export function getDemoAccounts(_req: Request, res: Response): void {
  sendSuccess(res, { accounts: getDemoAccountHints() }, 'Demo accounts retrieved');
}
