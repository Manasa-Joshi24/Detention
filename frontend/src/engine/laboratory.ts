import {
  LAB_EXCESS_ROTATION_PENALTY,
  LAB_FAIL_PENALTY,
  LAB_MAX_SCORE,
  LAB_PUZZLE_CONFIG,
} from '@/data/laboratoryPuzzle';
import {
  type LabActionResult,
  type LabChallengeState,
  type LabCoord,
  type LabPuzzleConfig,
  type LabSolverResult,
  type LaboratoryState,
  LabTileType,
  LaserDirection,
  type LaserPathPoint,
  type LaserSimulationResult,
  MirrorOrientation,
  type MirrorOrientationsMap,
} from '@/types';

const DIRECTION_VECTORS: Record<LaserDirection, LabCoord> = {
  [LaserDirection.UP]: { row: -1, col: 0 },
  [LaserDirection.DOWN]: { row: 1, col: 0 },
  [LaserDirection.LEFT]: { row: 0, col: -1 },
  [LaserDirection.RIGHT]: { row: 0, col: 1 },
};

export function coordKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function createInitialMirrorOrientations(
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
): MirrorOrientationsMap {
  const map: MirrorOrientationsMap = {};
  for (const mirror of config.mirrors) {
    map[coordKey(mirror.row, mirror.col)] = mirror.initialOrientation;
  }
  return map;
}

export function toggleMirrorOrientation(
  orientation: MirrorOrientation,
): MirrorOrientation {
  return orientation === MirrorOrientation.FORWARD_SLASH
    ? MirrorOrientation.BACK_SLASH
    : MirrorOrientation.FORWARD_SLASH;
}

/**
 * Reflects incoming laser direction off a diagonal mirror:
 * - FORWARD_SLASH (/): UP<->RIGHT, DOWN<->LEFT
 * - BACK_SLASH (\): UP<->LEFT, DOWN<->RIGHT
 */
