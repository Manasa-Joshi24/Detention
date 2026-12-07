import type {
  GameStatus,
  InventoryItemId,
  LevelId,
  LevelResultRecord,
  LevelScores,
} from './game';
import type { AvatarId } from './player';

export interface FinalGameResult {
  sessionId: string;
  playerId: string;
  playerName: string;
  avatarId: AvatarId;
  levelScores: LevelScores;
  totalScore: number;
  durationSeconds: number;
  startedAt: number;
  completedAt: number;
  achievementId: string;
  achievementTitle: string;
  gameVersion: string;
}

export interface ChallengeSeeds {
  sessionSeed: string;
  library: string;
}

export interface GameSessionRecord {
  sessionId: string;
  playerId: string;
  authUserId?: string | null;
  playerName: string;
  avatarId: AvatarId;
  status: GameStatus;
  currentLevel: LevelId;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  levelScores: LevelScores;
  levelResults: Partial<Record<LevelId, LevelResultRecord>>;
  totalScore: number;
  inventory: InventoryItemId[];
  mainGateUnlocked: boolean;
  challengeSeeds: ChallengeSeeds;
  startedAt: number;
  completedAt: number | null;
  finalResult: FinalGameResult | null;
  revision: number;
  gameVersion: string;
}

export interface StoredGameSessionRecord extends GameSessionRecord {
  sessionTokenHash: string;
}

export interface CreateSessionRequest {
  playerId: string;
}

export interface CreateSessionResponse {
  session: GameSessionRecord;
  sessionToken: string;
}

export interface GetSessionResponse {
  session: GameSessionRecord;
}

export interface FinalizeSessionRequest {
  idempotencyKey?: string;
}

export interface FinalizeSessionResponse {
  session: GameSessionRecord;
  result: FinalGameResult;
  alreadyFinalized: boolean;
}
