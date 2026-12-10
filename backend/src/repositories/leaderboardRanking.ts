import type { LeaderboardEntry, LeaderboardSnapshot, RankedLeaderboardEntry } from '../types';

export type LeaderboardIdentity = Pick<LeaderboardEntry, 'playerId' | 'playerName'>;

function identityKey(identity: LeaderboardIdentity): string {
  // Older registrations reused an auth profile for different nicknames. Session
  // names are immutable snapshots, so preserve each verified historical identity.
  return JSON.stringify([identity.playerId, identity.playerName.trim().toLowerCase()]);
}

export function rankCompletedEscapes(
  entries: LeaderboardEntry[],
  limit: number,
  offset: number,
  identity?: LeaderboardIdentity,
): LeaderboardSnapshot {
  const ordered = [...entries].sort((a, b) =>
    b.totalScore - a.totalScore ||
    a.durationSeconds - b.durationSeconds ||
    a.completedAt - b.completedAt ||
    a.sessionId.localeCompare(b.sessionId),
  );
  const best = new Map<string, RankedLeaderboardEntry>();
  for (const entry of ordered) {
    const key = identityKey(entry);
    if (!best.has(key)) best.set(key, { ...entry, rank: best.size + 1 });
  }

  const currentPlayerEntry = identity ? best.get(identityKey(identity)) ?? null : null;
  const topEntries = Array.from(best.values()).slice(offset, offset + limit).map(entry =>
    entry === currentPlayerEntry ? entry : { ...entry, playerId: '', sessionId: '' },
  );

  return { topEntries, totalPlayers: best.size, currentPlayerEntry, currentPlayerRank: currentPlayerEntry?.rank ?? null };
}
