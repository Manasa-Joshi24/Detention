import { env } from '../config';
import { leaderboardRepository } from '../repositories';
import type { LeaderboardQuery, LeaderboardResponse } from '../types';

export async function getLeaderboard(
  query: LeaderboardQuery = {},
): Promise<LeaderboardResponse> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(query.limit ?? 50)));

  const [topEntries, allRanked, currentPlayerEntry, currentPlayerRank] =
    await Promise.all([
      leaderboardRepository.getTopEntries(safeLimit),
      leaderboardRepository.getTopEntries(Number.MAX_SAFE_INTEGER),
      query.playerId
        ? leaderboardRepository.getPlayerBest(query.playerId)
        : Promise.resolve(null),
      query.playerId
        ? leaderboardRepository.getPlayerRank(query.playerId, query.sessionId)
        : Promise.resolve(null),
    ]);

  return {
    topEntries,
    totalPlayers: allRanked.length,
    currentPlayerRank,
    currentPlayerEntry,
    gameVersion: env.GAME_VERSION,
    generatedAt: Date.now(),
  };
}
