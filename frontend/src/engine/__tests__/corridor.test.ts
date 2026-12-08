import { beforeEach, describe, expect, it } from 'vitest';
import { CORRIDOR_MAZE_CONFIG } from '@/data';
import {
  beginCorridorChallenge,
  calculateCorridorScore,
  CORRIDOR_MINIMUM_SAFE_MOVES,
  createInitialCorridorState,
  moveCorridorPlayer,
  normalizePersistedCorridorState,
  pauseCorridorChallenge,
  resumeCorridorChallenge,
  retryCorridorAttempt,
  solveCorridorMaze,
  validateCorridorMazeConfig,
  VERIFIED_CORRIDOR_SOLUTION,
} from '@/engine';
import { reconcileLibraryClock } from '@/engine';
import { useGameStore } from '@/stores';
import type { CorridorDirection } from '@/types';

const SAFE_ROUTE: readonly CorridorDirection[] = [
  'right',
  'down',
  'down',
  'left',
  'down',
  'down',
  'right',
  'right',
  'down',
  'right',
  'right',
  'down',
  'right',
  'right',
];

describe('Corridor Maze Configuration & BFS Solver', () => {
  it('validates the 7x7 corridor maze invariants and verifies solvability within 24 energy', () => {
    const validation = validateCorridorMazeConfig(CORRIDOR_MAZE_CONFIG);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);

    const solution = solveCorridorMaze(CORRIDOR_MAZE_CONFIG);
    expect(solution.valid).toBe(true);
    expect(solution.solvable).toBe(true);
    expect(solution.minimumSafeMoves).toBe(14);
    expect(solution.shortestPath).toEqual(SAFE_ROUTE);
    expect(solution.remainingEnergy).toBe(10);
    expect(solution.finalNoise).toBe(0);
    expect(VERIFIED_CORRIDOR_SOLUTION.minimumSafeMoves).toBe(14);
  });

  it('supports movement in all four cardinal directions and rejects invalid directions, walls, and boundaries at zero energy cost', () => {
    let state = beginCorridorChallenge(
      createInitialCorridorState(1_000),
      1_100,
    );

    // Boundary up/left from [0,0] rejected with 0 cost
    const upBound = moveCorridorPlayer(state, 'up', 1_200);
    expect(upBound.ok).toBe(false);
    expect(upBound.state.energy).toBe(24);
    expect(upBound.state.moves).toBe(0);

    const leftBound = moveCorridorPlayer(upBound.state, 'left', 1_300);
    expect(leftBound.ok).toBe(false);
    expect(leftBound.state.energy).toBe(24);

    // Wall below [0,0] ([1,0]) rejected with 0 cost
    const downWall = moveCorridorPlayer(leftBound.state, 'down', 1_400);
    expect(downWall.ok).toBe(false);
    expect(downWall.state.energy).toBe(24);

    // Invalid/diagonal runtime direction rejected cleanly
    const diagAttempt = moveCorridorPlayer(
      downWall.state,
      'up-left' as unknown as CorridorDirection,
      1_500,
    );
    expect(diagAttempt.ok).toBe(false);
    expect(diagAttempt.state.energy).toBe(24);

    // Valid Right -> Down -> Up -> Left cycle exercises all 4 cardinal directions
    state = moveCorridorPlayer(diagAttempt.state, 'right', 1_600).state; // [0,1]
    expect([state.playerRow, state.playerCol, state.energy, state.moves]).toEqual([0, 1, 23, 1]);

    state = moveCorridorPlayer(state, 'down', 1_700).state; // [1,1]
    expect([state.playerRow, state.playerCol, state.energy, state.moves]).toEqual([1, 1, 22, 2]);

    state = moveCorridorPlayer(state, 'up', 1_800).state; // [0,1]
    expect([state.playerRow, state.playerCol, state.energy, state.moves]).toEqual([0, 1, 21, 3]);

    state = moveCorridorPlayer(state, 'left', 1_900).state; // [0,0]
    expect([state.playerRow, state.playerCol, state.energy, state.moves]).toEqual([0, 0, 20, 4]);
  });

  it('prevents moving while paused and resumes cleanly', () => {
    let state = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);
    state = pauseCorridorChallenge(state);
    expect(state.challengeState).toBe('PAUSED');

    const blocked = moveCorridorPlayer(state, 'right', 1_200);
    expect(blocked.ok).toBe(false);
    expect(blocked.state.energy).toBe(24);

    state = resumeCorridorChallenge(state);
    expect(state.challengeState).toBe('ACTIVE');
    expect(moveCorridorPlayer(state, 'right', 1_300).ok).toBe(true);
  });

  it('triggers trap extra energy (-3) and noise (+3) and wakes guardian when noise >= 6', () => {
    let state = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);

    // Move to trap [2,5]: R D D R R R => 6 moves (18 energy, 0 noise), then trap [2,5] costs 1+3=4 energy -> 14 energy, +3 noise
    const pathToTrap: CorridorDirection[] = [
      'right', // [0,1] move 1
      'down', // [1,1] move 2
      'down', // [2,1] move 3
      'right', // [2,2] move 4
      'right', // [2,3] move 5
      'down', // [3,3] move 6
      'right', // [3,4] move 7
      'right', // [3,5] move 8
      'up', // [2,5] TRAP move 9 -> -4 energy (24-8-4 = 12), +3 noise
    ];
    for (let i = 0; i < pathToTrap.length; i += 1) {
      const res = moveCorridorPlayer(state, pathToTrap[i], 2_000 + i * 100);
      state = res.state;
      if (i === pathToTrap.length - 1) {
        expect(res.trapTriggered).toBe(true);
      }
    }

    expect(state.trapEncounters).toBe(1);
    expect(state.noise).toBe(3);
    expect(state.energy).toBe(12);

    // Move down to [3,5] (not adjacent to [4,6]), then right to [3,6] (adjacent to [4,6] => +2 noise = 5 < 6!)
    state = moveCorridorPlayer(state, 'down', 3_000).state; // [3,5]
    const adjRes = moveCorridorPlayer(state, 'right', 3_100); // [3,6]
    expect(adjRes.monsterNearby).toBe(true);
    expect(adjRes.state.noise).toBe(5);
    expect(adjRes.state.challengeState).toBe('ACTIVE');

    // Step left to [3,5] then down to [4,5] (adjacent to [4,6] => +2 noise = 7 >= 6 => Monster Awakened failure!)
    state = moveCorridorPlayer(adjRes.state, 'left', 3_200).state;
    const wakeRes = moveCorridorPlayer(state, 'down', 3_300);
    expect(wakeRes.ok).toBe(false);
    expect(wakeRes.failedNow).toBe(true);
    expect(wakeRes.state.failureReason).toBe('monster_awakened');
    expect(wakeRes.state.monsterAwakened).toBe(true);
    expect(wakeRes.state.failedAttempts).toBe(1);
    expect(wakeRes.state.challengeState).toBe('FAILED');

    // Movement frozen after failure
    expect(moveCorridorPlayer(wakeRes.state, 'left', 3_400).ok).toBe(false);
  });

  it('fails immediately upon stepping directly onto the sleeping monster tile [4,6]', () => {
    let state = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);
    const toAdjacent: CorridorDirection[] = [
      'right',
      'down',
      'down',
      'right',
      'right',
      'down',
      'right',
      'right',
      'right', // [3,6]
    ];
    for (const d of toAdjacent) {
      state = moveCorridorPlayer(state, d, 2_000).state;
    }

    const collide = moveCorridorPlayer(state, 'down', 3_000); // [4,6] MONSTER
    expect(collide.ok).toBe(false);
    expect(collide.failedNow).toBe(true);
    expect(collide.state.failureReason).toBe('monster_collision');
    expect(collide.state.monsterAwakened).toBe(true);
    expect(collide.state.failedAttempts).toBe(1);
  });

  it('fails on energy exhaustion when reaching 0 away from unlocked exit, yet succeeds at 0 energy on unlocked exit step', () => {
    // 1. Burn energy cleanly back and forth until 0
    let exhaustState = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);
    for (let i = 0; i < 23; i += 1) {
      exhaustState = moveCorridorPlayer(
        exhaustState,
        i % 2 === 0 ? 'right' : 'left',
        2_000 + i * 10,
      ).state;
    }
    expect(exhaustState.energy).toBe(1);
    const finalDrain = moveCorridorPlayer(exhaustState, 'left', 3_000);
    expect(finalDrain.ok).toBe(false);
    expect(finalDrain.failedNow).toBe(true);
    expect(finalDrain.state.energy).toBe(0);
    expect(finalDrain.state.failureReason).toBe('energy_exhausted');

    // 2. Arrive at [6,5] with Security Key and exactly 1 energy -> stepping right to [6,6] succeeds at 0 energy!
    let exactZeroState = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);
    // 10 waste steps (L/R pairs at [0,0]<->[0,1]) + 13 moves to [6,5] => 23 moves used => 1 energy remaining!
    for (let i = 0; i < 10; i += 1) {
      exactZeroState = moveCorridorPlayer(
        exactZeroState,
        i % 2 === 0 ? 'right' : 'left',
        4_000 + i * 10,
      ).state;
    }
    for (let i = 0; i < SAFE_ROUTE.length - 1; i += 1) {
      exactZeroState = moveCorridorPlayer(
        exactZeroState,
        SAFE_ROUTE[i],
        5_000 + i * 10,
      ).state;
    }
    expect(exactZeroState.hasKey).toBe(true);
    expect(exactZeroState.energy).toBe(1);

    const exactExit = moveCorridorPlayer(exactZeroState, 'right', 6_000);
    expect(exactExit.ok).toBe(true);
    expect(exactExit.newlyCompleted).toBe(true);
    expect(exactExit.state.completed).toBe(true);
    expect(exactExit.state.energy).toBe(0);
  });

  it('keeps Exit locked without Security Key (0 energy cost) and handles changing wall [0,4] safely without trapping the player', () => {
    let state = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);

    // Approach [6,6] skipping key [4,1]:
    // [0,0]->R[0,1]->D[1,1]->D[2,1]->R[2,2]->R[2,3]->D[3,3]->R[3,4]->R[3,5]->D[4,5]->D[5,5]->D[6,5]
    const routeWithoutKey: CorridorDirection[] = [
      'right', 'down', 'down', 'right', 'right', 'down', 'right', 'right', 'down', 'down', 'down',
    ];
    for (const d of routeWithoutKey) {
      state = moveCorridorPlayer(state, d, 2_000).state;
    }
    expect([state.playerRow, state.playerCol, state.hasKey]).toEqual([6, 5, false]);
    const energyBefore = state.energy;
    const lockedExitAttempt = moveCorridorPlayer(state, 'right', 2_200); // [6,6] EXIT without key
    expect(lockedExitAttempt.ok).toBe(false);
    expect(lockedExitAttempt.state.completed).toBe(false);
    expect(lockedExitAttempt.state.energy).toBe(energyBefore);

    // Test changing wall [0,4]: closes after 4 moves when unoccupied, NEVER closes while occupied at move 4, defers until vacated
    let cwState = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);
    // Walk to [0,4] in 7 moves? Let's reach [0,3] at move 6, then step ONTO [0,4] at move 7 (or reach [0,3] at move 3 and step ONTO [0,4] at move 4!):
    // Path to [0,3]: R(0,1 -> m1), D(1,1 -> m2), D(2,1 -> m3), R(2,2 -> m4 wall [0,4] closes!), R(2,3 -> m5), U(1,3 -> m6), U(0,3 -> m7) -> wall still closed! Move right to [0,4] at m8? Wait: at m7 wall is closed!
    const pathNearGate: CorridorDirection[] = [
      'right', 'down', 'down', 'right', 'right', 'up', 'up',
    ]; // 7 moves -> lands on [0,3] with changingWallClosed = true (moves = 7, floor(7/4)%2 === 1)
    for (const d of pathNearGate) {
      cwState = moveCorridorPlayer(cwState, d, 3_000).state;
    }
    expect(cwState.moves).toBe(7);
    expect(cwState.changingWallClosed).toBe(true);

    // Attempting to step into closed [0,4] at move 7 is blocked at 0 cost
    const blockedGate = moveCorridorPlayer(cwState, 'right', 3_100);
    expect(blockedGate.ok).toBe(false);
    expect(blockedGate.state.energy).toBe(cwState.energy);

    // Burn 1 move down->[1,3] (move 8 => opens gate!), then up->[0,3] (move 9 => open!), then right->[0,4] (move 10 => open!), wait at move 11 right->[0,5], back left->[0,4] at move 12 (odd phase 3 -> normally closed! Wait at move 11 [0,5] let's test standing on [0,4] across move 12!)
    cwState = moveCorridorPlayer(cwState, 'down', 3_200).state; // m8: opens!
    expect(cwState.changingWallClosed).toBe(false);
    cwState = moveCorridorPlayer(cwState, 'up', 3_300).state; // m9: [0,3], open
    cwState = moveCorridorPlayer(cwState, 'right', 3_400).state; // m10: ON [0,4], open
    cwState = moveCorridorPlayer(cwState, 'right', 3_500).state; // m11: [0,5], open
    cwState = moveCorridorPlayer(cwState, 'left', 3_600).state; // m12: ON [0,4] AT PHASE TRANSITION! Must stay open while occupied!
    expect([cwState.playerRow, cwState.playerCol, cwState.moves]).toEqual([0, 4, 12]);
    expect(cwState.changingWallClosed).toBe(false);

    // Vacating [0,4] at move 13 (odd phase!) closes [0,4] behind player
    cwState = moveCorridorPlayer(cwState, 'left', 3_700).state;
    expect(cwState.changingWallClosed).toBe(true);
  });

  it('calculates corridor score accurately and prevents duplicate penalty charges on post-failure retry', () => {
    expect(calculateCorridorScore(14, 0, 0, CORRIDOR_MINIMUM_SAFE_MOVES)).toBe(100);
    expect(calculateCorridorScore(16, 1, 1, CORRIDOR_MINIMUM_SAFE_MOVES)).toBe(81);
    expect(calculateCorridorScore(40, 5, 5, CORRIDOR_MINIMUM_SAFE_MOVES)).toBe(0);
    expect(calculateCorridorScore(10, -1, -2, CORRIDOR_MINIMUM_SAFE_MOVES)).toBe(100);

    const state = beginCorridorChallenge(createInitialCorridorState(1_000), 1_100);
    // Trigger failure once via voluntary restart
    const restart1 = retryCorridorAttempt(state, 1_200, { voluntaryRestart: true });
    expect(restart1.ok).toBe(true);
    expect(restart1.state.failedAttempts).toBe(1);
    expect(restart1.state.energy).toBe(24);
    expect(restart1.state.moves).toBe(0);
    expect(restart1.state.hasKey).toBe(false);

    // Retry after an already penalized failure does not double-charge
    const failedState = { ...restart1.state, attemptStatus: 'failed' as const, challengeState: 'FAILED' as const, failedAttempts: 2, penalizedAttemptId: restart1.state.attemptId };
    const retryAfterFail = retryCorridorAttempt(failedState, 1_300, { voluntaryRestart: false });
    expect(retryAfterFail.ok).toBe(true);
    expect(retryAfterFail.state.failedAttempts).toBe(2);

    // Refresh round-trip sanitization preserves penalties & progress safely
    const refreshed = normalizePersistedCorridorState(
      JSON.parse(JSON.stringify(retryAfterFail.state)),
    );
    expect(refreshed.failedAttempts).toBe(2);
    expect(refreshed.energy).toBe(24);
  });
});

