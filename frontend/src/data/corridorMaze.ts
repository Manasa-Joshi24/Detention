import { CorridorTileType, type CorridorMazeConfig } from '@/types';

const E = CorridorTileType.EMPTY;
const W = CorridorTileType.WALL;
const S = CorridorTileType.START;
const T = CorridorTileType.TRAP;
const K = CorridorTileType.KEY;
const M = CorridorTileType.MONSTER;
const X = CorridorTileType.EXIT;

export const CORRIDOR_MAZE_ID = 'oakridge-forbidden-corridor-v1';
export const CORRIDOR_MAX_SCORE = 100;
export const CORRIDOR_EXTRA_MOVE_PENALTY = 2;
export const CORRIDOR_TRAP_PENALTY = 5;
export const CORRIDOR_FAIL_PENALTY = 10;

/**
 * Authoritative 7x7 Corridor Maze matching docs/detailed-design.md Section 6:
 * - Start: [0,0]
 * - Security Key: [4,1]
 * - Trap: [2,5]
 * - Sleeping Monster: [4,6]
 * - Exit Door: [6,6]
 * - Shifting Wall (optional toggle every 4 moves): [0,4]
 */
export const CORRIDOR_MAZE_CONFIG: CorridorMazeConfig = {
  id: CORRIDOR_MAZE_ID,
  rows: 7,
  cols: 7,
  maxEnergy: 24,
  maxSafeNoise: 5,
  noiseFailureThreshold: 6,
  trapExtraEnergyCost: 3,
  trapNoiseGain: 3,
  monsterProximityNoiseGain: 2,
  changingWallCoord: { row: 0, col: 4 },
  changingWallToggleInterval: 4,
  grid: [
    [S, E, W, E, E, E, W],
    [W, E, W, E, W, E, E],
    [E, E, E, E, W, T, E],
    [E, W, W, E, E, E, E],
    [E, K, E, W, W, E, M],
    [E, W, E, E, E, E, W],
    [E, E, E, W, E, E, X],
  ],
};

export const CORRIDOR_NARRATIVE = {
  storyline:
    "You escaped the ghost's library, but something is sleeping in the corridor. The floorboards creak, and dangerous traps block your path. Find the laboratory security key and move quietly.",
  objective:
    'Collect the security key and reach the laboratory without waking the monster.',
} as const;

export const MISSING_CORRIDOR_IMAGE_ASSETS = [
  '/images/level3-corridor.webp',
] as const;
