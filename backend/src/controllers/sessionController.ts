import type { NextFunction, Request, Response } from 'express';
import {
  abandonSession,
  completeLevel,
  createSession,
  finalizeSession,
  getSession,
} from '../services';
import type { LevelId } from '../types';
import { sendSuccess } from '../utils';
import type {
  CompleteLevelBodyInput,
  CreateSessionInput,
} from '../validators';

export async function postSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as CreateSessionInput;
    const result = await createSession(body.playerId, req.authUser?.id);
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function getSessionById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await getSession(String(req.params.id), req.authUser?.id);
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}

export async function postCompleteLevel(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const levelId = Number(req.params.level) as LevelId;
    const body = req.body as CompleteLevelBodyInput;
    const result = await completeLevel(String(req.params.id), levelId, {
      payload: body.payload,
      durationSeconds: body.durationSeconds,
      authUserId: req.authUser?.id,
    });
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}

export async function postFinalizeSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await finalizeSession(
      String(req.params.id),
      req.authUser?.id,
    );
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}

export async function postAbandonSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await abandonSession(
      String(req.params.id),
      req.authUser?.id,
    );
    sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
}
