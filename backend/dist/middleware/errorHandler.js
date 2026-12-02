import { AppError } from '../utils/errors.js';
export function errorHandler(err, _req, res, _next) {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            code: err.code,
            ...(err.details ? { details: err.details } : {}),
            timestamp: new Date().toISOString(),
        });
        return;
    }
    console.error('[VITStay API Error]', err);
    res.status(500).json({
        success: false,
        message: 'An unexpected server error occurred',
        code: 'INTERNAL_SERVER_ERROR',
        timestamp: new Date().toISOString(),
    });
}
