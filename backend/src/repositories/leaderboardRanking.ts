import type { LeaderboardEntry, LeaderboardSnapshot, RankedLeaderboardEntry } from '../types';

export function rankCompletedEscapes(
  entries: LeaderboardEntry[],
  limit: number,
  offset: number,
  playerId?: string,
): LeaderboardSnapshot {
  const ordered = [...entries].sort((a, b) =>
    b.totalScore - a.totalScore ||
    a.durationSeconds - b.durationSeconds ||
    a.completedAt - b.completedAt ||
    a.sessionId.localeCompare(b.sessionId),
  );
  const best = new Map<string, RankedLeaderboardEntry>();
  for (const entry of ordered) {
    if (!best.has(entry.playerId)) best.set(entry.playerId, { ...entry, rank: best.size + 1 });
  }

  const currentPlayerEntry = playerId ? best.get(playerId) ?? null : null;
  const topEntries = Array.from(best.values()).slice(offset, offset + limit).map(entry =>
    entry === currentPlayerEntry ? entry : { ...entry, playerId: '', sessionId: '' },
  );

  return { topEntries, totalPlayers: best.size, currentPlayerEntry, currentPlayerRank: currentPlayerEntry?.rank ?? null };
}