export function reflectLaserDirection(
  incoming: LaserDirection,
  orientation: MirrorOrientation,
): LaserDirection {
  if (orientation === MirrorOrientation.FORWARD_SLASH) {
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

export function simulateLaserBeam(
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
  orientations: MirrorOrientationsMap = createInitialMirrorOrientations(config),
): LaserSimulationResult {
  let row = config.emitter.row;
  let col = config.emitter.col;
  let dir = config.emitterDirection;

  const path: LaserPathPoint[] = [{ row, col }];
  const visited = new Set<string>();
  const maxSteps = config.rows * config.cols * 4 + 4;

  for (let step = 0; step < maxSteps; step += 1) {
    const vec = DIRECTION_VECTORS[dir];
    const nextRow = row + vec.row;
    const nextCol = col + vec.col;

    if (
      nextRow < 0 ||
      nextRow >= config.rows ||
      nextCol < 0 ||
      nextCol >= config.cols
    ) {
      return {
        path,
        boundaryExitPoint: {
          x: (col + vec.col * 0.5) * 100 + 50,
          y: (row + vec.row * 0.5) * 100 + 50,
        },
        targetReached: false,
        obstacleHit: false,
        boundaryExited: true,
        loopDetected: false,
        finalDirection: dir,
        terminationReason: 'boundary',
      };
    }

    const stateKey = `${nextRow},${nextCol},${dir}`;
    if (visited.has(stateKey)) {
      return {
        path,
        targetReached: false,
        obstacleHit: false,
        boundaryExited: false,
        loopDetected: true,
        finalDirection: dir,
        terminationReason: 'loop',
      };
    }
    visited.add(stateKey);

    row = nextRow;
    col = nextCol;
    path.push({ row, col });

    const tile = config.grid[row][col];

    if (tile === LabTileType.OBSTACLE) {
      return {
        path,
        targetReached: false,
        obstacleHit: true,
        boundaryExited: false,
        loopDetected: false,
        finalDirection: dir,
        terminationReason: 'obstacle',
      };
    }

    if (tile === LabTileType.EMITTER) {
      return {
        path,
        targetReached: false,
        obstacleHit: true,
        boundaryExited: false,
        loopDetected: false,
        finalDirection: dir,
        terminationReason: 'emitter',
      };
    }

    if (tile === LabTileType.TARGET) {
      return {
        path,
        targetReached: true,
        obstacleHit: false,
        boundaryExited: false,
        loopDetected: false,
        finalDirection: dir,
        terminationReason: 'target',
      };
    }

    if (tile === LabTileType.MIRROR) {
      const mirrorOri = orientations[coordKey(row, col)];
      if (mirrorOri) {
        dir = reflectLaserDirection(dir, mirrorOri);
      }
    }
  }

  return {
    path,
    targetReached: false,
    obstacleHit: false,
    boundaryExited: false,
    loopDetected: true,
    finalDirection: dir,
    terminationReason: 'loop',
  };
}

export function validateLabPuzzleConfig(
  config: LabPuzzleConfig,
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (config.grid.length !== config.rows) {
    errors.push(`Expected ${config.rows} rows, found ${config.grid.length}.`);
  }
  for (let r = 0; r < config.grid.length; r += 1) {
    if (config.grid[r].length !== config.cols) {
      errors.push(`Row ${r} expected ${config.cols} cols.`);
    }
  }

  let emitterCount = 0;
  let targetCount = 0;
  let mirrorCount = 0;
  let obstacleCount = 0;

  for (let r = 0; r < config.rows; r += 1) {
    for (let c = 0; c < config.cols; c += 1) {
      const t = config.grid[r]?.[c];
      if (t === LabTileType.EMITTER) emitterCount += 1;
      if (t === LabTileType.TARGET) targetCount += 1;
      if (t === LabTileType.MIRROR) mirrorCount += 1;
      if (t === LabTileType.OBSTACLE) obstacleCount += 1;
    }
  }

  if (emitterCount !== 1) errors.push(`Expected 1 emitter, found ${emitterCount}.`);
  if (targetCount !== 1) errors.push(`Expected 1 target, found ${targetCount}.`);
  if (mirrorCount !== config.mirrors.length || mirrorCount < 1) {
    errors.push(`Mirror count mismatch: grid=${mirrorCount}, defs=${config.mirrors.length}.`);
  }
  if (obstacleCount < 1) errors.push('Expected at least 1 obstacle.');

  return { valid: errors.length === 0, errors };
}

export function solveLabPuzzle(
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
): LabSolverResult {
  const validation = validateLabPuzzleConfig(config);
  if (!validation.valid) {
    return {
      valid: false,
      validationErrors: validation.errors,
      initialSolved: false,
      solvable: false,
      minimumRotations: 0,
      winningConfigurationsCount: 0,
      withinRotationLimit: false,
    };
  }

  const initialOrientations = createInitialMirrorOrientations(config);
  const initialSim = simulateLaserBeam(config, initialOrientations);

  const mirrorCount = config.mirrors.length;
  const totalConfigs = 1 << mirrorCount;
  let winningConfigs = 0;
  let minRotations = Number.POSITIVE_INFINITY;

  for (let mask = 0; mask < totalConfigs; mask += 1) {
    const candidate: MirrorOrientationsMap = {};
    let rotations = 0;

    for (let i = 0; i < mirrorCount; i += 1) {
      const m = config.mirrors[i];
      const flip = ((mask >> i) & 1) === 1;
      candidate[coordKey(m.row, m.col)] = flip
        ? toggleMirrorOrientation(m.initialOrientation)
        : m.initialOrientation;
      if (flip) rotations += 1;
    }

    const sim = simulateLaserBeam(config, candidate);
    if (sim.targetReached) {
      winningConfigs += 1;
      if (rotations < minRotations) {
        minRotations = rotations;
      }
    }
  }

  const solvable = winningConfigs > 0;
  const resolvedMin = solvable ? minRotations : 0;

  return {
    valid: true,
    validationErrors: [],
    initialSolved: initialSim.targetReached,
    solvable,
    minimumRotations: resolvedMin,
    winningConfigurationsCount: winningConfigs,
    withinRotationLimit: solvable && resolvedMin <= config.maxRotations,
  };
}

export const VERIFIED_LAB_SOLUTION: LabSolverResult =
  solveLabPuzzle(LAB_PUZZLE_CONFIG);

export const LAB_MINIMUM_ROTATIONS: number =
  VERIFIED_LAB_SOLUTION.minimumRotations;

export function calculateLabScore(
  rotationsUsed: number,
  failedAttempts: number,
  minimumRotations: number = LAB_MINIMUM_ROTATIONS,
): number {
  const safeRotations =
    Number.isFinite(rotationsUsed) && rotationsUsed > 0
      ? Math.floor(rotationsUsed)
      : 0;
  const safeMin =
    Number.isFinite(minimumRotations) && minimumRotations > 0
      ? Math.floor(minimumRotations)
      : LAB_MINIMUM_ROTATIONS;
  const safeFails =
    Number.isFinite(failedAttempts) && failedAttempts > 0
      ? Math.floor(failedAttempts)
      : 0;

  const extraRotations = Math.max(0, safeRotations - safeMin);
  const rawScore =
    LAB_MAX_SCORE -
    extraRotations * LAB_EXCESS_ROTATION_PENALTY -
    safeFails * LAB_FAIL_PENALTY;

  return Math.max(0, Math.min(LAB_MAX_SCORE, Math.round(rawScore)));
}

export function createInitialLaboratoryState(
  startedAt: number | null = null,
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
): LaboratoryState {
  return {
    puzzleId: config.id,
    startedAt,
    completedAt: null,
    introViewed: false,
    challengeState: 'INTRODUCTION',
    attemptStatus: 'active',
    attemptCounter: 1,
    attemptId: 'lab_a1',
    mirrorOrientations: createInitialMirrorOrientations(config),
    rotationsUsed: 0,
    rotationsRemaining: config.maxRotations,
    failedAttempts: 0,
    penalizedAttemptId: null,
    targetActivated: false,
    securityUnlocked: false,
    winningRotations: null,
    completed: false,
    attemptRotationHistory: [],
    actionHistory: [],
  };
}

export function normalizePersistedLaboratoryState(
  raw: unknown,
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
): LaboratoryState {
  const fallback = createInitialLaboratoryState(null, config);
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<LaboratoryState>;
  const initialOrientations = createInitialMirrorOrientations(config);
  const mirrorOrientations: MirrorOrientationsMap = { ...initialOrientations };

  if (
    candidate.mirrorOrientations &&
    typeof candidate.mirrorOrientations === 'object'
  ) {
    for (const mirror of config.mirrors) {
      const k = coordKey(mirror.row, mirror.col);
      const val = (candidate.mirrorOrientations as Record<string, unknown>)[k];
      if (
        val === MirrorOrientation.FORWARD_SLASH ||
        val === MirrorOrientation.BACK_SLASH
      ) {
        mirrorOrientations[k] = val;
      }
    }
  }

  const rotationsUsed =
    typeof candidate.rotationsUsed === 'number' &&
    Number.isFinite(candidate.rotationsUsed)
      ? Math.max(0, Math.min(config.maxRotations, Math.floor(candidate.rotationsUsed)))
      : 0;

  const rotationsRemaining = Math.max(0, config.maxRotations - rotationsUsed);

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

  const sim = simulateLaserBeam(config, mirrorOrientations);
  const completed = Boolean(candidate.completed) && sim.targetReached;
  const targetActivated = completed || sim.targetReached;
  const securityUnlocked = completed;

  let attemptStatus =
    candidate.attemptStatus === 'active' ||
    candidate.attemptStatus === 'failed' ||
    candidate.attemptStatus === 'completed'
      ? candidate.attemptStatus
      : completed
        ? 'completed'
        : rotationsRemaining === 0 && !targetActivated
          ? 'failed'
          : 'active';

  if (completed) {
    attemptStatus = 'completed';
  } else if (rotationsRemaining === 0 && !targetActivated) {
    attemptStatus = 'failed';
  }

  let challengeState: LabChallengeState =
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

  const winningRotations =
    completed &&
    typeof candidate.winningRotations === 'number' &&
    Number.isFinite(candidate.winningRotations)
      ? Math.max(0, Math.floor(candidate.winningRotations))
      : completed
        ? rotationsUsed
        : null;

  return {
    puzzleId: typeof candidate.puzzleId === 'string' ? candidate.puzzleId : config.id,
    startedAt,
    completedAt,
    introViewed: Boolean(candidate.introViewed),
    challengeState,
    attemptStatus,
    attemptCounter,
    attemptId:
      typeof candidate.attemptId === 'string'
        ? candidate.attemptId
        : `lab_a${attemptCounter}`,
    mirrorOrientations,
    rotationsUsed,
    rotationsRemaining,
    failedAttempts,
    penalizedAttemptId:
      typeof candidate.penalizedAttemptId === 'string'
        ? candidate.penalizedAttemptId
        : null,
    targetActivated,
    securityUnlocked,
    winningRotations,
    completed,
    actionHistory: Array.isArray(candidate.actionHistory)
      ? candidate.actionHistory.slice(-100)
      : [],
  };
}

export function enterLaboratoryState(
  state: LaboratoryState,
  nowMs: number,
): LaboratoryState {
  if (state.startedAt !== null) {
    return state;
  }

  return {
    ...state,
    startedAt: nowMs,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'enter_laboratory',
        attemptId: state.attemptId,
        timestamp: nowMs,
        detail: 'Entered Level 4: The Science Laboratory.',
      },
    ],
  };
}

