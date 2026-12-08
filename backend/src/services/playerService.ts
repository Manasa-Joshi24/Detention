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
  const trimmedName = input.playerName.trim();
  const normalizedName = trimmedName.toLowerCase();
  const now = Date.now();

  if (input.authUserId) {
    const existing = await playerRepository.findByAuthUserId(input.authUserId);
    if (existing) {
      // A returning anonymous user may submit a new nickname or avatar.
      // Update the existing profile so the refreshed header/session reflects it.
      const updated = await playerRepository.update({
        ...existing,
        playerName: trimmedName,
        normalizedName,
        avatarId: input.avatarId,
        updatedAt: now,
      });
      return { player: updated ?? existing };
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

  const created = await playerRepository.create(player);
  return { player: created };
}
