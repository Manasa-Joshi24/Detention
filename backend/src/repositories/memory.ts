import type {
  FinalGameResult,
  LeaderboardEntry,
  LevelId,
  LevelResultRecord,
  PlayerRecord,
  RankedLeaderboardEntry,
  StoredGameSessionRecord,
} from '../types';
import type {
  GameSessionRepository,
  GameSessionUpdater,
  LeaderboardRepository,
  LevelResultRepository,
  PlayerRepository,
} from './interfaces';

function cloneRecord<T>(value: T): T {
  return structuredClone(value);
}

function normalizeNickname(nickname: string): string {
  return nickname.trim().toLowerCase();
}

function compareLeaderboardEntries(
  a: LeaderboardEntry,
  b: LeaderboardEntry
): number {
  if (b.totalScore !== a.totalScore) {
    return b.totalScore - a.totalScore;
  }
  if (a.durationSeconds !== b.durationSeconds) {
    return a.durationSeconds - b.durationSeconds;
  }
  if (a.completedAt !== b.completedAt) {
    return a.completedAt - b.completedAt;
  }
  return a.sessionId.localeCompare(b.sessionId);
}

export class InMemoryPlayerRepository implements PlayerRepository {
  private readonly playersById = new Map<string, PlayerRecord>();
  private readonly playerIdByNickname = new Map<string, string>();

  async create(player: PlayerRecord): Promise<PlayerRecord> {
    const record = cloneRecord(player);
    const normalized = normalizeNickname(record.normalizedName || record.playerName);
    record.normalizedName = normalized;

    this.playersById.set(record.id, record);
    this.playerIdByNickname.set(normalized, record.id);
    return cloneRecord(record);
  }

  async update(player: PlayerRecord): Promise<PlayerRecord | null> {
    const existing = this.playersById.get(player.id);
    if (!existing) {
      return null;
    }

    const normalized = normalizeNickname(player.normalizedName || player.playerName);
    const record = cloneRecord({
      ...existing,
      ...player,
      normalizedName: normalized,
    });

    if (existing.normalizedName !== normalized) {
      this.playerIdByNickname.delete(existing.normalizedName);
    }
    this.playersById.set(record.id, record);
    this.playerIdByNickname.set(normalized, record.id);
    return cloneRecord(record);
  }

  async findById(id: string): Promise<PlayerRecord | null> {
    const found = this.playersById.get(id);
    return found ? cloneRecord(found) : null;
  }

  async findByAuthUserId(authUserId: string): Promise<PlayerRecord | null> {
    for (const player of this.playersById.values()) {
      if (player.authUserId === authUserId) {
        return cloneRecord(player);
      }
    }
    return null;
  }

  async findByNickname(nickname: string): Promise<PlayerRecord | null> {
    const normalized = normalizeNickname(nickname);
    const playerId = this.playerIdByNickname.get(normalized);
    if (!playerId) {
      return null;
    }
    const found = this.playersById.get(playerId);
    return found ? cloneRecord(found) : null;
  }
}

export class InMemoryGameSessionRepository implements GameSessionRepository {
  private readonly sessions = new Map<string, StoredGameSessionRecord>();

  async create(session: StoredGameSessionRecord): Promise<StoredGameSessionRecord> {
    const record = cloneRecord(session);
    this.sessions.set(record.sessionId, record);
    return cloneRecord(record);
  }

  async findById(sessionId: string): Promise<StoredGameSessionRecord | null> {
    const found = this.sessions.get(sessionId);
    return found ? cloneRecord(found) : null;
  }

  async update(
    sessionId: string,
    updater: GameSessionUpdater
  ): Promise<StoredGameSessionRecord | null> {
    const current = this.sessions.get(sessionId);
    if (!current) {
      return null;
    }

    const currentCopy = cloneRecord(current);
    const updated =
      typeof updater === 'function'
        ? updater(currentCopy)
        : { ...currentCopy, ...cloneRecord(updater) };

    this.sessions.set(sessionId, cloneRecord(updated));
    return cloneRecord(updated);
  }