export function beginLaboratoryChallenge(
  state: LaboratoryState,
  nowMs: number,
): LaboratoryState {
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
            detail: 'Activated Science Laboratory laser console.',
          },
        ],
  };
}

export function pauseLaboratoryChallenge(state: LaboratoryState): LaboratoryState {
  if (state.challengeState !== 'ACTIVE') {
    return state;
  }
  return {
    ...state,
    challengeState: 'PAUSED',
  };
}

export function resumeLaboratoryChallenge(state: LaboratoryState): LaboratoryState {
  if (state.challengeState !== 'PAUSED') {
    return state;
  }
  return {
    ...state,
    challengeState: state.completed
      ? 'LEVEL_COMPLETE'
      : state.attemptStatus === 'failed'
        ? 'FAILED'
        : 'ACTIVE',
  };
}

export function rotateLabMirror(
  state: LaboratoryState,
  row: number,
  col: number,
  nowMs: number,
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
): LabActionResult {
  const currentSim = simulateLaserBeam(config, state.mirrorOrientations);

  if (
    state.completed ||
    state.attemptStatus !== 'active' ||
    state.challengeState !== 'ACTIVE'
  ) {
    return {
      ok: false,
      state,
      simulation: currentSim,
      message:
        state.challengeState === 'PAUSED'
          ? 'Console paused. Resume to rotate mirrors.'
          : state.attemptStatus === 'failed'
            ? 'No rotations left. Retry puzzle to continue.'
            : 'Laser puzzle is not active.',
      feedbackKind: 'warning',
    };
  }

  if (state.rotationsRemaining <= 0) {
    return {
      ok: false,
      state,
      simulation: currentSim,
      message: 'No rotations remaining on this attempt.',
      feedbackKind: 'warning',
    };
  }

  const key = coordKey(row, col);
  const currentOrientation = state.mirrorOrientations[key];
  const mirrorDef = config.mirrors.find((m) => m.row === row && m.col === col);

  if (!currentOrientation || !mirrorDef) {
    return {
      ok: false,
      state,
      simulation: currentSim,
      message: 'Only the 3 glowing mirrors can be rotated. No rotation consumed.',
      feedbackKind: 'info',
    };
  }

  const nextOrientation = toggleMirrorOrientation(currentOrientation);
  const nextOrientations: MirrorOrientationsMap = {
    ...state.mirrorOrientations,
    [key]: nextOrientation,
  };
  const nextRotationsUsed = state.rotationsUsed + 1;
  const nextRotationsRemaining = Math.max(
    0,
    config.maxRotations - nextRotationsUsed,
  );

  const nextSim = simulateLaserBeam(config, nextOrientations);

  const rotateLog = {
    type: 'rotate_mirror' as const,
    attemptId: state.attemptId,
    timestamp: nowMs,
    mirrorId: mirrorDef.id,
    rotationsUsed: nextRotationsUsed,
    detail: `Rotated ${mirrorDef.id} to ${nextOrientation === MirrorOrientation.FORWARD_SLASH ? '/' : '\\'} (rotation ${nextRotationsUsed}/${config.maxRotations}).`,
  };

  // Priority 1: Check target activation FIRST (succeeds even on 8th/final rotation!)
  if (nextSim.targetReached) {
    const finalScore = calculateLabScore(
      nextRotationsUsed,
      state.failedAttempts,
    );

    return {
      ok: true,
      newlyCompleted: true,
      finalScore,
      simulation: nextSim,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        completedAt: nowMs,
        mirrorOrientations: nextOrientations,
        rotationsUsed: nextRotationsUsed,
        rotationsRemaining: nextRotationsRemaining,
        targetActivated: true,
        securityUnlocked: true,
        winningRotations: nextRotationsUsed,
        completed: true,
        attemptStatus: 'completed',
        challengeState: 'LEVEL_COMPLETE',
        attemptRotationHistory: [
          ...(state.attemptRotationHistory ?? []),
          { row, col },
        ],
        actionHistory: [
          ...state.actionHistory,
          rotateLog,
          {
            type: 'level_completed',
            attemptId: state.attemptId,
            timestamp: nowMs,
            rotationsUsed: nextRotationsUsed,
            detail: `Target sensor activated in ${nextRotationsUsed} rotations (${finalScore}/100 pts).`,
          },
        ],
      },
      message: `Target sensor activated! Security system unlocked in ${nextRotationsUsed} rotations (${finalScore}/${LAB_MAX_SCORE} pts).`,
      feedbackKind: 'success',
    };
  }

  // Priority 2: Rotations exhausted without reaching target
  if (nextRotationsRemaining <= 0) {
    const alreadyPenalized =
      state.attemptId !== null && state.penalizedAttemptId === state.attemptId;
    const nextFailedAttempts = alreadyPenalized
      ? state.failedAttempts
      : state.failedAttempts + 1;

    return {
      ok: false,
      failedNow: true,
      simulation: nextSim,
      state: {
        ...state,
        mirrorOrientations: nextOrientations,
        rotationsUsed: nextRotationsUsed,
        rotationsRemaining: 0,
        targetActivated: false,
        securityUnlocked: false,
        attemptStatus: 'failed',
        challengeState: 'FAILED',
        failedAttempts: nextFailedAttempts,
        penalizedAttemptId: state.attemptId ?? `lab_fail_${nowMs}`,
        actionHistory: [
          ...state.actionHistory,
          rotateLog,
          {
            type: 'attempt_failed',
            attemptId: state.attemptId,
            timestamp: nowMs,
            rotationsUsed: nextRotationsUsed,
            penalty: alreadyPenalized ? 0 : LAB_FAIL_PENALTY,
            detail: 'All 8 mirror rotations used without activating the sensor.',
          },
        ],
      },
      message:
        'Security system still locked — 0 rotations remaining on this attempt.',
      feedbackKind: 'error',
    };
  }

  // Active continued play
  let message = `${mirrorDef.id} rotated (${nextRotationsRemaining} left).`;
  let feedbackKind: LabActionResult['feedbackKind'] = 'info';

  if (nextSim.loopDetected) {
    message = `Laser loop detected! Rotate a mirror to break the cycle (${nextRotationsRemaining} left).`;
    feedbackKind = 'warning';
  } else if (nextSim.obstacleHit) {
    message = `Beam stopped by obstacle (${nextRotationsRemaining} rotation${nextRotationsRemaining === 1 ? '' : 's'} left).`;
    feedbackKind = nextRotationsRemaining <= 2 ? 'warning' : 'info';
  } else if (nextRotationsRemaining <= 2) {
    message = `Low rotations warning: only ${nextRotationsRemaining} left!`;
    feedbackKind = 'warning';
  }

  return {
    ok: true,
    simulation: nextSim,
    state: {
      ...state,
      mirrorOrientations: nextOrientations,
      rotationsUsed: nextRotationsUsed,
      rotationsRemaining: nextRotationsRemaining,
      attemptRotationHistory: [
        ...(state.attemptRotationHistory ?? []),
        { row, col },
      ],
      actionHistory: [...state.actionHistory, rotateLog],
    },
    message,
    feedbackKind,
  };
}

