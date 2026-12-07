export enum LabTileType {
  EMPTY = 'EMPTY',
  EMITTER = 'EMITTER',
  MIRROR = 'MIRROR',
  OBSTACLE = 'OBSTACLE',
  TARGET = 'TARGET',
}

export enum MirrorOrientation {
  FORWARD_SLASH = 'FORWARD_SLASH',
  BACK_SLASH = 'BACK_SLASH',
}

export enum LaserDirection {
  UP = 'UP',
  DOWN = 'DOWN',
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export type LabMirrorId = 'M1' | 'M2' | 'M3';

export type MirrorOrientationsMap = Record<string, MirrorOrientation>;

export interface LabCoord {
  row: number;
  col: number;
}

export interface LabMirrorDefinition {
  id: LabMirrorId;
  row: number;
  col: number;
  initialOrientation: MirrorOrientation;
  label: string;
}

export interface LabPuzzleConfig {
  id: string;
  rows: number;
  cols: number;
  maxRotations: number;
  emitter: LabCoord;
  emitterDirection: LaserDirection;
  target: LabCoord;
  obstacles: readonly LabCoord[];
  mirrors: readonly LabMirrorDefinition[];
  grid: readonly (readonly LabTileType[])[];
}

export type LaserTerminationReason =
  | 'target'
  | 'obstacle'
  | 'boundary'
  | 'loop'
  | 'emitter';

export interface LaserPathPoint {
  row: number;
  col: number;
}

export interface LaserSimulationResult {
  path: LaserPathPoint[];
  boundaryExitPoint?: { x: number; y: number };
  targetReached: boolean;
  obstacleHit: boolean;
  boundaryExited: boolean;
  loopDetected: boolean;
  finalDirection: LaserDirection;
  terminationReason: LaserTerminationReason;
}

export interface LabSolverResult {
  valid: boolean;
  validationErrors: string[];
  initialSolved: boolean;
  solvable: boolean;
  minimumRotations: number;
  winningConfigurationsCount: number;
  withinRotationLimit: boolean;
}

export type LabChallengeState =
  | 'INTRODUCTION'
  | 'ACTIVE'
  | 'PAUSED'
  | 'FAILED'
  | 'LEVEL_COMPLETE';

export type LabAttemptStatus = 'active' | 'failed' | 'completed';

export type LabEventType =
  | 'enter_laboratory'
  | 'begin_challenge'
  | 'rotate_mirror'
  | 'non_mirror_click'
  | 'attempt_failed'
  | 'attempt_retried'
  | 'voluntary_restart'
  | 'level_completed';

export interface LabActionLogEntry {
  type: LabEventType;
  attemptId: string | null;
  timestamp: number;
  detail: string;
  mirrorId?: string;
  rotationsUsed?: number;
  penalty?: number;
}

export interface LaboratoryState {
  puzzleId: string;
  startedAt: number | null;
  completedAt: number | null;
  introViewed: boolean;
  challengeState: LabChallengeState;
  attemptStatus: LabAttemptStatus;
  attemptCounter: number;
  attemptId: string | null;
  mirrorOrientations: MirrorOrientationsMap;
  rotationsUsed: number;
  rotationsRemaining: number;
  failedAttempts: number;
  penalizedAttemptId: string | null;
  targetActivated: boolean;
  securityUnlocked: boolean;
  winningRotations: number | null;
  completed: boolean;
  attemptRotationHistory?: LabCoord[];
  actionHistory: LabActionLogEntry[];
}

export type LabFeedbackKind = 'success' | 'error' | 'warning' | 'info';

export interface LabActionResult {
  ok: boolean;
  state: LaboratoryState;
  simulation: LaserSimulationResult;
  message: string;
  feedbackKind: LabFeedbackKind;
  failedNow?: boolean;
  newlyCompleted?: boolean;
  finalScore?: number;
}
