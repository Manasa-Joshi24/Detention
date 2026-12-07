import type { NextFunction, Request, Response } from 'express';
import { getLeaderboard } from '../services';
import { sendSuccess } from '../utils';
import type { LeaderboardQueryInput } from '../validators';

export async function listLeaderboard(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = req.query as unknown as LeaderboardQueryInput;
    const result = await getLeaderboard({
      limit: query.limit,
      playerId: query.playerId,
      sessionId: query.sessionId,
    });
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}