export function retryLaboratoryAttempt(
  state: LaboratoryState,
  nowMs: number,
  options?: { voluntaryRestart?: boolean },
  config: LabPuzzleConfig = LAB_PUZZLE_CONFIG,
): LabActionResult {
  const initialOrientations = createInitialMirrorOrientations(config);
  const initialSim = simulateLaserBeam(config, initialOrientations);

  if (state.completed) {
    return {
      ok: false,
      state,
      simulation: simulateLaserBeam(config, state.mirrorOrientations),
      message: 'The Science Laboratory is already unlocked.',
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
      penalty: alreadyPenalized ? 0 : LAB_FAIL_PENALTY,
      detail: 'Voluntarily reset laser puzzle (-10 pts).',
    });
  } else if (state.attemptStatus !== 'failed') {
    return {
      ok: false,
      state,
      simulation: simulateLaserBeam(config, state.mirrorOrientations),
      message: 'Reset requires failure or confirmation.',
      feedbackKind: 'warning',
    };
  }

  const nextCounter = state.attemptCounter + 1;
  const nextAttemptId = `lab_a${nextCounter}`;

  newLogs.push({
    type: 'attempt_retried',
    attemptId: nextAttemptId,
    timestamp: nowMs,
    detail: `Started laser attempt #${nextCounter}.`,
  });

  const nextState: LaboratoryState = {
    ...state,
    challengeState: 'ACTIVE',
    attemptStatus: 'active',
    attemptCounter: nextCounter,
    attemptId: nextAttemptId,
    mirrorOrientations: initialOrientations,
    rotationsUsed: 0,
    rotationsRemaining: config.maxRotations,
    failedAttempts: nextFailedAttempts,
    penalizedAttemptId: null,
    targetActivated: false,
    securityUnlocked: false,
    attemptRotationHistory: [],
    actionHistory: newLogs,
  };

  return {
    ok: true,
    state: nextState,
    simulation: initialSim,
    message: isVoluntaryActiveRestart
      ? `Puzzle reset (-${LAB_FAIL_PENALTY} pts penalty retained). ${config.maxRotations} rotations restored.`
      : `Attempt #${nextCounter} ready. ${config.maxRotations} rotations restored.`,
    feedbackKind: 'info',
  };
}
