import { Router } from 'express';
import { listLeaderboard } from '../controllers';
import { requireSupabaseAuth, validateRequest } from '../middleware';
import { leaderboardQuerySchema } from '../validators';

const leaderboardRouter = Router();

leaderboardRouter.get(
  '/',
  validateRequest({ query: leaderboardQuerySchema }),
  (req, res, next) => req.header('authorization') ? requireSupabaseAuth(req, res, next) : next(),
  listLeaderboard,
);

export { leaderboardRouter };
