import {
  CORRIDOR_EXTRA_MOVE_PENALTY,
  CORRIDOR_FAIL_PENALTY,
  CORRIDOR_MAX_SCORE,
  CORRIDOR_MAZE_CONFIG,
  CORRIDOR_TRAP_PENALTY,
} from '@/data/corridorMaze';
import {
  type CorridorActionResult,
  type CorridorChallengeState,
  type CorridorCoord,
  type CorridorDirection,
  type CorridorFailureReason,
  type CorridorMazeConfig,
  type CorridorSolution,
  type CorridorState,
  CorridorTileType,
} from '@/types';

const DIRECTION_DELTAS: Record<CorridorDirection, CorridorCoord> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

const VALID_DIRECTIONS: readonly CorridorDirection[] = [
  'up',
  'down',
  'left',
  'right',
];

export function manhattanDistance(a: CorridorCoord, b: CorridorCoord): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

export function findTileCoordinates(
  config: CorridorMazeConfig,
  tileType: CorridorTileType,
): CorridorCoord[] {
  const coords: CorridorCoord[] = [];
  for (let r = 0; r < config.rows; r += 1) {
    for (let c = 0; c < config.cols; c += 1) {
      if (config.grid[r]?.[c] === tileType) {
        coords.push({ row: r, col: c });
      }
    }
  }
  return coords;
}

