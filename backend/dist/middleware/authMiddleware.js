import { ROLE_PERMISSIONS } from '../config/rbac.js';
import { store } from '../data/store.js';
import { UnauthorizedError } from '../utils/errors.js';
import { extractBearerToken } from '../utils/token.js';
export function toPublicUser(user) {
    const { password: _password, ...safeUser } = user;
    return {
        ...safeUser,
        permissions: ROLE_PERMISSIONS[user.role] ?? [],
    };
}
export function authenticate(req, _res, next) {
    const token = extractBearerToken(req);
    if (!token) {
        return next(new UnauthorizedError('Authentication token is missing'));
    }
    const session = store.sessions.get(token);
    if (!session) {
        return next(new UnauthorizedError('Invalid or expired session. Please log in again.'));
    }
    if (Date.now() > session.expiresAt) {
        store.sessions.delete(token);
        return next(new UnauthorizedError('Session has expired. Please log in again.'));
    }
    const user = store.users.find((u) => u.id === session.userId && u.status === 'active');
    if (!user) {
        store.sessions.delete(token);
        return next(new UnauthorizedError('Authenticated user account not found or inactive'));
    }
    req.user = toPublicUser(user);
    req.authToken = token;
    next();
}
