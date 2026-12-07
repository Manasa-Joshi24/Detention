import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config';
import { AppError, sendError } from '../utils';

interface BodyParserSyntaxError extends SyntaxError {
  status?: number;
  type?: string;
  body?: unknown;
}

function isMalformedJsonError(err: unknown): err is BodyParserSyntaxError {
  if (!(err instanceof SyntaxError)) {
    return false;
  }
  const candidate = err as BodyParserSyntaxError;
  return candidate.status === 400 || 'body' in candidate;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    return;
  }

  if (err instanceof AppError) {
    const details =
      !err.isOperational && env.NODE_ENV === 'production'
        ? undefined
        : err.details;
    sendError(res, err.statusCode, err.code, err.message, details);
    return;
  }

  if (err instanceof ZodError) {
    const issues = err.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
      code: issue.code,
    }));
    sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed', issues);
    return;
  }

  if (isMalformedJsonError(err)) {
    sendError(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
    return;
  }

  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.too.large'
  ) {
    sendError(
      res,
      413,
      'PAYLOAD_TOO_LARGE',
      'Request body exceeds configured size limit',
    );
    return;
  }

  if (env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  const devDetails =
    env.NODE_ENV !== 'production' && err instanceof Error
      ? { message: err.message, stack: err.stack }
      : undefined;

  sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error', devDetails);
}