export function validateCorridorMazeConfig(
  config: CorridorMazeConfig,
): { valid: boolean; errors: string[]; start: CorridorCoord; key: CorridorCoord; monster: CorridorCoord; exit: CorridorCoord } {
  const errors: string[] = [];

  if (config.grid.length !== config.rows) {
    errors.push(`Expected ${config.rows} rows, found ${config.grid.length}.`);
  }
  for (let r = 0; r < config.grid.length; r += 1) {
    if (config.grid[r].length !== config.cols) {
      errors.push(`Row ${r} expected ${config.cols} cols, found ${config.grid[r].length}.`);
    }
  }

  const starts = findTileCoordinates(config, CorridorTileType.START);
  const keys = findTileCoordinates(config, CorridorTileType.KEY);
  const monsters = findTileCoordinates(config, CorridorTileType.MONSTER);
  const exits = findTileCoordinates(config, CorridorTileType.EXIT);
  const traps = findTileCoordinates(config, CorridorTileType.TRAP);

  if (starts.length !== 1) errors.push(`Expected 1 START tile, found ${starts.length}.`);
  if (keys.length < 1) errors.push('Expected at least 1 KEY tile.');
  if (monsters.length !== 1) errors.push(`Expected 1 MONSTER tile, found ${monsters.length}.`);
  if (exits.length !== 1) errors.push(`Expected 1 EXIT tile, found ${exits.length}.`);
  if (traps.length < 1) errors.push('Expected at least 1 TRAP tile.');

  if (config.changingWallCoord) {
    const cwTile =
      config.grid[config.changingWallCoord.row]?.[config.changingWallCoord.col];
    if (cwTile !== CorridorTileType.EMPTY) {
      errors.push('Changing wall coordinate must be placed on an EMPTY tile.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    start: starts[0] ?? { row: 0, col: 0 },
    key: keys[0] ?? { row: 4, col: 1 },
    monster: monsters[0] ?? { row: 4, col: 6 },
    exit: exits[0] ?? { row: 6, col: 6 },
  };
}

export function isChangingWallPhaseClosed(
  moves: number,
  config: CorridorMazeConfig,
): boolean {
  if (!config.changingWallCoord || config.changingWallToggleInterval <= 0) {
    return false;
  }
  const interval = config.changingWallToggleInterval;
  return Math.floor(Math.max(0, moves) / interval) % 2 === 1;
}

/**
 * Computes shortest valid safe route from START -> KEY -> EXIT under full game rules:
 * - Walls, monster, and closed changing wall are impassable (monster collision fails).
 * - Energy starts at config.maxEnergy; valid move costs 1, trap costs +3 extra.
 * - Noise starts at 0; trap adds +3, monster Manhattan adjacency (dist === 1) adds +2; >=6 fails.
 * - Exit requires hasKey and energy >= 0 on final winning move.
 */
export function solveCorridorMaze(
  config: CorridorMazeConfig = CORRIDOR_MAZE_CONFIG,
  options?: { allowTraps?: boolean; includeChangingWall?: boolean },
): CorridorSolution {
  const allowTraps = options?.allowTraps ?? false;
  const includeChangingWall = options?.includeChangingWall ?? true;
  const validation = validateCorridorMazeConfig(config);

  if (!validation.valid) {
    return {
      valid: false,
      validationErrors: validation.errors,
      solvable: false,
      minimumSafeMoves: 0,
      shortestPath: [],
      remainingEnergy: 0,
      finalNoise: 0,
    };
  }

  interface BfsNode {
    row: number;
    col: number;
    hasKey: boolean;
    energy: number;
    noise: number;
    moves: number;
    wallClosed: boolean;
    path: CorridorDirection[];
  }

  const startNode: BfsNode = {
    row: validation.start.row,
    col: validation.start.col,
    hasKey: false,
    energy: config.maxEnergy,
    noise: 0,
    moves: 0,
    wallClosed: false,
    path: [],
  };

  const queue: BfsNode[] = [startNode];
  const visited = new Set<string>([
    `${startNode.row},${startNode.col},0,${startNode.energy},0,0,0`,
  ]);

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];

    for (const dir of VALID_DIRECTIONS) {
      const delta = DIRECTION_DELTAS[dir];
      const nr = cur.row + delta.row;
      const nc = cur.col + delta.col;

      if (nr < 0 || nr >= config.rows || nc < 0 || nc >= config.cols) {
        continue;
      }

      const tile = config.grid[nr][nc];
      if (tile === CorridorTileType.WALL || tile === CorridorTileType.MONSTER) {
        continue;
      }

      if (
        includeChangingWall &&
        config.changingWallCoord &&
        nr === config.changingWallCoord.row &&
        nc === config.changingWallCoord.col &&
        cur.wallClosed
      ) {
        continue;
      }

      if (tile === CorridorTileType.TRAP && !allowTraps) {
        continue;
      }

      if (tile === CorridorTileType.EXIT && !cur.hasKey) {
        continue;
      }

      const nextMoves = cur.moves + 1;
      let nextEnergy = cur.energy - 1;
      let nextNoise = cur.noise;

      if (tile === CorridorTileType.TRAP) {
        nextEnergy -= config.trapExtraEnergyCost;
        nextNoise += config.trapNoiseGain;
      }

      if (manhattanDistance({ row: nr, col: nc }, validation.monster) === 1) {
        nextNoise += config.monsterProximityNoiseGain;
      }

      if (nextNoise >= config.noiseFailureThreshold || nextEnergy < 0) {
        continue;
      }

      const nextHasKey = cur.hasKey || tile === CorridorTileType.KEY;

      if (tile === CorridorTileType.EXIT && nextHasKey && nextEnergy >= 0) {
        return {
          valid: true,
          validationErrors: [],
          solvable: true,
          minimumSafeMoves: nextMoves,
          shortestPath: [...cur.path, dir],
          remainingEnergy: nextEnergy,
          finalNoise: nextNoise,
        };
      }

      if (nextEnergy <= 0) {
        continue;
      }

      const occupiedChangingWall =
        config.changingWallCoord !== null &&
        nr === config.changingWallCoord.row &&
        nc === config.changingWallCoord.col;

      const nextWallClosed =
        includeChangingWall &&
        !occupiedChangingWall &&
        isChangingWallPhaseClosed(nextMoves, config);

      const cyclePhase = includeChangingWall && config.changingWallToggleInterval > 0
        ? nextMoves % (config.changingWallToggleInterval * 2)
        : 0;

      const stateKey = `${nr},${nc},${nextHasKey ? 1 : 0},${nextEnergy},${nextNoise},${cyclePhase},${nextWallClosed ? 1 : 0}`;
      if (!visited.has(stateKey)) {
        visited.add(stateKey);
        queue.push({
          row: nr,
          col: nc,
          hasKey: nextHasKey,
          energy: nextEnergy,
          noise: nextNoise,
          moves: nextMoves,
          wallClosed: nextWallClosed,
          path: [...cur.path, dir],
        });
      }
    }
  }

  return {
    valid: true,
    validationErrors: [],
    solvable: false,
    minimumSafeMoves: 0,
    shortestPath: [],
    remainingEnergy: 0,
    finalNoise: 0,
  };
}

export const VERIFIED_CORRIDOR_SOLUTION: CorridorSolution = (() => {
  const safeSolution = solveCorridorMaze(CORRIDOR_MAZE_CONFIG, {
    allowTraps: false,
    includeChangingWall: true,
  });
  if (safeSolution.solvable) {
    return safeSolution;
  }
  return solveCorridorMaze(CORRIDOR_MAZE_CONFIG, {
    allowTraps: true,
    includeChangingWall: true,
  });
})();

