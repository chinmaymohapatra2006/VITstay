import crypto from 'node:crypto';
import { Request } from 'express';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token.trim();
}
