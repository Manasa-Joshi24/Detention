import {
  buildLeaderboardSnapshot,
  deduplicateBySessionId,
  validateLeaderboardEntry,
} from '@/engine';
import type { LeaderboardEntry, LeaderboardSnapshot } from '@/types';
import { readStorageJson, writeStorageJson } from './storage';

export const LEADERBOARD_STORAGE_KEY = 'detention_midnight_leaderboard_v1';
export const GAME_VERSION = '1.2.0-classroom';

/**
 * Repository contract for leaderboard persistence & ranking.
 * Future Phase 7 integration will swap LocalLeaderboardRepository with an
 * HttpLeaderboardRepository calling Node.js/Express REST endpoints:
 * - POST /api/sessions/:sessionId/finalize
 * - GET  /api/leaderboard?limit=50
 * - GET  /api/leaderboard/me
 */
export interface LeaderboardRepository {
  saveCompletedGame(entry: unknown): LeaderboardEntry[];
  getLeaderboard(currentPlayerId?: string | null, limit?: number): LeaderboardSnapshot;
  getPlayerRank(playerId: string): number | null;
  getPlayerBestScore(playerId: string): LeaderboardEntry | null;
  getAllCompletedSessions(): LeaderboardEntry[];
}

export class LocalLeaderboardRepository implements LeaderboardRepository {
  getAllCompletedSessions(): LeaderboardEntry[] {
    const raw = readStorageJson<unknown>(LEADERBOARD_STORAGE_KEY, []);
    if (!Array.isArray(raw)) {
      return [];
    }
    const valid: LeaderboardEntry[] = [];
    for (const item of raw) {
      const parsed = validateLeaderboardEntry(item);
      if (parsed) {
        valid.push(parsed);
      }
    }
    return deduplicateBySessionId(valid);
  }

  saveCompletedGame(entry: unknown): LeaderboardEntry[] {
    const validated = validateLeaderboardEntry(entry);
    const existing = this.getAllCompletedSessions();

    if (!validated) {
      return existing;
    }

    if (existing.some((item) => item.sessionId === validated.sessionId)) {
      return existing;
    }

    const updated = [...existing, validated];
    writeStorageJson(LEADERBOARD_STORAGE_KEY, updated);
    return updated;
  }

  getLeaderboard(
    currentPlayerId?: string | null,
    limit = 50,
  ): LeaderboardSnapshot {
    const allSessions = this.getAllCompletedSessions();
    return buildLeaderboardSnapshot(allSessions, currentPlayerId, limit);
  }

  getPlayerRank(playerId: string): number | null {
    const snapshot = this.getLeaderboard(playerId, 50);
    return snapshot.currentPlayerRank;
  }

  getPlayerBestScore(playerId: string): LeaderboardEntry | null {
    const snapshot = this.getLeaderboard(playerId, 50);
    return snapshot.currentPlayerEntry;
  }
}

export const leaderboardService: LeaderboardRepository =
  new LocalLeaderboardRepository();
