import type { NextFunction, Request, Response } from 'express';
import { gameSessionRepository } from '../repositories';
import { notFound, unauthorized, verifySessionToken } from '../utils';

function extractSessionToken(req: Request): string | null {
  const authHeader = req.header('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.length > 0) {
      return token;
    }
  }

  const headerToken = req.header('x-session-token');
  if (headerToken && headerToken.trim().length > 0) {
    return headerToken.trim();
  }

  return null;
}

export async function requireSessionAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractSessionToken(req);
    if (!token) {
      throw unauthorized(
        'Session credential is required (Authorization: Bearer <token> or x-session-token)',
        'SESSION_TOKEN_REQUIRED',
      );
    }

    const sessionId = typeof req.params.id === 'string' ? req.params.id : '';
    if (!sessionId) {
      throw notFound('Session not found', 'SESSION_NOT_FOUND');
    }

    const session = await gameSessionRepository.findById(sessionId);
    if (!session) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }

    if (!verifySessionToken(token, session.sessionTokenHash)) {
      throw unauthorized('Invalid session credential', 'INVALID_SESSION_TOKEN');
    }

    next();
  } catch (error) {
    next(error);
  }
}