export const CORRIDOR_MINIMUM_SAFE_MOVES: number =
  VERIFIED_CORRIDOR_SOLUTION.minimumSafeMoves;

export function calculateCorridorScore(
  moves: number,
  trapEncounters: number,
  failedAttempts: number,
  minimumSafeMoves: number = CORRIDOR_MINIMUM_SAFE_MOVES,
): number {
  const safeMoves =
    Number.isFinite(moves) && moves > 0 ? Math.floor(moves) : 0;
  const safeMin =
    Number.isFinite(minimumSafeMoves) && minimumSafeMoves > 0
      ? Math.floor(minimumSafeMoves)
      : CORRIDOR_MINIMUM_SAFE_MOVES;
  const safeTraps =
    Number.isFinite(trapEncounters) && trapEncounters > 0
      ? Math.floor(trapEncounters)
      : 0;
  const safeFails =
    Number.isFinite(failedAttempts) && failedAttempts > 0
      ? Math.floor(failedAttempts)
      : 0;

  const extraMoves = Math.max(0, safeMoves - safeMin);
  const rawScore =
    CORRIDOR_MAX_SCORE -
    extraMoves * CORRIDOR_EXTRA_MOVE_PENALTY -
    safeTraps * CORRIDOR_TRAP_PENALTY -
    safeFails * CORRIDOR_FAIL_PENALTY;

  return Math.max(0, Math.min(CORRIDOR_MAX_SCORE, Math.round(rawScore)));
}

function getStartPosition(config: CorridorMazeConfig = CORRIDOR_MAZE_CONFIG): CorridorCoord {
  const starts = findTileCoordinates(config, CorridorTileType.START);
  return starts[0] ?? { row: 0, col: 0 };
}

export function createInitialCorridorState(
  startedAt: number | null = null,
  config: CorridorMazeConfig = CORRIDOR_MAZE_CONFIG,
): CorridorState {
  const start = getStartPosition(config);
  return {
    mazeId: config.id,
    startedAt,
    completedAt: null,
    introViewed: false,
    challengeState: 'INTRODUCTION',
    attemptStatus: 'active',
    attemptCounter: 1,
    attemptId: 'cor_a1',
    playerRow: start.row,
    playerCol: start.col,
    energy: config.maxEnergy,
    noise: 0,
    moves: 0,
    invalidMoves: 0,
    trapEncounters: 0,
    attemptTrapEncounters: 0,
    failedAttempts: 0,
    penalizedAttemptId: null,
    hasKey: false,
    monsterAwakened: false,
    changingWallClosed: false,
    failureReason: null,
    winningMoves: null,
    winningEnergyRemaining: null,
    completed: false,
    attemptMoveHistory: [],
    actionHistory: [],
  };
}

