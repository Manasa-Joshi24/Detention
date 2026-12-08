import type {
  FinalGameResult,
  LeaderboardEntry,
  LevelId,
  LevelResultRecord,
  PlayerRecord,
  RankedLeaderboardEntry,
  StoredGameSessionRecord,
} from '../types';

export interface PlayerRepository {
  create(player: PlayerRecord): Promise<PlayerRecord>;
  update(player: PlayerRecord): Promise<PlayerRecord | null>;
  findById(id: string): Promise<PlayerRecord | null>;
  findByAuthUserId(authUserId: string): Promise<PlayerRecord | null>;
  findByNickname(nickname: string): Promise<PlayerRecord | null>;
}

export type GameSessionUpdater =
  | Partial<StoredGameSessionRecord>
  | ((current: StoredGameSessionRecord) => StoredGameSessionRecord);

export interface AtomicLevelCompletionInput {
  sessionId: string;
  levelId: LevelId;
  score: number;
  attempts: number;
  penalties: number;
  durationSeconds?: number;
  actionHistory?: unknown[];
  metadata?: Record<string, unknown>;
}

export interface GameSessionRepository {
  create(session: StoredGameSessionRecord): Promise<StoredGameSessionRecord>;
  findById(sessionId: string): Promise<StoredGameSessionRecord | null>;
  update(
    sessionId: string,
    updater: GameSessionUpdater
  ): Promise<StoredGameSessionRecord | null>;
  recordLevelCompletionAtomic?(
    input: AtomicLevelCompletionInput
  ): Promise<StoredGameSessionRecord>;
  finalize(
    sessionId: string,
    finalResult: FinalGameResult,
    completedAt: number
  ): Promise<StoredGameSessionRecord | null>;
}

export interface LevelResultRepository {
  saveResult(
    sessionId: string,
    result: LevelResultRecord
  ): Promise<LevelResultRecord>;
  findBySessionId(sessionId: string): Promise<LevelResultRecord[]>;
  findBySessionAndLevel(
    sessionId: string,
    levelId: LevelId
  ): Promise<LevelResultRecord | null>;
}

export interface LeaderboardRepository {
  saveCompletedEntry(entry: LeaderboardEntry): Promise<LeaderboardEntry>;
  getTopEntries(limit?: number): Promise<RankedLeaderboardEntry[]>;
  getPlayerBest(playerId: string): Promise<RankedLeaderboardEntry | null>;
  getPlayerRank(playerId: string, sessionId?: string): Promise<number | null>;
}
