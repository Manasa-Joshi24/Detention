import type { NextFunction, Request, Response } from 'express';
import { getHealthStatus } from '../services';
import { sendSuccess } from '../utils';

export async function getHealth(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const status = await getHealthStatus();
    sendSuccess(res, status, 200);
  } catch (error) {
    next(error);
  }
}
