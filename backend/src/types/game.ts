export type LevelId = 1 | 2 | 3 | 4;

export type InventoryItemId = 'classroom_key' | 'library_pass' | 'security_key';

export type GameStatus = 'idle' | 'in_progress' | 'completed' | 'abandoned';

export type LevelScores = Record<LevelId, number>;

export interface LevelResultRecord {
  levelId: LevelId;
  score: number;
  completed: boolean;
  completedAt: number | null;
  attempts: number;
  penalties: number;
  durationSeconds?: number;
  metadata?: Record<string, unknown>;
}

export interface SubmitLevelResultRequest {
  levelId: LevelId;
  score: number;
  durationSeconds?: number;
  attempts?: number;
  penalties?: number;
  metadata?: Record<string, unknown>;
  idempotencyKey?: string;
}

export interface SubmitLevelResultResponse {
  sessionId: string;
  levelResult: LevelResultRecord;
  levelScores: LevelScores;
  totalScore: number;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  inventory: InventoryItemId[];
  currentLevel: LevelId;
  mainGateUnlocked: boolean;
  revision: number;
}