export function normalizePersistedCorridorState(
  raw: unknown,
  config: CorridorMazeConfig = CORRIDOR_MAZE_CONFIG,
): CorridorState {
  const fallback = createInitialCorridorState(null, config);
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<CorridorState>;
  const start = getStartPosition(config);

  const playerRow =
    typeof candidate.playerRow === 'number' &&
    Number.isInteger(candidate.playerRow) &&
    candidate.playerRow >= 0 &&
    candidate.playerRow < config.rows
      ? candidate.playerRow
      : start.row;

  const playerCol =
    typeof candidate.playerCol === 'number' &&
    Number.isInteger(candidate.playerCol) &&
    candidate.playerCol >= 0 &&
    candidate.playerCol < config.cols
      ? candidate.playerCol
      : start.col;

  const energy =
    typeof candidate.energy === 'number' && Number.isFinite(candidate.energy)
      ? Math.max(0, Math.min(config.maxEnergy, Math.floor(candidate.energy)))
      : config.maxEnergy;

  const noise =
    typeof candidate.noise === 'number' && Number.isFinite(candidate.noise)
      ? Math.max(0, Math.floor(candidate.noise))
      : 0;

  const moves =
    typeof candidate.moves === 'number' && Number.isFinite(candidate.moves)
      ? Math.max(0, Math.floor(candidate.moves))
      : 0;

  const invalidMoves =
    typeof candidate.invalidMoves === 'number' &&
    Number.isFinite(candidate.invalidMoves)
      ? Math.max(0, Math.floor(candidate.invalidMoves))
      : 0;

  const trapEncounters =
    typeof candidate.trapEncounters === 'number' &&
    Number.isFinite(candidate.trapEncounters)
      ? Math.max(0, Math.floor(candidate.trapEncounters))
      : 0;

  const attemptTrapEncounters =
    typeof candidate.attemptTrapEncounters === 'number' &&
    Number.isFinite(candidate.attemptTrapEncounters)
      ? Math.max(0, Math.floor(candidate.attemptTrapEncounters))
      : 0;

  const failedAttempts =
    typeof candidate.failedAttempts === 'number' &&
    Number.isFinite(candidate.failedAttempts)
      ? Math.max(0, Math.floor(candidate.failedAttempts))
      : 0;

  const attemptCounter =
    typeof candidate.attemptCounter === 'number' &&
    Number.isFinite(candidate.attemptCounter) &&
    candidate.attemptCounter >= 1
      ? Math.floor(candidate.attemptCounter)
      : 1;

  const completed = Boolean(candidate.completed);
  const failureReason: CorridorFailureReason =
    candidate.failureReason === 'energy_exhausted' ||
    candidate.failureReason === 'monster_awakened' ||
    candidate.failureReason === 'monster_collision'
      ? candidate.failureReason
      : null;

  let attemptStatus =
    candidate.attemptStatus === 'active' ||
    candidate.attemptStatus === 'failed' ||
    candidate.attemptStatus === 'completed'
      ? candidate.attemptStatus
      : completed
        ? 'completed'
        : 'active';

  if (completed) {
    attemptStatus = 'completed';
  }

  let challengeState: CorridorChallengeState =
    candidate.challengeState === 'INTRODUCTION' ||
    candidate.challengeState === 'ACTIVE' ||
    candidate.challengeState === 'PAUSED' ||
    candidate.challengeState === 'FAILED' ||
    candidate.challengeState === 'LEVEL_COMPLETE'
      ? candidate.challengeState
      : candidate.introViewed
        ? 'ACTIVE'
        : 'INTRODUCTION';

  if (completed) {
    challengeState = 'LEVEL_COMPLETE';
  } else if (attemptStatus === 'failed') {
    challengeState = 'FAILED';
  } else if (challengeState === 'PAUSED') {
    challengeState = 'ACTIVE';
  }

  const startedAt =
    typeof candidate.startedAt === 'number' && Number.isFinite(candidate.startedAt)
      ? candidate.startedAt
      : null;

  const completedAt =
    completed &&
    typeof candidate.completedAt === 'number' &&
    Number.isFinite(candidate.completedAt)
      ? candidate.completedAt
      : null;

  const winningMoves =
    completed &&
    typeof candidate.winningMoves === 'number' &&
    Number.isFinite(candidate.winningMoves)
      ? Math.max(0, Math.floor(candidate.winningMoves))
      : null;

  const winningEnergyRemaining =
    completed &&
    typeof candidate.winningEnergyRemaining === 'number' &&
    Number.isFinite(candidate.winningEnergyRemaining)
      ? Math.max(0, Math.floor(candidate.winningEnergyRemaining))
      : null;

  return {
    mazeId: typeof candidate.mazeId === 'string' ? candidate.mazeId : config.id,
    startedAt,
    completedAt,
    introViewed: Boolean(candidate.introViewed),
    challengeState,
    attemptStatus,
    attemptCounter,
    attemptId:
      typeof candidate.attemptId === 'string'
        ? candidate.attemptId
        : `cor_a${attemptCounter}`,
    playerRow,
    playerCol,
    energy,
    noise,
    moves,
    invalidMoves,
    trapEncounters,
    attemptTrapEncounters,
    failedAttempts,
    penalizedAttemptId:
      typeof candidate.penalizedAttemptId === 'string'
        ? candidate.penalizedAttemptId
        : null,
    hasKey: Boolean(candidate.hasKey),
    monsterAwakened: Boolean(candidate.monsterAwakened),
    changingWallClosed: Boolean(candidate.changingWallClosed),
    failureReason,
    winningMoves,
    winningEnergyRemaining,
    completed,
    actionHistory: Array.isArray(candidate.actionHistory)
      ? candidate.actionHistory.slice(-100)
      : [],
  };
}

export function enterCorridorState(
  state: CorridorState,
  nowMs: number,
): CorridorState {
  if (state.startedAt !== null) {
    return state;
  }

  return {
    ...state,
    startedAt: nowMs,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'enter_corridor',
        attemptId: state.attemptId,
        timestamp: nowMs,
        row: state.playerRow,
        col: state.playerCol,
        detail: 'Entered Level 3: The Forbidden Corridor.',
      },
    ],
  };
}

