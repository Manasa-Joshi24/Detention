import { Router } from 'express';
import {
  getSessionById,
  postAbandonSession,
  postCompleteLevel,
  postFinalizeSession,
  postSession,
} from '../controllers';
import {
  requireSessionAccess,
  requireSupabaseAuth,
  validateRequest,
} from '../middleware';
import {
  abandonSessionSchema,
  completeLevelBodySchema,
  createSessionSchema,
  finalizeSessionSchema,
  levelCompleteParamsSchema,
  sessionIdParamsSchema,
} from '../validators';

const sessionRouter = Router();

sessionRouter.post(
  '/',
  requireSupabaseAuth,
  validateRequest({ body: createSessionSchema }),
  postSession,
);

sessionRouter.get(
  '/:id',
  validateRequest({ params: sessionIdParamsSchema }),
  requireSessionAccess,
  getSessionById,
);

sessionRouter.post(
  '/:id/levels/:level/complete',
  validateRequest({
    params: levelCompleteParamsSchema,
    body: completeLevelBodySchema,
  }),
  requireSessionAccess,
  postCompleteLevel,
);

sessionRouter.post(
  '/:id/finalize',
  validateRequest({
    params: sessionIdParamsSchema,
    body: finalizeSessionSchema.optional(),
  }),
  requireSessionAccess,
  postFinalizeSession,
);

sessionRouter.post(
  '/:id/abandon',
  validateRequest({
    params: sessionIdParamsSchema,
    body: abandonSessionSchema.optional(),
  }),
  requireSessionAccess,
  postAbandonSession,
);

export { sessionRouter };
