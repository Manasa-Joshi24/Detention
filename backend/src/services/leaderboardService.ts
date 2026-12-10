import { env, shouldUseSupabase } from '../config';
import { gameSessionRepository, leaderboardRepository, playerRepository } from '../repositories';
import type { LeaderboardQuery, LeaderboardResponse } from '../types';

export async function getLeaderboard(
  query: LeaderboardQuery = {},
  authUserId?: string,
): Promise<LeaderboardResponse> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(query.limit ?? 50)));

  let identity;
  if (query.playerId && (authUserId || !shouldUseSupabase())) {
    if (query.sessionId) {
      const session = await gameSessionRepository.findById(query.sessionId);
      if (session?.playerId === query.playerId && (!authUserId || session.authUserId === authUserId)) {
        identity = { playerId: session.playerId, playerName: session.playerName };
      }
    } else {
      const player = await playerRepository.findById(query.playerId);
      if (player && (!authUserId || player.authUserId === authUserId)) {
        identity = { playerId: player.id, playerName: player.playerName };
      }
    }
  }
  const page = await leaderboardRepository.getPage(safeLimit, query.offset ?? 0, identity);
  return {
    ...page,
    gameVersion: env.GAME_VERSION,
    generatedAt: Date.now(),
  };
}
