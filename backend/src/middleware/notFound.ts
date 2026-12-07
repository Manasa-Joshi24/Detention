import type { NextFunction, Request, Response } from 'express';
import { notFound } from '../utils';

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(
    notFound(
      `Route not found: ${req.method} ${req.originalUrl}`,
      'ROUTE_NOT_FOUND',
    ),
  );
}
