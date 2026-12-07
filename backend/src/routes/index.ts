import { Router } from 'express';
import { healthRouter } from './healthRoutes';
import { leaderboardRouter } from './leaderboardRoutes';
import { playerRouter } from './playerRoutes';
import { sessionRouter } from './sessionRoutes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/players', playerRouter);
apiRouter.use('/sessions', sessionRouter);
apiRouter.use('/leaderboard', leaderboardRouter);

export { apiRouter };
