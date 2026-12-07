import type { NextFunction, Request, Response } from 'express';
import { registerPlayer } from '../services';
import { sendSuccess } from '../utils';
import type { RegisterPlayerInput } from '../validators';

export async function createPlayer(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as RegisterPlayerInput;
    const result = await registerPlayer({
      playerName: body.playerName,
      avatarId: body.avatarId,
      authUserId: req.authUser?.id,
    });
    sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
}