export function beginCorridorChallenge(
  state: CorridorState,
  nowMs: number,
): CorridorState {
  if (state.completed) {
    return {
      ...state,
      introViewed: true,
      challengeState: 'LEVEL_COMPLETE',
    };
  }

  if (state.attemptStatus === 'failed') {
    return {
      ...state,
      introViewed: true,
      challengeState: 'FAILED',
    };
  }

  return {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    introViewed: true,
    challengeState: 'ACTIVE',
    actionHistory: state.introViewed
      ? state.actionHistory
      : [
          ...state.actionHistory,
          {
            type: 'begin_challenge',
            attemptId: state.attemptId,
            timestamp: nowMs,
            row: state.playerRow,
            col: state.playerCol,
            detail: 'Began navigating The Forbidden Corridor.',
          },
        ],
  };
}

export function pauseCorridorChallenge(state: CorridorState): CorridorState {
  if (state.challengeState !== 'ACTIVE') {
    return state;
  }
  return {
    ...state,
    challengeState: 'PAUSED',
  };
}

export function resumeCorridorChallenge(state: CorridorState): CorridorState {
  if (state.challengeState !== 'PAUSED') {
    return state;
  }
  return {
    ...state,
    challengeState:
      state.completed
        ? 'LEVEL_COMPLETE'
        : state.attemptStatus === 'failed'
          ? 'FAILED'
          : 'ACTIVE',
  };
}

