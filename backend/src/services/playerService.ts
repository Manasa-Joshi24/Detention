import crypto from 'node:crypto';
import { playerRepository } from '../repositories';
import type {
  AvatarId,
  PlayerRecord,
  RegisterPlayerResponse,
} from '../types';

export async function registerPlayer(input: {
  playerName: string;
  avatarId: AvatarId;
  authUserId?: string;
}): Promise<RegisterPlayerResponse> {
  if (input.authUserId) {
    const existing = await playerRepository.findByAuthUserId(input.authUserId);
    if (existing) {
      return { player: existing };
    }
  }

  const trimmedName = input.playerName.trim();
  const now = Date.now();

  const player: PlayerRecord = {
    id: crypto.randomUUID(),
    authUserId: input.authUserId ?? null,
    playerName: trimmedName,
    normalizedName: trimmedName.toLowerCase(),
    avatarId: input.avatarId,
    createdAt: now,
    updatedAt: now,
  };

  const created = await playerRepository.create(player);
  return { player: created };
}
