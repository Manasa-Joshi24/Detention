import { z } from 'zod';
import { AVATAR_IDS } from '../types/player';
import { LAB_EXPERIMENT_VERSION } from '../engine/laboratoryExperiment';

export const DEFAULT_GAME_VERSION = LAB_EXPERIMENT_VERSION;
export const MVP_GAME_VERSION = '1.0.0-mvp';
export const CLASSROOM_SECRET_GAME_VERSION = '1.1.0-secret';
export const CLASSROOM_DYNAMIC_GAME_VERSION = '1.2.0-classroom';

export const uuidSchema = z.string().uuid('Must be a valid UUID');

export const idSchema = z
  .string()
  .trim()
  .min(1, 'ID is required')
  .max(128, 'ID must be at most 128 characters');

export const nicknameSchema = z
  .string()
  .trim()
  .min(2, 'Nickname must be at least 2 characters')
  .max(20, 'Nickname must be at most 20 characters');

export const avatarIdSchema = z.enum(AVATAR_IDS);

export const levelIdSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);

export const levelIdParamSchema = z.coerce
  .number()
  .int()
  .pipe(levelIdSchema);

export const gameVersionSchema = z
  .string()
  .trim()
  .min(1, 'Game version is required')
  .max(32, 'Game version must be at most 32 characters')
  .default(DEFAULT_GAME_VERSION);

export const idempotencyKeySchema = z
  .string()
  .trim()
  .min(1, 'Idempotency key cannot be empty')
  .max(128, 'Idempotency key must be at most 128 characters')
  .optional();
