export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: unknown,
    isOperational = true,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function badRequest(
  message: string,
  code = 'BAD_REQUEST',
  details?: unknown,
): AppError {
  return new AppError(400, code, message, details, true);
}

export function unauthorized(
  message = 'Authentication required',
  code = 'UNAUTHORIZED',
  details?: unknown,
): AppError {
  return new AppError(401, code, message, details, true);
}

export function forbidden(
  message = 'Access denied',
  code = 'FORBIDDEN',
  details?: unknown,
): AppError {
  return new AppError(403, code, message, details, true);
}

export function notFound(
  message: string,
  code = 'NOT_FOUND',
  details?: unknown,
): AppError {
  return new AppError(404, code, message, details, true);
}

export function validationError(
  message = 'Request validation failed',
  details?: unknown,
  code = 'VALIDATION_ERROR',
): AppError {
  return new AppError(400, code, message, details, true);
}

export function conflict(
  message: string,
  code = 'CONFLICT',
  details?: unknown,
): AppError {
  return new AppError(409, code, message, details, true);
}

export function internalError(
  message = 'Internal server error',
  code = 'INTERNAL_ERROR',
  details?: unknown,
): AppError {
  return new AppError(500, code, message, details, false);
}
