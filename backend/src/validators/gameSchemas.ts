import { z } from 'zod';
import {
  avatarIdSchema,
  idempotencyKeySchema,
  idSchema,
  levelIdParamSchema,
  levelIdSchema,
  nicknameSchema,
} from './common';

export const registerPlayerSchema = z.object({
  playerName: nicknameSchema,
  avatarId: avatarIdSchema,
});

export const createSessionSchema = z.object({
  playerId: idSchema,
});

export const sessionIdParamsSchema = z.object({
  id: idSchema,
});

export const levelCompleteParamsSchema = z.object({
  id: idSchema,
  level: levelIdParamSchema,
});

export const completeLevelBodySchema = z.object({
  payload: z.record(z.string(), z.unknown()),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
  idempotencyKey: idempotencyKeySchema,
});

export const sessionParamsSchema = z.object({
  sessionId: idSchema,
});

export const submitLevelResultSchema = z.object({
  levelId: levelIdSchema,
  score: z.number().int().min(0).max(100),
  durationSeconds: z.number().int().min(0).optional(),
  attempts: z.number().int().min(1).optional(),
  penalties: z.number().int().min(0).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  idempotencyKey: idempotencyKeySchema,
});

export const finalizeSessionSchema = z.object({
  idempotencyKey: idempotencyKeySchema,
});

export const abandonSessionSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const leaderboardQuerySchema = z.object({
  period: z.enum(['daily', 'all-time']).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  offset: z.coerce.number().int().min(0).max(2147483647).optional(),
  playerId: idSchema.optional(),
  sessionId: idSchema.optional(),
});

export type RegisterPlayerInput = z.infer<typeof registerPlayerSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type SessionIdParamsInput = z.infer<typeof sessionIdParamsSchema>;
export type LevelCompleteParamsInput = z.infer<typeof levelCompleteParamsSchema>;
export type CompleteLevelBodyInput = z.infer<typeof completeLevelBodySchema>;
export type SessionParamsInput = z.infer<typeof sessionParamsSchema>;
export type SubmitLevelResultInput = z.infer<typeof submitLevelResultSchema>;
export type FinalizeSessionInput = z.infer<typeof finalizeSessionSchema>;
export type AbandonSessionInput = z.infer<typeof abandonSessionSchema>;
export type LeaderboardQueryInput = z.infer<typeof leaderboardQuerySchema>;
