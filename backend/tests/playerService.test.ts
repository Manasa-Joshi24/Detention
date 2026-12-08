import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSession, registerPlayer } from '../src/services';
import { AvatarNotSupportedError, type PlayerRepository } from '../src/repositories';
import type { PlayerRecord } from '../src/types';

class AvatarConstrainedRepository implements PlayerRepository {
  private readonly players = new Map<string, PlayerRecord>();

  constructor(private readonly allowedAvatarIds: readonly string[]) {}

  private assertAvatar(avatarId: string): void {
    if (!this.allowedAvatarIds.includes(avatarId)) {
      throw new AvatarNotSupportedError(avatarId);
    }
  }

  async create(player: PlayerRecord): Promise<PlayerRecord> {
    this.assertAvatar(player.avatarId);
    this.players.set(player.id, structuredClone(player));
    return structuredClone(player);
  }

  async update(player: PlayerRecord): Promise<PlayerRecord | null> {
    this.assertAvatar(player.avatarId);
    if (!this.players.has(player.id)) {
      return null;
    }
    this.players.set(player.id, structuredClone(player));
    return structuredClone(player);
  }

  async findById(id: string): Promise<PlayerRecord | null> {
    const found = this.players.get(id);
    return found ? structuredClone(found) : null;
  }

  async findByAuthUserId(authUserId: string): Promise<PlayerRecord | null> {
    for (const player of this.players.values()) {
      if (player.authUserId === authUserId) {
        return structuredClone(player);
      }
    }
    return null;
  }

  async findByNickname(nickname: string): Promise<PlayerRecord | null> {
    for (const player of this.players.values()) {
      if (player.normalizedName === nickname.trim().toLowerCase()) {
        return structuredClone(player);
      }
    }
    return null;
  }
}

describe('playerService — profile refresh on re-registration', () => {
  it('updates the existing player name and avatar for the same authenticated user', async () => {
    const authUserId = randomUUID();

    const first = await registerPlayer({
      playerName: 'Hahahaa',
      avatarId: 'maya',
      authUserId,
    });

    expect(first.player.playerName).toBe('Hahahaa');
    expect(first.player.avatarId).toBe('maya');

    const second = await registerPlayer({
      playerName: 'Night Owl',
      avatarId: 'leo',
      authUserId,
    });

    expect(second.player.id).toBe(first.player.id);
    expect(second.player.playerName).toBe('Night Owl');
    expect(second.player.normalizedName).toBe('night owl');
    expect(second.player.avatarId).toBe('leo');
    expect(second.player.createdAt).toBe(first.player.createdAt);
    expect(second.player.updatedAt).toBeGreaterThanOrEqual(first.player.updatedAt);

    const { session } = await createSession(second.player.id, authUserId);
    expect(session.playerName).toBe('Night Owl');
    expect(session.avatarId).toBe('leo');
  });

  it('falls back to a schema-safe avatar when the database has not applied the expanded roster', async () => {
    const repository = new AvatarConstrainedRepository(['leo', 'maya', 'zane', 'aria']);
    const authUserId = randomUUID();

    const first = await registerPlayer(
      { playerName: 'Hahahaa', avatarId: 'maya', authUserId },
      repository,
    );
    expect(first.player.avatarId).toBe('maya');

    const renamed = await registerPlayer(
      { playerName: 'Night Owl', avatarId: 'elias', authUserId },
      repository,
    );

    expect(renamed.player.id).toBe(first.player.id);
    expect(renamed.player.playerName).toBe('Night Owl');
    expect(renamed.player.avatarId).toBe('maya');
    expect(renamed.avatarFallback).toEqual({ requested: 'elias', applied: 'maya' });
  });
});
