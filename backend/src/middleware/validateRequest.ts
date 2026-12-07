import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { validationError } from '../utils';

export interface RequestValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export interface ValidationIssue {
  location: 'body' | 'query' | 'params';
  path: string;
  message: string;
  code: string;
}

export function validateRequest(schemas: RequestValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const issues: ValidationIssue[] = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          issues.push({
            location: 'params',
            path: issue.path.join('.'),
            message: issue.message,
            code: issue.code,
          });
        }
      } else {
        req.params = parsed.data as Request['params'];
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          issues.push({
            location: 'query',
            path: issue.path.join('.'),
            message: issue.message,
            code: issue.code,
          });
        }
      } else {
        req.query = parsed.data as Request['query'];
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          issues.push({
            location: 'body',
            path: issue.path.join('.'),
            message: issue.message,
            code: issue.code,
          });
        }
      } else {
        req.body = parsed.data;
      }
    }

    if (issues.length > 0) {
      next(validationError('Request validation failed', issues));
      return;
    }

    next();
  };
}
