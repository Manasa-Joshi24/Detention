import { clampScore } from '../utils';
import type { LevelEvaluationResult } from './classroom';

export type CorridorDirection = 'up' | 'down' | 'left' | 'right';

export enum CorridorTileType {
  EMPTY = 0,
  WALL = 1,
  START = 2,
  TRAP = 3,
  KEY = 4,
  MONSTER = 5,
  EXIT = 6,
}

const E = CorridorTileType.EMPTY;
const W = CorridorTileType.WALL;
const S = CorridorTileType.START;
const T = CorridorTileType.TRAP;
const K = CorridorTileType.KEY;
const M = CorridorTileType.MONSTER;
const X = CorridorTileType.EXIT;

export const CORRIDOR_ROWS = 7;
export const CORRIDOR_COLS = 7;
export const CORRIDOR_MAX_ENERGY = 24;
export const CORRIDOR_NOISE_FAILURE_THRESHOLD = 6;
export const CORRIDOR_TRAP_EXTRA_ENERGY = 3;
export const CORRIDOR_TRAP_NOISE = 3;
export const CORRIDOR_MONSTER_ADJACENT_NOISE = 2;
export const CORRIDOR_MINIMUM_SAFE_MOVES = 14;
export const CORRIDOR_MAX_SCORE = 100;
export const CORRIDOR_EXTRA_MOVE_PENALTY = 2;
export const CORRIDOR_TRAP_PENALTY = 5;
export const CORRIDOR_FAIL_PENALTY = 10;

const CHANGING_WALL_COORD = { row: 0, col: 4 };
const CHANGING_WALL_INTERVAL = 4;

const CORRIDOR_GRID: readonly (readonly CorridorTileType[])[] = [
  [S, E, W, E, E, E, W],
  [W, E, W, E, W, E, E],
  [E, E, E, E, W, T, E],
  [E, W, W, E, E, E, E],
  [E, K, E, W, W, E, M],
  [E, W, E, E, E, E, W],
  [E, E, E, W, E, E, X],
];

const MONSTER_COORD = { row: 4, col: 6 };

const DELTAS: Record<CorridorDirection, { row: number; col: number }> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

export interface CorridorCompletionPayload {
  moves: CorridorDirection[];
  failedAttempts?: number;
  includeChangingWall?: boolean;
  durationSeconds?: number;
}

function isChangingWallClosed(movesAfterStep: number, includeChangingWall: boolean): boolean {
  if (!includeChangingWall) {
    return false;
  }
  return Math.floor(movesAfterStep / CHANGING_WALL_INTERVAL) % 2 === 1;
}

export function evaluateCorridorMvp(
  payload: CorridorCompletionPayload,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  const includeChangingWall = payload.includeChangingWall ?? true;
  let row = 0;
  let col = 0;
  let energy = CORRIDOR_MAX_ENERGY;
  let noise = 0;
  let movesUsed = 0;
  let trapsTriggered = 0;
  let securityKeyCollected = false;
  let reachedExit = false;

  for (let i = 0; i < payload.moves.length; i += 1) {
    const dir = payload.moves[i];
    const delta = DELTAS[dir];
    const nextRow = row + delta.row;
    const nextCol = col + delta.col;

    if (
      nextRow < 0 ||
      nextRow >= CORRIDOR_ROWS ||
      nextCol < 0 ||
      nextCol >= CORRIDOR_COLS
    ) {
      return {
        ok: false,
        message: `Move ${i + 1} (${dir}) goes out of maze bounds.`,
      };
    }

    const tile = CORRIDOR_GRID[nextRow][nextCol];
    const isDynamicWall =
      nextRow === CHANGING_WALL_COORD.row &&
      nextCol === CHANGING_WALL_COORD.col &&
      isChangingWallClosed(movesUsed, includeChangingWall);

    if (tile === CorridorTileType.WALL || isDynamicWall) {
      return {
        ok: false,
        message: `Move ${i + 1} (${dir}) hits a wall at [${nextRow}, ${nextCol}].`,
      };
    }

    row = nextRow;
    col = nextCol;
    movesUsed += 1;
    energy -= 1;

    if (tile === CorridorTileType.MONSTER) {
      return {
        ok: false,
        message: `Move ${i + 1} (${dir}) collides with the sleeping monster.`,
      };
    }

    if (tile === CorridorTileType.TRAP) {
      trapsTriggered += 1;
      energy -= CORRIDOR_TRAP_EXTRA_ENERGY;
      noise += CORRIDOR_TRAP_NOISE;
    }

    const distToMonster =
      Math.abs(row - MONSTER_COORD.row) + Math.abs(col - MONSTER_COORD.col);
    if (distToMonster === 1) {
      noise += CORRIDOR_MONSTER_ADJACENT_NOISE;
    }

    if (noise >= CORRIDOR_NOISE_FAILURE_THRESHOLD) {
      return {
        ok: false,
        message: `Noise reached ${noise} (>= ${CORRIDOR_NOISE_FAILURE_THRESHOLD}) on move ${i + 1}, waking the monster.`,
      };
    }

    if (tile === CorridorTileType.KEY) {
      securityKeyCollected = true;
    }

    if (tile === CorridorTileType.EXIT) {
      if (!securityKeyCollected) {
        return {
          ok: false,
          message: `Reached exit at [${row}, ${col}] on move ${i + 1} without collecting the security key.`,
        };
      }
      if (energy < 0) {
        return {
          ok: false,
          message: 'Energy exhausted before reaching the exit.',
        };
      }
      reachedExit = true;
      if (i < payload.moves.length - 1) {
        return {
          ok: false,
          message: 'Extra moves submitted after reaching the corridor exit.',
        };
      }
      break;
    }

    if (energy <= 0) {
      return {
        ok: false,
        message: `Energy depleted on move ${i + 1} before reaching the exit.`,
      };
    }
  }

  if (!reachedExit) {
    return {
      ok: false,
      message: 'Corridor move sequence did not reach the exit [6, 6].',
    };
  }

  const failedAttempts = Math.max(0, Math.floor(payload.failedAttempts ?? 0));
  const extraMoves = Math.max(0, movesUsed - CORRIDOR_MINIMUM_SAFE_MOVES);
  const penalties =
    extraMoves * CORRIDOR_EXTRA_MOVE_PENALTY +
    trapsTriggered * CORRIDOR_TRAP_PENALTY +
    failedAttempts * CORRIDOR_FAIL_PENALTY;
  const score = clampScore(CORRIDOR_MAX_SCORE - penalties, CORRIDOR_MAX_SCORE);

  return {
    ok: true,
    result: {
      score,
      attempts: 1 + failedAttempts,
      penalties,
      metadata: {
        movesUsed,
        trapsTriggered,
        failedAttempts,
        remainingEnergy: energy,
        noiseLevel: noise,
        securityKeyCollected,
      },
    },
  };
}
