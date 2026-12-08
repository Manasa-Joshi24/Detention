import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSession, registerPlayer } from '../src/services';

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
});
