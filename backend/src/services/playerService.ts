import crypto from 'node:crypto';
import { conflict } from '../utils';
import {
  AvatarNotSupportedError,
  playerRepository as defaultPlayerRepository,
} from '../repositories';
import type { PlayerRepository } from '../repositories';
import type {
  AvatarId,
  PlayerRecord,
  RegisterPlayerResponse,
} from '../types';

/**
 * Always part of the original schema, so it is safe to persist even when a
 * project has not yet applied `supabase/migrations/004_expand_avatar_roster.sql`.
 */
const FALLBACK_AVATAR: AvatarId = 'maya';

export async function registerPlayer(
  input: {
    playerName: string;
    avatarId: AvatarId;
    authUserId?: string;
  },
  repository: PlayerRepository = defaultPlayerRepository,
): Promise<RegisterPlayerResponse> {
  const trimmedName = input.playerName.trim();
  const normalizedName = trimmedName.toLowerCase();
  const now = Date.now();

  if (input.authUserId) {
    const existing = await repository.findByAuthUserId(input.authUserId);
    if (existing) {
      if (existing.normalizedName !== normalizedName) {
        throw conflict('This sign-in is already linked to another student.', 'PROFILE_NAME_MISMATCH');
      }
      // Re-registration of the same profile may update its display case and avatar.
      try {
        const updated = await repository.update({
          ...existing,
          playerName: trimmedName,
          normalizedName,
          avatarId: input.avatarId,
          updatedAt: now,
        });
        return { player: updated ?? existing };
      } catch (error) {
        if (error instanceof AvatarNotSupportedError && input.avatarId !== FALLBACK_AVATAR) {
          const updated = await repository.update({
            ...existing,
            playerName: trimmedName,
            normalizedName,
            avatarId: FALLBACK_AVATAR,
            updatedAt: now,
          });
          return {
            player: updated ?? existing,
            avatarFallback: { requested: input.avatarId, applied: FALLBACK_AVATAR },
          };
        }
        throw error;
      }
    }
  }

  const player: PlayerRecord = {
    id: crypto.randomUUID(),
    authUserId: input.authUserId ?? null,
    playerName: trimmedName,
    normalizedName,
    avatarId: input.avatarId,
    createdAt: now,
    updatedAt: now,
  };

  try {
    return { player: await repository.create(player) };
  } catch (error) {
    if (error instanceof AvatarNotSupportedError && input.avatarId !== FALLBACK_AVATAR) {
      return {
        player: await repository.create({ ...player, avatarId: FALLBACK_AVATAR }),
        avatarFallback: { requested: input.avatarId, applied: FALLBACK_AVATAR },
      };
    }
    throw error;
  }
}
