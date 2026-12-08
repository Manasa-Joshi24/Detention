import { beforeEach, describe, expect, it } from 'vitest';
import { CORRIDOR_MAZE_CONFIG, LAB_PUZZLE_CONFIG } from '@/data';
import {
  beginCorridorChallenge,
  beginLaboratoryChallenge,
  calculateLabScore,
  coordKey,
  createInitialLaboratoryState,
  createInitialMirrorOrientations,
  LAB_MINIMUM_ROTATIONS,
  moveCorridorPlayer,
  normalizePersistedLaboratoryState,
  pauseLaboratoryChallenge,
  reconcileLibraryClock,
  reflectLaserDirection,
  resumeLaboratoryChallenge,
  retryLaboratoryAttempt,
  rotateLabMirror,
  simulateLaserBeam,
  solveLabPuzzle,
  validateLabPuzzleConfig,
  VERIFIED_LAB_SOLUTION,
} from '@/engine';
import { useGameStore } from '@/stores';
import {
  type CorridorDirection,
  type LabPuzzleConfig,
  LabTileType,
  LaserDirection,
  MirrorOrientation,
} from '@/types';

describe('Science Laboratory Laser Simulation & Solver Engine', () => {
  it('validates the 5x5 laser board, confirms initial unsolved state, and verifies 3-rotation solvability within 8 rotations', () => {
    const validation = validateLabPuzzleConfig(LAB_PUZZLE_CONFIG);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);

    const solver = solveLabPuzzle(LAB_PUZZLE_CONFIG);
    expect(solver.valid).toBe(true);
    expect(solver.initialSolved).toBe(false);
    expect(solver.solvable).toBe(true);
    expect(solver.minimumRotations).toBe(3);
    expect(solver.winningConfigurationsCount).toBe(1);
    expect(solver.withinRotationLimit).toBe(true);
    expect(VERIFIED_LAB_SOLUTION.minimumRotations).toBe(3);
    expect(LAB_MINIMUM_ROTATIONS).toBe(3);
  });

  it('implements all eight forward-slash and back-slash reflection rules accurately', () => {
    // Forward slash (/)
    expect(reflectLaserDirection(LaserDirection.UP, MirrorOrientation.FORWARD_SLASH)).toBe(LaserDirection.RIGHT);
    expect(reflectLaserDirection(LaserDirection.RIGHT, MirrorOrientation.FORWARD_SLASH)).toBe(LaserDirection.UP);
    expect(reflectLaserDirection(LaserDirection.DOWN, MirrorOrientation.FORWARD_SLASH)).toBe(LaserDirection.LEFT);
    expect(reflectLaserDirection(LaserDirection.LEFT, MirrorOrientation.FORWARD_SLASH)).toBe(LaserDirection.DOWN);

    // Back slash (\)
    expect(reflectLaserDirection(LaserDirection.UP, MirrorOrientation.BACK_SLASH)).toBe(LaserDirection.LEFT);
    expect(reflectLaserDirection(LaserDirection.LEFT, MirrorOrientation.BACK_SLASH)).toBe(LaserDirection.UP);
    expect(reflectLaserDirection(LaserDirection.DOWN, MirrorOrientation.BACK_SLASH)).toBe(LaserDirection.RIGHT);
    expect(reflectLaserDirection(LaserDirection.RIGHT, MirrorOrientation.BACK_SLASH)).toBe(LaserDirection.DOWN);
  });

  it('simulates empty cells, obstacle stops, boundary stops, target hits, and infinite loops safely', () => {
    // Initial config hits obstacle at [4,2]
    const initialSim = simulateLaserBeam(
      LAB_PUZZLE_CONFIG,
      createInitialMirrorOrientations(LAB_PUZZLE_CONFIG),
    );
    expect(initialSim.targetReached).toBe(false);
    expect(initialSim.obstacleHit).toBe(true);
    expect(initialSim.terminationReason).toBe('obstacle');
    expect(initialSim.path[initialSim.path.length - 1]).toEqual({ row: 4, col: 2 });

    // Flip M1 only -> UP through [1,2] -> M2 (\) -> LEFT through [0,1], [0,0] -> boundary exit!
    const boundaryOrientations = {
      ...createInitialMirrorOrientations(LAB_PUZZLE_CONFIG),
      [coordKey(2, 2)]: MirrorOrientation.FORWARD_SLASH,
    };
    const boundarySim = simulateLaserBeam(LAB_PUZZLE_CONFIG, boundaryOrientations);
    expect(boundarySim.targetReached).toBe(false);
    expect(boundarySim.boundaryExited).toBe(true);
    expect(boundarySim.terminationReason).toBe('boundary');
    expect(boundarySim.boundaryExitPoint).toBeDefined();

    // Flip M1 (/), M2 (/), M3 (\) -> hits target [4,4]!
    const winningOrientations = {
      [coordKey(2, 2)]: MirrorOrientation.FORWARD_SLASH,
      [coordKey(0, 2)]: MirrorOrientation.FORWARD_SLASH,
      [coordKey(0, 4)]: MirrorOrientation.BACK_SLASH,
    };
    const winSim = simulateLaserBeam(LAB_PUZZLE_CONFIG, winningOrientations);
    expect(winSim.targetReached).toBe(true);
    expect(winSim.terminationReason).toBe('target');
    expect(winSim.path[winSim.path.length - 1]).toEqual({ row: 4, col: 4 });

    // Cycle-detection board: beam starts inside a 4-mirror closed loop [1,3](\)->[3,3](/)->[3,1](\)->[1,1](/)->[1,3]
    const _ = LabTileType.EMPTY;
    const M = LabTileType.MIRROR;
    const O = LabTileType.OBSTACLE;
    const T = LabTileType.TARGET;
    const loopBoard: LabPuzzleConfig = {
      id: 'loop-test',
      rows: 5,
      cols: 5,
      maxRotations: 8,
      emitter: { row: 1, col: 2 },
      emitterDirection: LaserDirection.RIGHT,
      target: { row: 0, col: 0 },
      obstacles: [{ row: 4, col: 4 }],
      mirrors: [
        { id: 'M1', row: 1, col: 3, initialOrientation: MirrorOrientation.BACK_SLASH, label: 'M1' },
        { id: 'M2', row: 3, col: 3, initialOrientation: MirrorOrientation.FORWARD_SLASH, label: 'M2' },
        { id: 'M3', row: 3, col: 1, initialOrientation: MirrorOrientation.BACK_SLASH, label: 'M3' },
      ],
      grid: [
        [T, _, _, _, _],
        [_, M, _, M, _],
        [_, _, _, _, _],
        [_, M, _, M, _],
        [_, _, _, _, O],
      ],
    };
    const loopOrientations = {
      '1,3': MirrorOrientation.BACK_SLASH,
      '3,3': MirrorOrientation.FORWARD_SLASH,
      '3,1': MirrorOrientation.BACK_SLASH,
      '1,1': MirrorOrientation.FORWARD_SLASH,
    };
    const loopSim = simulateLaserBeam(loopBoard, loopOrientations);
    expect(loopSim.loopDetected).toBe(true);
    expect(loopSim.terminationReason).toBe('loop');
    expect(loopSim.targetReached).toBe(false);
  });

  it('consumes 1 rotation only on mirrors, ignores non-mirrors, blocks paused input, and succeeds on 8th rotation', () => {
    let state = beginLaboratoryChallenge(
      createInitialLaboratoryState(1_000),
      1_100,
    );

    // Non-mirror clicks consume 0 rotations
    const emptyClick = rotateLabMirror(state, 0, 0, 1_200);
    expect(emptyClick.ok).toBe(false);
    expect(emptyClick.state.rotationsRemaining).toBe(8);
    expect(emptyClick.state.rotationsUsed).toBe(0);

    const obstacleClick = rotateLabMirror(state, 1, 1, 1_250);
    expect(obstacleClick.ok).toBe(false);
    expect(obstacleClick.state.rotationsRemaining).toBe(8);

    // Pause blocks mirror rotation
    state = pauseLaboratoryChallenge(state);
    expect(rotateLabMirror(state, 2, 2, 1_300).ok).toBe(false);
    state = resumeLaboratoryChallenge(state);

    // Generic 2-mirror board to verify winning on exact 8th rotation
    const _ = LabTileType.EMPTY;
    const E = LabTileType.EMITTER;
    const M = LabTileType.MIRROR;
    const O = LabTileType.OBSTACLE;
    const T = LabTileType.TARGET;
    const parityBoard: LabPuzzleConfig = {
      id: 'eighth-rot-board',
      rows: 5,
      cols: 5,
      maxRotations: 8,
      emitter: { row: 2, col: 0 },
      emitterDirection: LaserDirection.RIGHT,
      target: { row: 0, col: 4 },
      obstacles: [{ row: 4, col: 0 }],
      mirrors: [
        { id: 'M1', row: 2, col: 2, initialOrientation: MirrorOrientation.BACK_SLASH, label: 'M1' },
        { id: 'M2', row: 0, col: 2, initialOrientation: MirrorOrientation.BACK_SLASH, label: 'M2' },
      ],
      grid: [
        [_, _, M, _, T],
        [_, _, _, _, _],
        [E, _, M, _, _],
        [_, _, _, _, _],
        [O, _, _, _, _],
      ],
    };
    let pState = beginLaboratoryChallenge(
      createInitialLaboratoryState(1_000, parityBoard),
      1_100,
    );
    // Flip M1 7 times (ends on '/' after 7th flip), then flip M2 on 8th rotation ('/') -> hits [0,4] T!
    for (let i = 0; i < 7; i += 1) {
      pState = rotateLabMirror(pState, 2, 2, 2_000 + i * 10, parityBoard).state;
    }
    expect(pState.rotationsRemaining).toBe(1);
    expect(pState.attemptStatus).toBe('active');

    const eighthWin = rotateLabMirror(pState, 0, 2, 3_000, parityBoard);
    expect(eighthWin.ok).toBe(true);
    expect(eighthWin.newlyCompleted).toBe(true);
    expect(eighthWin.state.rotationsRemaining).toBe(0);
    expect(eighthWin.state.completed).toBe(true);
  });

  it('triggers failure on rotation exhaustion when unsolved, preserves penalties on retry, and clamps score [0, 100]', () => {
    let state = beginLaboratoryChallenge(
      createInitialLaboratoryState(1_000),
      1_100,
    );

    // Flip M1 8 times -> 0 rotations left, target NOT hit -> FAILED
    for (let i = 0; i < 8; i += 1) {
      state = rotateLabMirror(state, 2, 2, 2_000 + i * 10).state;
    }
    expect(state.rotationsRemaining).toBe(0);
    expect(state.challengeState).toBe('FAILED');
    expect(state.failedAttempts).toBe(1);

    // Cannot rotate after failure
    expect(rotateLabMirror(state, 0, 2, 3_000).ok).toBe(false);

    // Retry restores initial mirror angles & 8 rotations, retains failedAttempts = 1
    const retryRes = retryLaboratoryAttempt(state, 4_000, { voluntaryRestart: false });
    expect(retryRes.ok).toBe(true);
    expect(retryRes.state.rotationsRemaining).toBe(8);
    expect(retryRes.state.rotationsUsed).toBe(0);
    expect(retryRes.state.failedAttempts).toBe(1);
    expect(retryRes.state.mirrorOrientations).toEqual(
      createInitialMirrorOrientations(LAB_PUZZLE_CONFIG),
    );

    // Score checks (Task 12 example: min 3, actual 5, failed 1 -> 80)
    expect(calculateLabScore(3, 0)).toBe(100);
    expect(calculateLabScore(5, 1)).toBe(80);
    expect(calculateLabScore(8, 10)).toBe(0);
    expect(calculateLabScore(1, -2)).toBe(100);

    // Refresh persistence preserves mirror orientations, rotations, and penalties
    const progressed = rotateLabMirror(retryRes.state, 2, 2, 4_100).state;
    const restored = normalizePersistedLaboratoryState(
      JSON.parse(JSON.stringify(progressed)),
    );
    expect(restored.rotationsUsed).toBe(1);
    expect(restored.rotationsRemaining).toBe(7);
    expect(restored.failedAttempts).toBe(1);
    expect(restored.mirrorOrientations[coordKey(2, 2)]).toBe(
      MirrorOrientation.FORWARD_SLASH,
    );
  });
});