  async finalize(
    sessionId: string,
    finalResult: FinalGameResult,
    completedAt: number
  ): Promise<StoredGameSessionRecord | null> {
    const current = this.sessions.get(sessionId);
    if (!current) {
      return null;
    }

    const updated: StoredGameSessionRecord = {
      ...cloneRecord(current),
      status: 'completed',
      completedAt,
      finalResult: cloneRecord(finalResult),
      revision: current.revision + 1,
    };

    this.sessions.set(sessionId, updated);
    return cloneRecord(updated);
  }
}

export class InMemoryLevelResultRepository implements LevelResultRepository {
  private readonly resultsBySession = new Map<
    string,
    Map<LevelId, LevelResultRecord>
  >();

  async saveResult(
    sessionId: string,
    result: LevelResultRecord
  ): Promise<LevelResultRecord> {
    let sessionResults = this.resultsBySession.get(sessionId);
    if (!sessionResults) {
      sessionResults = new Map<LevelId, LevelResultRecord>();
      this.resultsBySession.set(sessionId, sessionResults);
    }

    const record = cloneRecord(result);
    sessionResults.set(record.levelId, record);
    return cloneRecord(record);
  }

  async findBySessionId(sessionId: string): Promise<LevelResultRecord[]> {
    const sessionResults = this.resultsBySession.get(sessionId);
    if (!sessionResults) {
      return [];
    }

    return Array.from(sessionResults.values())
      .sort((a, b) => a.levelId - b.levelId)
      .map((entry) => cloneRecord(entry));
  }

  async findBySessionAndLevel(
    sessionId: string,
    levelId: LevelId
  ): Promise<LevelResultRecord | null> {
    const sessionResults = this.resultsBySession.get(sessionId);
    const found = sessionResults?.get(levelId);
    return found ? cloneRecord(found) : null;
  }
}

export class InMemoryLeaderboardRepository implements LeaderboardRepository {
  private readonly entriesBySession = new Map<string, LeaderboardEntry>();

  private getRankedEntries(): RankedLeaderboardEntry[] {
    const bestByPlayer = new Map<string, LeaderboardEntry>();

    for (const entry of this.entriesBySession.values()) {
      const existing = bestByPlayer.get(entry.playerId);
      if (!existing || compareLeaderboardEntries(entry, existing) < 0) {
        bestByPlayer.set(entry.playerId, entry);
      }
    }

    return Array.from(bestByPlayer.values())
      .sort(compareLeaderboardEntries)
      .map((entry, index) => ({
        ...cloneRecord(entry),
        rank: index + 1,
      }));
  }

  async saveCompletedEntry(entry: LeaderboardEntry): Promise<LeaderboardEntry> {
    const record = cloneRecord(entry);
    this.entriesBySession.set(record.sessionId, record);
    return cloneRecord(record);
  }

  async getTopEntries(limit = 10): Promise<RankedLeaderboardEntry[]> {
    const ranked = this.getRankedEntries();
    return ranked.slice(0, Math.max(0, limit));
  }

  async getPlayerBest(
    playerId: string
  ): Promise<RankedLeaderboardEntry | null> {
    const ranked = this.getRankedEntries();
    return ranked.find((entry) => entry.playerId === playerId) ?? null;
  }

  async getPlayerRank(
    playerId: string,
    sessionId?: string
  ): Promise<number | null> {
    if (sessionId) {
      const allRanked = Array.from(this.entriesBySession.values())
        .sort(compareLeaderboardEntries)
        .map((entry, index) => ({
          ...entry,
          rank: index + 1,
        }));
      const match = allRanked.find(
        (entry) =>
          entry.playerId === playerId && entry.sessionId === sessionId
      );
      if (match) {
        return match.rank;
      }
    }

    const best = await this.getPlayerBest(playerId);
    return best ? best.rank : null;
  }
}