describe('Corridor Zustand Store Integration', () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
    useGameStore.getState().registerPlayer('CorridorTester', 'maya');
    useGameStore.getState().completeIntroduction();
    useGameStore.setState({ gameVersion: '1.0.0-mvp' });

    // Level 1 (Classroom -> 95 pts: 1 hint)
    const store = useGameStore.getState();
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
      if (r === 1) {
        store.beginLibraryChallengeAction('lib-r1');
      } else {
        store.continueLibraryRoundAction(`lib-r${r}`);
      }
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
  });

  it('keeps Science Lab locked until Corridor is completed, preserves prior room scores, handles retry inventory cleanly, and awards Corridor points once', () => {
    let store = useGameStore.getState();
    expect(store.levelScores[1]).toBe(95);
    expect(store.levelScores[2]).toBe(100);
    expect(store.unlockedLevels).toEqual([1, 2, 3]);

    // Level 4 locked initially
    store.setCurrentLevel(4);
    expect(useGameStore.getState().currentLevel).toBe(3);

    store.enterCorridorAction();
    store.beginCorridorChallengeAction();

    // Collect key [4,1] via first 7 safe moves -> then trigger voluntary restart to verify key removal from inventory
    for (let i = 0; i < 7; i += 1) {
      store.moveCorridorPlayerAction(SAFE_ROUTE[i]);
    }
    expect(useGameStore.getState().corridor.hasKey).toBe(true);
    expect(useGameStore.getState().inventory).toContain('security_key');

    // Return to map & verify progress preserved
    store.setCurrentLevel(2);
    expect(useGameStore.getState().corridor.hasKey).toBe(true);
    expect(useGameStore.getState().corridor.moves).toBe(7);
    store.setCurrentLevel(3);

    // Voluntary restart -> resets key in inventory (-10 penalty), keeps classroom_key & library_pass
    store.retryCorridorAttemptAction({ voluntaryRestart: true });
    expect(useGameStore.getState().corridor.hasKey).toBe(false);
    expect(useGameStore.getState().corridor.failedAttempts).toBe(1);
    expect(useGameStore.getState().inventory).toEqual([
      'classroom_key',
      'library_pass',
    ]);

    // Walk full safe 14-move route -> completes Level 3 with 100 - 10 = 90 points!
    for (const d of SAFE_ROUTE) {
      store.moveCorridorPlayerAction(d);
    }

    store = useGameStore.getState();
    expect(store.corridor.completed).toBe(true);
    expect(store.levelScores[1]).toBe(95);
    expect(store.levelScores[2]).toBe(100);
    expect(store.levelScores[3]).toBe(90);
    expect(store.totalScore).toBe(285);
    expect(store.completedLevels).toEqual([1, 2, 3]);
    expect(store.unlockedLevels).toEqual([1, 2, 3, 4]);
    expect(store.currentLevel).toBe(4);
    expect(store.inventory).toEqual([
      'classroom_key',
      'library_pass',
      'security_key',
    ]);

    // Repeated move after completion cannot alter score or add duplicate key/level entries
    expect(store.moveCorridorPlayerAction('left').ok).toBe(false);
    expect(useGameStore.getState().totalScore).toBe(285);
    expect(useGameStore.getState().completedLevels).toEqual([1, 2, 3]);
  });
});
