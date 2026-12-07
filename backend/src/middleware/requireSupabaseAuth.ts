import type { NextFunction, Request, Response } from 'express';
import { getSupabaseAdminClient, shouldUseSupabase } from '../config';
import { unauthorized } from '../utils';
import { requireSessionAuth } from './requireSessionAuth';

export interface AuthenticatedUser {
  id: string;
  isAnonymous: boolean;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.header('authorization');
  if (!authHeader || !authHeader.toLowerCase().startsWith('bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

/**
 * Verifies Supabase Auth JWTs (supporting both anonymous and standard users)
 * and attaches `req.authUser` from the verified token.
 */
export async function requireSupabaseAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!shouldUseSupabase()) {
      next();
      return;
    }

    const token = extractBearerToken(req);
    if (!token) {
      throw unauthorized(
        'Bearer access token is required',
        'AUTH_TOKEN_REQUIRED',
      );
    }

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      throw unauthorized(
        'Invalid or expired authentication token',
        'INVALID_AUTH_TOKEN',
      );
    }

    req.authUser = {
      id: data.user.id,
      isAnonymous: Boolean(data.user.is_anonymous),
    };

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Protects session-specific routes:
 * - In Supabase mode: requires verified Supabase Auth JWT (ownership checked in service).
 * - In isolated in-memory test mode: falls back to temporary session token auth.
 */
export async function requireSessionAccess(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (shouldUseSupabase()) {
    await requireSupabaseAuth(req, res, next);
    return;
  }
  await requireSessionAuth(req, res, next);
}
