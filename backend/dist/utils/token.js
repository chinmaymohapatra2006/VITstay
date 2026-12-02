import crypto from 'node:crypto';
export function generateSessionToken() {
    return crypto.randomBytes(32).toString('hex');
}
export function extractBearerToken(req) {
    const authHeader = req.headers.authorization;
    if (!authHeader)
        return null;
    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token)
        return null;
    return token.trim();
}