export function moveCorridorPlayer(
  state: CorridorState,
  direction: CorridorDirection,
  nowMs: number,
  config: CorridorMazeConfig = CORRIDOR_MAZE_CONFIG,
): CorridorActionResult {
  if (
    state.completed ||
    state.attemptStatus !== 'active' ||
    state.challengeState !== 'ACTIVE'
  ) {
    return {
      ok: false,
      state,
      message:
        state.challengeState === 'PAUSED'
          ? 'Game is paused. Resume to continue moving.'
          : state.attemptStatus === 'failed'
            ? 'Movement stopped. Retry the corridor to continue.'
            : 'Corridor challenge is not active.',
      feedbackKind: 'warning',
    };
  }

  const delta = DIRECTION_DELTAS[direction];
  if (!delta) {
    return {
      ok: false,
      state,
      message: 'Only cardinal moves (Up, Down, Left, Right) are allowed.',
      feedbackKind: 'warning',
    };
  }

  const nextRow = state.playerRow + delta.row;
  const nextCol = state.playerCol + delta.col;

  if (
    nextRow < 0 ||
    nextRow >= config.rows ||
    nextCol < 0 ||
    nextCol >= config.cols
  ) {
    return {
      ok: false,
      state: {
        ...state,
        invalidMoves: state.invalidMoves + 1,
      },
      message: 'Blocked by the corridor boundary. No energy lost.',
      feedbackKind: 'warning',
    };
  }

  const tile = config.grid[nextRow][nextCol];
  const isChangingWallCell =
    config.changingWallCoord !== null &&
    nextRow === config.changingWallCoord.row &&
    nextCol === config.changingWallCoord.col;

  if (tile === CorridorTileType.WALL || (isChangingWallCell && state.changingWallClosed)) {
    return {
      ok: false,
      state: {
        ...state,
        invalidMoves: state.invalidMoves + 1,
      },
      message:
        isChangingWallCell && state.changingWallClosed
          ? 'The shifting corridor gate is currently closed. Wait or choose another path.'
          : 'Blocked by a locked locker wall. No energy lost.',
      feedbackKind: 'warning',
    };
  }

  if (tile === CorridorTileType.EXIT && !state.hasKey) {
    return {
      ok: false,
      state: {
        ...state,
        invalidMoves: state.invalidMoves + 1,
      },
      message:
        'The Science Laboratory exit is locked. Collect the Security Key first.',
      feedbackKind: 'warning',
    };
  }

  const nextMoves = state.moves + 1;
  const monsterCoord = findTileCoordinates(config, CorridorTileType.MONSTER)[0] ?? {
    row: 4,
    col: 6,
  };

  // Monster collision fails immediately after consuming move cost
  if (tile === CorridorTileType.MONSTER) {
    const energyAfterStep = Math.max(0, state.energy - 1);
    const alreadyPenalized =
      state.attemptId !== null && state.penalizedAttemptId === state.attemptId;
    const nextFailedAttempts = alreadyPenalized
      ? state.failedAttempts
      : state.failedAttempts + 1;

    const failedState: CorridorState = {
      ...state,
      playerRow: nextRow,
      playerCol: nextCol,
      moves: nextMoves,
      energy: energyAfterStep,
      monsterAwakened: true,
      attemptStatus: 'failed',
      challengeState: 'FAILED',
      failureReason: 'monster_collision',
      failedAttempts: nextFailedAttempts,
      penalizedAttemptId: state.attemptId ?? `cor_fail_${nowMs}`,
      actionHistory: [
        ...state.actionHistory,
        {
          type: 'attempt_failed',
          attemptId: state.attemptId,
          timestamp: nowMs,
          row: nextRow,
          col: nextCol,
          energyDelta: -1,
          penalty: alreadyPenalized ? 0 : CORRIDOR_FAIL_PENALTY,
          detail: 'Stepped onto the sleeping hall guardian and woke it.',
        },
      ],
    };

    return {
      ok: false,
      state: failedState,
      failedNow: true,
      monsterNearby: true,
      message: 'You walked straight into the sleeping hall guardian!',
      feedbackKind: 'error',
    };
  }

  let rawEnergy = state.energy - 1;
  let energyDelta = -1;
  let nextNoise = state.noise;
  let noiseDelta = 0;
  let nextTrapEncounters = state.trapEncounters;
  let nextAttemptTraps = state.attemptTrapEncounters;
  let trapTriggered = false;
  let monsterNearby = false;

  const newLogs = [...state.actionHistory];

  if (tile === CorridorTileType.TRAP) {
    rawEnergy -= config.trapExtraEnergyCost;
    energyDelta -= config.trapExtraEnergyCost;
    nextNoise += config.trapNoiseGain;
    noiseDelta += config.trapNoiseGain;
    nextTrapEncounters += 1;
    nextAttemptTraps += 1;
    trapTriggered = true;

    newLogs.push({
      type: 'trap_triggered',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: nextRow,
      col: nextCol,
      energyDelta: -config.trapExtraEnergyCost,
      noiseDelta: config.trapNoiseGain,
      penalty: CORRIDOR_TRAP_PENALTY,
      detail: `Stepped on loose floorboard trap (-${config.trapExtraEnergyCost} extra energy, +${config.trapNoiseGain} noise).`,
    });
  }

  if (manhattanDistance({ row: nextRow, col: nextCol }, monsterCoord) === 1) {
    nextNoise += config.monsterProximityNoiseGain;
    noiseDelta += config.monsterProximityNoiseGain;
    monsterNearby = true;

    newLogs.push({
      type: 'monster_proximity_noise',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: nextRow,
      col: nextCol,
      noiseDelta: config.monsterProximityNoiseGain,
      detail: `Moved beside the sleeping guardian (+${config.monsterProximityNoiseGain} noise).`,
    });
  }

  const keyCollectedNow = tile === CorridorTileType.KEY && !state.hasKey;
  const nextHasKey = state.hasKey || tile === CorridorTileType.KEY;

  if (keyCollectedNow) {
    newLogs.push({
      type: 'key_collected',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: nextRow,
      col: nextCol,
      detail: 'Collected the Science Lab Security Key.',
    });
  }

  newLogs.push({
    type: 'move',
    attemptId: state.attemptId,
    timestamp: nowMs,
    row: nextRow,
    col: nextCol,
    energyDelta,
    noiseDelta: noiseDelta > 0 ? noiseDelta : undefined,
    detail: `Moved ${direction} to [${nextRow}, ${nextCol}].`,
  });

  const clampedEnergy = Math.max(0, rawEnergy);

  // Failure priority 1: Monster awakened by noise >= 6 (triggers before completion!)
  if (nextNoise >= config.noiseFailureThreshold) {
    const alreadyPenalized =
      state.attemptId !== null && state.penalizedAttemptId === state.attemptId;
    const nextFailedAttempts = alreadyPenalized
      ? state.failedAttempts
      : state.failedAttempts + 1;

    newLogs.push({
      type: 'attempt_failed',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: nextRow,
      col: nextCol,
      penalty: alreadyPenalized ? 0 : CORRIDOR_FAIL_PENALTY,
      detail: `Noise reached ${nextNoise}/${config.noiseFailureThreshold} and woke the guardian.`,
    });

    return {
      ok: false,
      trapTriggered,
      keyCollectedNow,
      monsterNearby,
      failedNow: true,
      state: {
        ...state,
        playerRow: nextRow,
        playerCol: nextCol,
        moves: nextMoves,
        energy: clampedEnergy,
        noise: nextNoise,
        trapEncounters: nextTrapEncounters,
        attemptTrapEncounters: nextAttemptTraps,
        hasKey: nextHasKey,
        monsterAwakened: true,
        attemptStatus: 'failed',
        challengeState: 'FAILED',
        failureReason: 'monster_awakened',
        failedAttempts: nextFailedAttempts,
        penalizedAttemptId: state.attemptId ?? `cor_noise_${nowMs}`,
        actionHistory: newLogs,
      },
      message: trapTriggered
        ? `Loose floorboard trap pushed noise to ${nextNoise}/${config.noiseFailureThreshold}! The guardian woke up.`
        : `Noise reached ${nextNoise}/${config.noiseFailureThreshold} and woke the sleeping hall guardian!`,
      feedbackKind: 'error',
    };
  }

  // Winning exit check (succeeds at energy === 0 if exact winning move, fails if rawEnergy < 0)
  if (tile === CorridorTileType.EXIT && nextHasKey && rawEnergy >= 0) {
    const finalScore = calculateCorridorScore(
      nextMoves,
      nextTrapEncounters,
      state.failedAttempts,
    );

    newLogs.push({
      type: 'level_completed',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: nextRow,
      col: nextCol,
      detail: `Reached Corridor Exit with Security Key in ${nextMoves} moves (${finalScore}/100 pts).`,
    });

    return {
      ok: true,
      newlyCompleted: true,
      finalScore,
      trapTriggered,
      keyCollectedNow,
      monsterNearby,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        completedAt: nowMs,
        playerRow: nextRow,
        playerCol: nextCol,
        moves: nextMoves,
        energy: clampedEnergy,
        noise: nextNoise,
        trapEncounters: nextTrapEncounters,
        attemptTrapEncounters: nextAttemptTraps,
        hasKey: true,
        completed: true,
        attemptStatus: 'completed',
        challengeState: 'LEVEL_COMPLETE',
        winningMoves: nextMoves,
        winningEnergyRemaining: clampedEnergy,
        attemptMoveHistory: [...(state.attemptMoveHistory ?? []), direction],
        actionHistory: newLogs,
      },
      message: `Corridor escaped in ${nextMoves} moves! Final score: ${finalScore} / ${CORRIDOR_MAX_SCORE}.`,
      feedbackKind: 'success',
    };
  }

  // Failure priority 2: Energy exhausted (rawEnergy <= 0 before reaching exit)
  if (rawEnergy <= 0) {
    const alreadyPenalized =
      state.attemptId !== null && state.penalizedAttemptId === state.attemptId;
    const nextFailedAttempts = alreadyPenalized
      ? state.failedAttempts
      : state.failedAttempts + 1;

    newLogs.push({
      type: 'attempt_failed',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: nextRow,
      col: nextCol,
      penalty: alreadyPenalized ? 0 : CORRIDOR_FAIL_PENALTY,
      detail: trapTriggered
        ? 'Trap drained your remaining energy to 0.'
        : 'Ran out of energy before reaching the corridor exit.',
    });

    return {
      ok: false,
      trapTriggered,
      keyCollectedNow,
      monsterNearby,
      failedNow: true,
      state: {
        ...state,
        playerRow: nextRow,
        playerCol: nextCol,
        moves: nextMoves,
        energy: 0,
        noise: nextNoise,
        trapEncounters: nextTrapEncounters,
        attemptTrapEncounters: nextAttemptTraps,
        hasKey: nextHasKey,
        attemptStatus: 'failed',
        challengeState: 'FAILED',
        failureReason: 'energy_exhausted',
        failedAttempts: nextFailedAttempts,
        penalizedAttemptId: state.attemptId ?? `cor_energy_${nowMs}`,
        actionHistory: newLogs,
      },
      message: trapTriggered
        ? 'The floorboard trap drained the last of your stamina!'
        : 'Out of energy before reaching the Science Lab door!',
      feedbackKind: 'error',
    };
  }

  // Changing-wall transition update (deferred if player stands on the changing-wall cell)
  const nextWallClosed = isChangingWallCell
    ? false
    : isChangingWallPhaseClosed(nextMoves, config);

  if (nextWallClosed !== state.changingWallClosed && config.changingWallCoord) {
    newLogs.push({
      type: 'changing_wall_toggled',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: config.changingWallCoord.row,
      col: config.changingWallCoord.col,
      detail: nextWallClosed
        ? 'Shifting corridor gate closed.'
        : 'Shifting corridor gate opened.',
    });
  }

  const nextState: CorridorState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    playerRow: nextRow,
    playerCol: nextCol,
    moves: nextMoves,
    energy: clampedEnergy,
    noise: nextNoise,
    trapEncounters: nextTrapEncounters,
    attemptTrapEncounters: nextAttemptTraps,
    hasKey: nextHasKey,
    changingWallClosed: nextWallClosed,
    attemptMoveHistory: [...(state.attemptMoveHistory ?? []), direction],
    actionHistory: newLogs,
  };

  if (keyCollectedNow) {
    return {
      ok: true,
      keyCollectedNow: true,
      trapTriggered,
      monsterNearby,
      state: nextState,
      message:
        'Security Key collected! Head silently to the Science Laboratory exit.',
      feedbackKind: 'success',
    };
  }

  if (trapTriggered) {
    return {
      ok: true,
      trapTriggered: true,
      monsterNearby,
      state: nextState,
      message: `Creaking trap! Lost ${config.trapExtraEnergyCost} extra energy and added +${config.trapNoiseGain} noise.`,
      feedbackKind: 'warning',
    };
  }

  if (monsterNearby) {
    return {
      ok: true,
      monsterNearby: true,
      state: nextState,
      message: `Careful—you stepped right beside the sleeping guardian (+${config.monsterProximityNoiseGain} noise).`,
      feedbackKind: 'warning',
    };
  }

  if (clampedEnergy <= 5) {
    return {
      ok: true,
      state: nextState,
      message: `Low stamina (${clampedEnergy}/${config.maxEnergy}). Choose every step carefully.`,
      feedbackKind: 'warning',
    };
  }

  return {
    ok: true,
    state: nextState,
    message: nextHasKey
      ? 'Quiet step. Reach the unlocked exit at the bottom-right corner.'
      : 'Quiet step. Keep moving toward the Security Key.',
    feedbackKind: 'info',
  };
}

