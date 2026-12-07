import { clampScore } from '../utils';
import type { LevelEvaluationResult } from './classroom';

export enum LabTileType {
  EMPTY = 0,
  EMITTER = 1,
  MIRROR = 2,
  OBSTACLE = 3,
  TARGET = 4,
}

export enum LaserDirection {
  UP = 'up',
  DOWN = 'down',
  LEFT = 'left',
  RIGHT = 'right',
}

export type MirrorOrientation = '/' | '\\';

const _ = LabTileType.EMPTY;
const E = LabTileType.EMITTER;
const M = LabTileType.MIRROR;
const O = LabTileType.OBSTACLE;
const T = LabTileType.TARGET;

export const LAB_ROWS = 5;
export const LAB_COLS = 5;
export const LAB_MAX_ROTATIONS = 8;
export const LAB_MINIMUM_ROTATIONS = 3;
export const LAB_MAX_SCORE = 100;
export const LAB_EXCESS_ROTATION_PENALTY = 5;
export const LAB_FAIL_PENALTY = 10;

const LAB_GRID: readonly (readonly LabTileType[])[] = [
  [_, _, M, _, M],
  [_, O, _, O, _],
  [E, _, M, O, _],
  [_, O, _, _, _],
  [_, _, O, _, T],
];

const INITIAL_MIRRORS: Record<string, MirrorOrientation> = {
  '2,2': '\\',
  '0,2': '\\',
  '0,4': '/',
};

const DIRECTION_VECTORS: Record<LaserDirection, { row: number; col: number }> = {
  [LaserDirection.UP]: { row: -1, col: 0 },
  [LaserDirection.DOWN]: { row: 1, col: 0 },
  [LaserDirection.LEFT]: { row: 0, col: -1 },
  [LaserDirection.RIGHT]: { row: 0, col: 1 },
};

export interface LabRotationCoord {
  row: number;
  col: number;
}

export interface LaboratoryCompletionPayload {
  rotations?: LabRotationCoord[];
  mirrorStates?: Record<string, MirrorOrientation>;
  rotationsUsed?: number;
  failedAttempts?: number;
  durationSeconds?: number;
}

function reflectLaserDirection(
  incoming: LaserDirection,
  orientation: MirrorOrientation,
): LaserDirection {
  if (orientation === '/') {
    switch (incoming) {
      case LaserDirection.UP:
        return LaserDirection.RIGHT;
      case LaserDirection.RIGHT:
        return LaserDirection.UP;
      case LaserDirection.DOWN:
        return LaserDirection.LEFT;
      case LaserDirection.LEFT:
        return LaserDirection.DOWN;
    }
  }

  switch (incoming) {
    case LaserDirection.UP:
      return LaserDirection.LEFT;
    case LaserDirection.LEFT:
      return LaserDirection.UP;
    case LaserDirection.DOWN:
      return LaserDirection.RIGHT;
    case LaserDirection.RIGHT:
      return LaserDirection.DOWN;
  }
}

export function simulateLabLaser(
  orientations: Record<string, MirrorOrientation>,
): { hitTarget: boolean; stopReason: string } {
  let row = 2;
  let col = 0;
  let dir = LaserDirection.RIGHT;
  const visited = new Set<string>();
  const maxSteps = LAB_ROWS * LAB_COLS * 4 + 4;

  for (let step = 0; step < maxSteps; step += 1) {
    const vec = DIRECTION_VECTORS[dir];
    const nextRow = row + vec.row;
    const nextCol = col + vec.col;

    if (
      nextRow < 0 ||
      nextRow >= LAB_ROWS ||
      nextCol < 0 ||
      nextCol >= LAB_COLS
    ) {
      return { hitTarget: false, stopReason: 'boundary' };
    }

    const visitKey = `${nextRow},${nextCol},${dir}`;
    if (visited.has(visitKey)) {
      return { hitTarget: false, stopReason: 'cycle' };
    }
    visited.add(visitKey);

    row = nextRow;
    col = nextCol;
    const tile = LAB_GRID[row][col];

    if (tile === LabTileType.OBSTACLE) {
      return { hitTarget: false, stopReason: 'obstacle' };
    }
    if (tile === LabTileType.TARGET) {
      return { hitTarget: true, stopReason: 'target' };
    }
    if (tile === LabTileType.MIRROR) {
      const orientation = orientations[`${row},${col}`];
      if (!orientation) {
        return { hitTarget: false, stopReason: 'missing_mirror' };
      }
      dir = reflectLaserDirection(dir, orientation);
    }
  }

  return { hitTarget: false, stopReason: 'max_steps' };
}

export function evaluateLaboratoryMvp(
  payload: LaboratoryCompletionPayload,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  const orientations: Record<string, MirrorOrientation> = { ...INITIAL_MIRRORS };
  let rotationsUsed = 0;

  if (payload.rotations && payload.rotations.length > 0) {
    if (payload.rotations.length > LAB_MAX_ROTATIONS) {
      return {
        ok: false,
        message: `Laboratory rotations cannot exceed ${LAB_MAX_ROTATIONS} per attempt.`,
      };
    }
    for (const coord of payload.rotations) {
      const key = `${coord.row},${coord.col}`;
      const current = orientations[key];
      if (!current) {
        return {
          ok: false,
          message: `Invalid mirror coordinate [${coord.row}, ${coord.col}].`,
        };
      }
      orientations[key] = current === '/' ? '\\' : '/';
    }
    rotationsUsed = payload.rotations.length;
  } else if (payload.mirrorStates) {
    for (const key of Object.keys(INITIAL_MIRRORS)) {
      const val = payload.mirrorStates[key];
      if (val !== '/' && val !== '\\') {
        return {
          ok: false,
          message: `Missing or invalid orientation for mirror ${key}.`,
        };
      }
      orientations[key] = val;
    }

    const diffCount = Object.keys(INITIAL_MIRRORS).filter(
      (key) => orientations[key] !== INITIAL_MIRRORS[key],
    ).length;

    rotationsUsed = Math.max(diffCount, Math.floor(payload.rotationsUsed ?? diffCount));
    if (rotationsUsed > LAB_MAX_ROTATIONS) {
      return {
        ok: false,
        message: `Laboratory rotations cannot exceed ${LAB_MAX_ROTATIONS} per attempt.`,
      };
    }
  } else {
    return {
      ok: false,
      message: 'Laboratory submission must include rotations or mirrorStates.',
    };
  }

  const simulation = simulateLabLaser(orientations);
  if (!simulation.hitTarget) {
    return {
      ok: false,
      message: `Laser beam did not hit target [4, 4] (stopped by: ${simulation.stopReason}).`,
    };
  }

  const failedAttempts = Math.max(0, Math.floor(payload.failedAttempts ?? 0));
  const excessRotations = Math.max(0, rotationsUsed - LAB_MINIMUM_ROTATIONS);
  const penalties =
    excessRotations * LAB_EXCESS_ROTATION_PENALTY +
    failedAttempts * LAB_FAIL_PENALTY;
  const score = clampScore(LAB_MAX_SCORE - penalties, LAB_MAX_SCORE);

  return {
    ok: true,
    result: {
      score,
      attempts: 1 + failedAttempts,
      penalties,
      metadata: {
        rotationsUsed,
        failedAttempts,
        beamHitTarget: true,
        mirrorStates: orientations,
      },
    },
  };
}
