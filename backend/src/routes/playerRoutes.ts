import { Router } from 'express';
import { createPlayer } from '../controllers';
import { requireSupabaseAuth, validateRequest } from '../middleware';
import { registerPlayerSchema } from '../validators';

const playerRouter = Router();

playerRouter.post(
  '/',
  requireSupabaseAuth,
  validateRequest({ body: registerPlayerSchema }),
  createPlayer,
);

export { playerRouter };
