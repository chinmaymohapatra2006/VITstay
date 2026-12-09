import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import apiRoutes from './routes/index.js';

function matchesWildcardOrigin(origin: string, pattern: string): boolean {
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/]+');
  return new RegExp(`^${escaped}$`, 'i').test(origin);
}

function isAllowedCorsOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  const configured = env.corsOrigin
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (configured.includes('*')) return true;
  const normalizedOrigin = origin.replace(/\/+$/, '');
  if (
    configured.some((rule) =>
      rule.includes('*') ? matchesWildcardOrigin(normalizedOrigin, rule) : rule === normalizedOrigin
    )
  ) {
    return true;
  }

  if (env.nodeEnv !== 'production') {
    try {
      const parsed = new URL(normalizedOrigin);
      if (
        parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname === '[::1]'
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        if (isAllowedCorsOrigin(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      name: 'VITStay — Smart Hostel Management Agent API',
      version: '1.0.0',
      health: '/api/health',
    });
  });

  app.use('/api', apiRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
