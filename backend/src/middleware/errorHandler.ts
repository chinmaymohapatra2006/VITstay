import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/errors.js';

type ExpressHttpError = Error & { status?: number; statusCode?: number; type?: string };

export function errorHandler(err: ExpressHttpError, _req: Request, res: Response, _next: NextFunction): void {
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

  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON request body',
      code: 'INVALID_JSON',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (err.type === 'entity.too.large' || err.status === 413 || err.statusCode === 413) {
    res.status(413).json({
      success: false,
      message: 'Request payload is too large',
      code: 'PAYLOAD_TOO_LARGE',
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
