import {
  type LabCoord,
  type LabMirrorDefinition,
  type LabPuzzleConfig,
  LabTileType,
  LaserDirection,
  MirrorOrientation,
} from '@/types';

const _ = LabTileType.EMPTY;
const E = LabTileType.EMITTER;
const M = LabTileType.MIRROR;
const O = LabTileType.OBSTACLE;
const T = LabTileType.TARGET;

export const LAB_PUZZLE_ID = 'oakridge-science-lab-v1';
export const LAB_MAX_SCORE = 100;
export const LAB_MAX_ROTATIONS = 8;
export const LAB_EXCESS_ROTATION_PENALTY = 5;
export const LAB_FAIL_PENALTY = 10;

export const LAB_OBSTACLES: readonly LabCoord[] = [
  { row: 1, col: 1 },
  { row: 1, col: 3 },
  { row: 2, col: 3 },
  { row: 3, col: 1 },
  { row: 4, col: 2 },
];

export const LAB_MIRRORS: readonly LabMirrorDefinition[] = [
  {
    id: 'M1',
    row: 2,
    col: 2,
    initialOrientation: MirrorOrientation.BACK_SLASH,
    label: 'Mirror M1 (Center)',
  },
  {
    id: 'M2',
    row: 0,
    col: 2,
    initialOrientation: MirrorOrientation.BACK_SLASH,
    label: 'Mirror M2 (Top Center)',
  },
  {
    id: 'M3',
    row: 0,
    col: 4,
    initialOrientation: MirrorOrientation.FORWARD_SLASH,
    label: 'Mirror M3 (Top Right)',
  },
];

/**
 * Authoritative 5x5 Laser Board matching docs/detailed-design.md Section 7:
 *       c0 c1 c2 c3 c4
 * r0    .  .  M2 .  M3
 * r1    .  #  .  #  .
 * r2    E  .  M1 #  .
 * r3    .  #  .  .  .
 * r4    .  .  #  .  T
 */
export const LAB_PUZZLE_CONFIG: LabPuzzleConfig = {
  id: LAB_PUZZLE_ID,
  rows: 5,
  cols: 5,
  maxRotations: LAB_MAX_ROTATIONS,
  emitter: { row: 2, col: 0 },
  emitterDirection: LaserDirection.RIGHT,
  target: { row: 4, col: 4 },
  obstacles: LAB_OBSTACLES,
  mirrors: LAB_MIRRORS,
  grid: [
    [_, _, M, _, M],
    [_, O, _, O, _],
    [E, _, M, O, _],
    [_, O, _, _, _],
    [_, _, O, _, T],
  ],
};

export const LAB_NARRATIVE = {
  storyline:
    "You survived the forbidden corridor and found the security key. But the school's main exit is protected by an ancient laser security system. Redirect the beam to its activation sensor before the school traps you forever.",
  objective:
    'Rotate the mirrors to activate the security sensor and unlock the main school gate.',
} as const;

export const MISSING_LAB_IMAGE_ASSETS = [
  '/images/level4-sciencelab.webp',
] as const;