export function retryCorridorAttempt(
  state: CorridorState,
  nowMs: number,
  options?: { voluntaryRestart?: boolean },
  config: CorridorMazeConfig = CORRIDOR_MAZE_CONFIG,
): CorridorActionResult {
  if (state.completed) {
    return {
      ok: false,
      state,
      message: 'The Corridor is already escaped.',
      feedbackKind: 'info',
    };
  }

  const isVoluntaryActiveRestart =
    Boolean(options?.voluntaryRestart) && state.attemptStatus === 'active';

  let nextFailedAttempts = state.failedAttempts;
  const newLogs = [...state.actionHistory];

  if (isVoluntaryActiveRestart) {
    const alreadyPenalized =
      state.attemptId !== null && state.penalizedAttemptId === state.attemptId;
    if (!alreadyPenalized) {
      nextFailedAttempts += 1;
    }
    newLogs.push({
      type: 'voluntary_restart',
      attemptId: state.attemptId,
      timestamp: nowMs,
      row: state.playerRow,
      col: state.playerCol,
      penalty: alreadyPenalized ? 0 : CORRIDOR_FAIL_PENALTY,
      detail: 'Voluntarily restarted active corridor attempt (-10 pts).',
    });
  } else if (state.attemptStatus !== 'failed') {
    return {
      ok: false,
      state,
      message: 'Retry requires failure or explicit restart confirmation.',
      feedbackKind: 'warning',
    };
  }

  const nextCounter = state.attemptCounter + 1;
  const nextAttemptId = `cor_a${nextCounter}`;
  const start = getStartPosition(config);

  newLogs.push({
    type: 'attempt_retried',
    attemptId: nextAttemptId,
    timestamp: nowMs,
    row: start.row,
    col: start.col,
    detail: `Started corridor attempt #${nextCounter}.`,
  });

  const nextState: CorridorState = {
    ...state,
    challengeState: 'ACTIVE',
    attemptStatus: 'active',
    attemptCounter: nextCounter,
    attemptId: nextAttemptId,
    playerRow: start.row,
    playerCol: start.col,
    energy: config.maxEnergy,
    noise: 0,
    moves: 0,
    attemptTrapEncounters: 0,
    failedAttempts: nextFailedAttempts,
    penalizedAttemptId: null,
    hasKey: false,
    monsterAwakened: false,
    changingWallClosed: false,
    failureReason: null,
    attemptMoveHistory: [],
    actionHistory: newLogs,
  };

  return {
    ok: true,
    state: nextState,
    message: isVoluntaryActiveRestart
      ? `Corridor restarted (-${CORRIDOR_FAIL_PENALTY} pts penalty retained). Energy restored to ${config.maxEnergy}.`
      : `Attempt #${nextCounter} started. Energy restored to ${config.maxEnergy}, noise reset to 0.`,
    feedbackKind: 'info',
  };
}
