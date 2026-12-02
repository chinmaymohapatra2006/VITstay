import { getDemoAccountHints, loginUser, logoutUser } from '../services/authService.js';
import { UnauthorizedError } from '../utils/errors.js';
import { sendSuccess } from '../utils/response.js';
import { extractBearerToken } from '../utils/token.js';
export function login(req, res, next) {
    try {
        const { identifier, email, username, password, role } = req.body ?? {};
        const loginId = identifier ?? email ?? username;
        const result = loginUser(loginId, password, role);
        sendSuccess(res, result, 'Authenticated successfully');
    }
    catch (err) {
        next(err);
    }
}
export function logout(req, res, next) {
    try {
        const token = req.authToken ?? extractBearerToken(req) ?? undefined;
        logoutUser(token);
        sendSuccess(res, { loggedOut: true }, 'Logged out successfully');
    }
    catch (err) {
        next(err);
    }
}
export function getCurrentUser(req, res, next) {
    try {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }
        sendSuccess(res, { user: req.user }, 'Current user retrieved');
    }
    catch (err) {
        next(err);
    }
}
export function getAuthStatus(req, res) {
    sendSuccess(res, {
        authenticated: Boolean(req.user),
        user: req.user ?? null,
    }, 'Authentication status retrieved');
}
export function getDemoAccounts(_req, res) {
    sendSuccess(res, { accounts: getDemoAccountHints() }, 'Demo accounts retrieved');
}
