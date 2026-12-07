import { Router } from 'express';
import { listLeaderboard } from '../controllers';
import { validateRequest } from '../middleware';
import { leaderboardQuerySchema } from '../validators';

const leaderboardRouter = Router();

leaderboardRouter.get(
  '/',
  validateRequest({ query: leaderboardQuerySchema }),
  listLeaderboard,
);

export { leaderboardRouter };
