import { env, shouldUseSupabase } from '../config';
import { gameSessionRepository, leaderboardRepository, playerRepository } from '../repositories';
import type { LeaderboardQuery, LeaderboardResponse } from '../types';

const dayMs = 24 * 60 * 60 * 1000;
const istOffsetMs = (5 * 60 + 30) * 60 * 1000;

export async function getLeaderboard(
  query: LeaderboardQuery = {},
  authUserId?: string,
): Promise<LeaderboardResponse> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(query.limit ?? 50)));
  const generatedAt = Date.now();
  const start = Math.floor((generatedAt + istOffsetMs) / dayMs) * dayMs - istOffsetMs;
  const window = query.period === 'all-time' ? undefined : { start, end: start + dayMs };

  let rankedPlayerId;
  if (query.playerId && (authUserId || !shouldUseSupabase())) {
    if (query.sessionId) {
      const session = await gameSessionRepository.findById(query.sessionId);
      if (session?.playerId === query.playerId && (!authUserId || session.authUserId === authUserId)) {
        rankedPlayerId = session.playerId;
      }
    } else {
      const player = await playerRepository.findById(query.playerId);
      if (player && (!authUserId || player.authUserId === authUserId)) {
        rankedPlayerId = player.id;
      }
    }
  }
  const page = await leaderboardRepository.getPage(safeLimit, query.offset ?? 0, rankedPlayerId, window);
  return {
    ...page,
    gameVersion: env.GAME_VERSION,
    generatedAt,
  };
}
