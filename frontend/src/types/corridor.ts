export enum CorridorTileType {
  EMPTY = 'EMPTY',
  WALL = 'WALL',
  START = 'START',
  TRAP = 'TRAP',
  KEY = 'KEY',
  MONSTER = 'MONSTER',
  EXIT = 'EXIT',
}

export type CorridorDirection = 'up' | 'down' | 'left' | 'right';

export type CorridorChallengeState =
  | 'INTRODUCTION'
  | 'ACTIVE'
  | 'PAUSED'
  | 'FAILED'
  | 'LEVEL_COMPLETE';

export type CorridorAttemptStatus = 'active' | 'failed' | 'completed';

export type CorridorFailureReason =
  | 'energy_exhausted'
  | 'monster_awakened'
  | 'monster_collision'
  | null;

export type CorridorEventType =
  | 'enter_corridor'
  | 'begin_challenge'
  | 'move'
  | 'invalid_move'
  | 'trap_triggered'
  | 'monster_proximity_noise'
  | 'key_collected'
  | 'changing_wall_toggled'
  | 'attempt_failed'
  | 'attempt_retried'
  | 'voluntary_restart'
  | 'level_completed';

export interface CorridorCoord {
  row: number;
  col: number;
}

export interface CorridorMazeConfig {
  id: string;
  rows: number;
  cols: number;
  maxEnergy: number;
  maxSafeNoise: number;
  noiseFailureThreshold: number;
  trapExtraEnergyCost: number;
  trapNoiseGain: number;
  monsterProximityNoiseGain: number;
  changingWallCoord: CorridorCoord | null;
  changingWallToggleInterval: number;
  grid: readonly (readonly CorridorTileType[])[];
}

export interface CorridorSolution {
  valid: boolean;
  validationErrors: string[];
  solvable: boolean;
  minimumSafeMoves: number;
  shortestPath: CorridorDirection[];
  remainingEnergy: number;
  finalNoise: number;
}

export interface CorridorActionLogEntry {
  type: CorridorEventType;
  attemptId: string | null;
  timestamp: number;
  row: number;
  col: number;
  detail: string;
  energyDelta?: number;
  noiseDelta?: number;
  penalty?: number;
}

export interface CorridorState {
  mazeId: string;
  startedAt: number | null;
  completedAt: number | null;
  introViewed: boolean;
  challengeState: CorridorChallengeState;
  attemptStatus: CorridorAttemptStatus;
  attemptCounter: number;
  attemptId: string | null;
  playerRow: number;
  playerCol: number;
  energy: number;
  noise: number;
  moves: number;
  invalidMoves: number;
  trapEncounters: number;
  attemptTrapEncounters: number;
  failedAttempts: number;
  penalizedAttemptId: string | null;
  hasKey: boolean;
  monsterAwakened: boolean;
  changingWallClosed: boolean;
  failureReason: CorridorFailureReason;
  winningMoves: number | null;
  winningEnergyRemaining: number | null;
  completed: boolean;
  attemptMoveHistory?: CorridorDirection[];
  actionHistory: CorridorActionLogEntry[];
}

export type CorridorFeedbackKind = 'success' | 'error' | 'warning' | 'info';

export interface CorridorActionResult {
  ok: boolean;
  state: CorridorState;
  message: string;
  feedbackKind: CorridorFeedbackKind;
  trapTriggered?: boolean;
  keyCollectedNow?: boolean;
  monsterNearby?: boolean;
  failedNow?: boolean;
  newlyCompleted?: boolean;
  finalScore?: number;
}
