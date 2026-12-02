import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import apiRoutes from './routes/index.js';
export function createApp() {
    const app = express();
    app.use(cors({
        origin: env.corsOrigin.split(',').map((o) => o.trim()),
        credentials: true,
    }));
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
