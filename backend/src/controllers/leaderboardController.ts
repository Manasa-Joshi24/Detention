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
      period: query.period,
      limit: query.limit,
      offset: query.offset,
      playerId: query.playerId,
      sessionId: query.sessionId,
    }, req.authUser?.id);
    res.set('Cache-Control', 'no-store');
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}