describe('Science Laboratory Zustand Store Integration', () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
    useGameStore.getState().registerPlayer('LabTester', 'maya');
    useGameStore.getState().completeIntroduction();
    useGameStore.setState({ gameVersion: '1.0.0-mvp' });

    const store = useGameStore.getState();

    // Level 1 (Classroom -> 95 pts)
    store.enterClassroom();
    store.revealClassroomHintAction('blackboard');
    store.submitClassroomAnswerAction('blackboard', 'clock');
    store.submitClassroomAnswerAction('notebook', 'piano');
    store.submitClassroomAnswerAction('textbook', 'towel');
    store.openTeacherDrawerAction();
    store.collectClassroomKeyAction();
    store.unlockClassroomDoorAction();

    // Level 2 (Library -> 100 pts)
    store.enterLibraryAction();
    for (let r = 1; r <= 3; r += 1) {
      if (r === 1) store.beginLibraryChallengeAction('l2-r1');
      else store.continueLibraryRoundAction(`l2-r${r}`);
      const dl = useGameStore.getState().library.revealDeadline!;
      useGameStore.setState((s) => ({
        library: reconcileLibraryClock(s.library, dl + 100),
      }));
      for (const sym of useGameStore.getState().library.currentSequence) {
        store.appendLibrarySymbolAction(sym);
      }
      store.submitLibrarySequenceAction();
    }
    store.completeLibraryDoorExitAction();

    // Level 3 (Corridor -> 100 pts)
    store.enterCorridorAction();
    store.beginCorridorChallengeAction();
    const safeRoute: CorridorDirection[] = [
      'right', 'down', 'down', 'left', 'down', 'down',
      'right', 'right', 'down', 'right', 'right', 'down', 'right', 'right',
    ];
    for (const d of safeRoute) {
      useGameStore.setState((s) => ({
        corridor: moveCorridorPlayer(
          s.corridor,
          d,
          Date.now(),
          CORRIDOR_MAZE_CONFIG,
        ).state,
      }));
      // Also trigger store completion on final step cleanly via store action
    }
    // Let's re-run final corridor completion via store action for clean store state:
    useGameStore.setState((s) => ({
      corridor: beginCorridorChallenge(
        {
          ...s.corridor,
          completed: false,
          attemptStatus: 'active',
          challengeState: 'ACTIVE',
          playerRow: 6,
          playerCol: 5,
          moves: 13,
          energy: 11,
          hasKey: true,
        },
        Date.now(),
      ),
    }));
    useGameStore.getState().moveCorridorPlayerAction('right');
  });

  it('unlocks Main Gate only after Level 4 completion, preserves Levels 1-3 scores, caps total <= 400, and prevents duplicate awards', () => {
    let store = useGameStore.getState();
    expect(store.levelScores[1]).toBe(95);
    expect(store.levelScores[2]).toBe(100);
    expect(store.levelScores[3]).toBe(100);
    expect(store.mainGateUnlocked).toBe(false);
    expect(store.completedLevels).toEqual([1, 2, 3]);

    store.enterLaboratoryAction();
    store.beginLaboratoryChallengeAction();

    // Solve with 5 rotations (1 extra toggle pair on M1) => 100 - 2*5 = 90 pts
    store.rotateLabMirrorAction(2, 2); // M1 -> /
    store.rotateLabMirrorAction(2, 2); // M1 -> \
    store.rotateLabMirrorAction(2, 2); // M1 -> / (3)
    store.rotateLabMirrorAction(0, 2); // M2 -> / (4)
    const winRes = store.rotateLabMirrorAction(0, 4); // M3 -> \ (5) => WIN!

    expect(winRes.ok).toBe(true);
    expect(winRes.newlyCompleted).toBe(true);

    store = useGameStore.getState();
    expect(store.laboratory.completed).toBe(true);
    expect(store.laboratory.securityUnlocked).toBe(true);
    expect(store.levelScores[1]).toBe(95);
    expect(store.levelScores[2]).toBe(100);
    expect(store.levelScores[3]).toBe(100);
    expect(store.levelScores[4]).toBe(90);
    expect(store.totalScore).toBe(385);
    expect(store.totalScore).toBeLessThanOrEqual(400);
    expect(store.completedLevels).toEqual([1, 2, 3, 4]);
    expect(store.mainGateUnlocked).toBe(true);
    // Final escape sequence in M2.7 has not been run yet
    expect(store.gameStatus).toBe('in_progress');

    // Duplicate rotation after completion cannot alter score or completedLevels
    expect(store.rotateLabMirrorAction(2, 2).ok).toBe(false);
    expect(useGameStore.getState().totalScore).toBe(385);
    expect(useGameStore.getState().completedLevels).toEqual([1, 2, 3, 4]);
  });
});
