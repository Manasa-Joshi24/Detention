import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  LIBRARY_ROUND_CONFIGS,
  LIBRARY_SYMBOL_IDS,
} from '@/data';
import {
  appendLibrarySymbolInput,
  beginLibraryChallenge,
  calculateLibraryScore,
  clearLibrarySymbolInput,
  completeLibraryDoorExit,
  continueToNextLibraryRound,
  createInitialLibraryState,
  generateLibrarySequence,
  getLibraryRoundConfig,
  normalizePersistedLibraryState,
  pauseLibraryChallenge,
  reconcileLibraryClock,
  resumeLibraryChallenge,
  retryLibraryRound,
  submitLibrarySequence,
  undoLibrarySymbolInput,
} from '@/engine';
import { useGameStore } from '@/stores';

describe('Library Memory Challenge Pure Engine', () => {
  it('generates sequences of exact requested lengths using only allowed symbols', () => {
    for (const cfg of LIBRARY_ROUND_CONFIGS) {
      const seq = generateLibrarySequence(
        cfg.sequenceLength,
        `test-seed-r${cfg.round}`,
      );
      expect(seq).toHaveLength(cfg.sequenceLength);
      for (const sym of seq) {
        expect(LIBRARY_SYMBOL_IDS).toContain(sym);
      }
    }
  });

  it('produces reproducible sequences for identical seeds', () => {
    const first = generateLibrarySequence(5, 'reproducible-seed-42');
    const second = generateLibrarySequence(5, 'reproducible-seed-42');
    const third = generateLibrarySequence(5, 'different-seed-99');

    expect(first).toEqual(second);
    expect(first).not.toEqual(third);
  });

  it('increases difficulty accurately across Rounds 1, 2, and 3', () => {
    const r1 = getLibraryRoundConfig(1);
    const r2 = getLibraryRoundConfig(2);
    const r3 = getLibraryRoundConfig(3);

    expect(r1).toMatchObject({
      round: 1,
      sequenceLength: 3,
      memoriseSeconds: 3,
      answerSeconds: 20,
    });
    expect(r2).toMatchObject({
      round: 2,
      sequenceLength: 4,
      memoriseSeconds: 4,
      answerSeconds: 20,
    });
    expect(r3).toMatchObject({
      round: 3,
      sequenceLength: 5,
      memoriseSeconds: 5,
      answerSeconds: 25,
    });
  });

  it('disables input during READY, SHOW_SEQUENCE, and PAUSED phases and prevents overflow past sequenceLength', () => {
    const t0 = 10_000;
    let state = beginLibraryChallenge(
      createInitialLibraryState(),
      'sess-1',
      t0,
      'seed-lock',
    ).state;

    // READY (0..3s)
    expect(state.challengeState).toBe('READY');
    expect(appendLibrarySymbolInput(state, 'star', t0 + 1_000).ok).toBe(false);

    // SHOW_SEQUENCE (3..6s)
    state = reconcileLibraryClock(state, t0 + 3_500);
    expect(state.challengeState).toBe('SHOW_SEQUENCE');
    expect(appendLibrarySymbolInput(state, 'moon', t0 + 4_000).ok).toBe(false);

    // PLAYER_INPUT (6..26s)
    state = reconcileLibraryClock(state, t0 + 6_500);
    expect(state.challengeState).toBe('PLAYER_INPUT');

    // PAUSED blocks input without altering deadlines
    const origDeadline = state.answerDeadline;
    const paused = pauseLibraryChallenge(state, t0 + 7_000);
    expect(paused.challengeState).toBe('PAUSED');
    expect(paused.answerDeadline).toBe(origDeadline);
    expect(appendLibrarySymbolInput(paused, 'star', t0 + 7_100).ok).toBe(false);

    // Resume before deadline restores PLAYER_INPUT
    state = resumeLibraryChallenge(paused, t0 + 8_000);
    expect(state.challengeState).toBe('PLAYER_INPUT');

    // Fill 3 slots -> 4th rejected cleanly
    state = appendLibrarySymbolInput(state, 'star', t0 + 8_100).state;
    state = appendLibrarySymbolInput(state, 'moon', t0 + 8_200).state;
    state = appendLibrarySymbolInput(state, 'diamond', t0 + 8_300).state;
    const overflow = appendLibrarySymbolInput(state, 'clover', t0 + 8_400);
    expect(overflow.ok).toBe(false);
    expect(overflow.state.playerInput).toHaveLength(3);
  });

  it('supports Undo and Clear without deducting points', () => {
    const t0 = 10_000;
    let state = beginLibraryChallenge(
      createInitialLibraryState(),
      'sess-1',
      t0,
      'seed-undo',
    ).state;
    state = reconcileLibraryClock(state, t0 + 6_500);

    state = appendLibrarySymbolInput(state, 'star', t0 + 6_600).state;
    state = appendLibrarySymbolInput(state, 'moon', t0 + 6_700).state;
    expect(state.playerInput).toEqual(['star', 'moon']);

    state = undoLibrarySymbolInput(state, t0 + 6_800).state;
    expect(state.playerInput).toEqual(['star']);

    state = clearLibrarySymbolInput(state, t0 + 6_900).state;
    expect(state.playerInput).toEqual([]);
    expect(state.incorrectAttempts).toBe(0);
    expect(state.timeoutCount).toBe(0);
    expect(calculateLibraryScore(state.incorrectAttempts, state.timeoutCount)).toBe(100);
  });

  it('accepts exact order and rejects wrong sequences or same symbols in wrong order (-10 once)', () => {
    const t0 = 20_000;
    let state = beginLibraryChallenge(
      createInitialLibraryState(),
      'sess-2',
      t0,
      'seed-order',
    ).state;
    state = reconcileLibraryClock(state, t0 + 6_100);

    const target = [...state.currentSequence];
    // Guarantee a wrong order (or swap/alter first element if all elements identical)
    const wrongOrder = [...target].reverse();
    if (wrongOrder.every((sym, idx) => sym === target[idx])) {
      wrongOrder[0] = target[0] === 'star' ? 'moon' : 'star';
    }

    for (let i = 0; i < wrongOrder.length; i += 1) {
      state = appendLibrarySymbolInput(state, wrongOrder[i], t0 + 6_200 + i).state;
    }

    const failRes = submitLibrarySequence(state, t0 + 7_000);
    expect(failRes.ok).toBe(false);
    expect(failRes.penaltyApplied).toBe(10);
    expect(failRes.state.challengeState).toBe('ROUND_FAILED');
    expect(failRes.state.incorrectAttempts).toBe(1);

    // Rapid duplicate submit cannot double-charge
    const dupFail = submitLibrarySequence(failRes.state, t0 + 7_050);
    expect(dupFail.ok).toBe(false);
    expect(dupFail.penaltyApplied).toBe(0);
    expect(dupFail.state.incorrectAttempts).toBe(1);

    // Retry generates new sequence & preserves penalty
    const retryRes = retryLibraryRound(
      failRes.state,
      'sess-2',
      t0 + 8_000,
      'seed-retry-2',
    );
    expect(retryRes.ok).toBe(true);
    state = reconcileLibraryClock(retryRes.state, t0 + 8_000 + 6_100);
    expect(state.incorrectAttempts).toBe(1);
    expect(state.currentSeed).toBe('seed-retry-2');

    // Enter exact target sequence -> succeeds with 90 score
    for (let i = 0; i < state.currentSequence.length; i += 1) {
      state = appendLibrarySymbolInput(
        state,
        state.currentSequence[i],
        t0 + 14_200 + i,
      ).state;
    }
    const passRes = submitLibrarySequence(state, t0 + 15_000);
    expect(passRes.ok).toBe(true);
    expect(passRes.state.challengeState).toBe('ROUND_SUCCESS');
    expect(passRes.state.completedRounds).toEqual([1]);
    expect(
      calculateLibraryScore(
        passRes.state.incorrectAttempts,
        passRes.state.timeoutCount,
      ),
    ).toBe(90);
  });

  it('penalizes answer timeout exactly once even when paused or refreshed across deadline', () => {
    const t0 = 50_000;
    let state = beginLibraryChallenge(
      createInitialLibraryState(),
      'sess-3',
      t0,
      'seed-timeout',
    ).state;
    const deadline = state.answerDeadline!;

    // Pause during active challenge, then let wall clock pass deadline
    state = pauseLibraryChallenge(state, t0 + 4_000);
    expect(state.answerDeadline).toBe(deadline);

    // Simulate browser refresh + JSON round-trip after deadline expired
    const persisted = normalizePersistedLibraryState(
      JSON.parse(JSON.stringify(state)),
    );
    const afterExpiry = reconcileLibraryClock(persisted, deadline + 500);
    expect(afterExpiry.challengeState).toBe('ROUND_FAILED');
    expect(afterExpiry.timeoutCount).toBe(1);
    expect(afterExpiry.lastFailureReason).toBe('answer_timeout');

    // Second reconciliation or resume cannot double-charge timeout
    const secondCheck = reconcileLibraryClock(afterExpiry, deadline + 5_000);
    const resumed = resumeLibraryChallenge(secondCheck, deadline + 6_000);
    expect(resumed.timeoutCount).toBe(1);
  });

  it('clamps score within [0, 100] and allows finishing even at score 0', () => {
    expect(calculateLibraryScore(0, 0)).toBe(100);
    expect(calculateLibraryScore(2, 1)).toBe(70);
    expect(calculateLibraryScore(9, 4)).toBe(0);
    expect(calculateLibraryScore(-2, -1)).toBe(100);
  });

  it('requires all 3 rounds before unlocking the Library exit door and preserves completed rounds on failure', () => {
    const t0 = 100_000;
    let state = beginLibraryChallenge(
      createInitialLibraryState(),
      'sess-4',
      t0,
      'r1-seed',
    ).state;
    state = reconcileLibraryClock(state, t0 + 6_100);
    for (const sym of state.currentSequence) {
      state = appendLibrarySymbolInput(state, sym, t0 + 6_200).state;
    }
    state = submitLibrarySequence(state, t0 + 7_000).state;
    expect(state.completedRounds).toEqual([1]);

    // Cannot exit after Round 1
    expect(completeLibraryDoorExit(state, t0 + 7_100).ok).toBe(false);

    // Advance to Round 2 and timeout once -> Round 1 must stay completed
    state = continueToNextLibraryRound(state, 'sess-4', t0 + 8_000, 'r2-seed').state;
    state = reconcileLibraryClock(state, state.answerDeadline! + 100);
    expect(state.challengeState).toBe('ROUND_FAILED');
    expect(state.completedRounds).toEqual([1]);

    // Retry Round 2 and succeed
    state = retryLibraryRound(state, 'sess-4', t0 + 40_000, 'r2-retry').state;
    state = reconcileLibraryClock(state, t0 + 47_500);
    for (const sym of state.currentSequence) {
      state = appendLibrarySymbolInput(state, sym, t0 + 47_600).state;
    }
    state = submitLibrarySequence(state, t0 + 48_000).state;
    expect(state.completedRounds).toEqual([1, 2]);
    expect(completeLibraryDoorExit(state, t0 + 48_100).ok).toBe(false);
  });
});

describe('Library Zustand Store Integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T20:00:00Z'));

    useGameStore.getState().resetProgress();
    useGameStore.getState().registerPlayer('LibraryTester', 'maya');
    useGameStore.getState().completeIntroduction();
    useGameStore.setState({ gameVersion: '1.0.0-mvp' });

    // Complete Level 1 (Classroom) with 90 points (1 wrong + 1 hint)
    const store = useGameStore.getState();
    store.enterClassroom();
    store.revealClassroomHintAction('blackboard');
    store.submitClassroomAnswerAction('blackboard', 'wrong');
    store.submitClassroomAnswerAction('blackboard', 'clock');
    store.submitClassroomAnswerAction('notebook', 'piano');
    store.submitClassroomAnswerAction('textbook', 'towel');
    store.openTeacherDrawerAction();
    store.collectClassroomKeyAction();
    store.unlockClassroomDoorAction();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('completes all 3 Library rounds, preserves Classroom score, awards Library points once, unlocks Corridor, and preserves map progress', () => {
    let store = useGameStore.getState();
    expect(store.levelScores[1]).toBe(90);
    expect(store.unlockedLevels).toEqual([1, 2]);

    // Attempt locked Corridor before finishing Library
    store.setCurrentLevel(3);
    expect(useGameStore.getState().currentLevel).toBe(2);

    store.enterLibraryAction();
    expect(useGameStore.getState().library.challengeState).toBe('INTRODUCTION');

    // Begin Round 1 (3s Ready + 3s Memorise = 6s until PLAYER_INPUT)
    store.beginLibraryChallengeAction('store-r1');
    vi.advanceTimersByTime(6_100);
    store.reconcileLibraryClockAction();
    expect(useGameStore.getState().library.challengeState).toBe('PLAYER_INPUT');

    // Submit 1 wrong attempt in Round 1 -> -10 pts
    const r1Seq = useGameStore.getState().library.currentSequence;
    const wrongR1 = [...r1Seq];
    wrongR1[0] = wrongR1[0] === 'star' ? 'moon' : 'star';
    for (const sym of wrongR1) {
      store.appendLibrarySymbolAction(sym);
    }
    expect(store.submitLibrarySequenceAction().ok).toBe(false);
    expect(useGameStore.getState().library.incorrectAttempts).toBe(1);

    // Retry Round 1 and pass
    store.retryLibraryRoundAction('store-r1-retry');
    vi.advanceTimersByTime(6_100);
    store.reconcileLibraryClockAction();
    for (const sym of useGameStore.getState().library.currentSequence) {
      store.appendLibrarySymbolAction(sym);
    }
    expect(store.submitLibrarySequenceAction().ok).toBe(true);

    // Leaving to map preserves Round 1 completion & penalty
    store.setCurrentLevel(1);
    expect(useGameStore.getState().library.completedRounds).toEqual([1]);
    expect(useGameStore.getState().library.incorrectAttempts).toBe(1);
    store.setCurrentLevel(2);

    // Complete Round 2 cleanly (3s Ready + 4s Memorise = 7s)
    store.continueLibraryRoundAction('store-r2');
    vi.advanceTimersByTime(7_100);
    store.reconcileLibraryClockAction();
    for (const sym of useGameStore.getState().library.currentSequence) {
      store.appendLibrarySymbolAction(sym);
    }
    expect(store.submitLibrarySequenceAction().ok).toBe(true);
    expect(useGameStore.getState().unlockedLevels).toEqual([1, 2]);

    // Complete Round 3 cleanly (3s Ready + 5s Memorise = 8s)
    store.continueLibraryRoundAction('store-r3');
    vi.advanceTimersByTime(8_100);
    store.reconcileLibraryClockAction();
    for (const sym of useGameStore.getState().library.currentSequence) {
      store.appendLibrarySymbolAction(sym);
    }
    const r3Pass = store.submitLibrarySequenceAction();
    expect(r3Pass.ok).toBe(true);
    expect(useGameStore.getState().library.doorUnlocked).toBe(true);

    // Exit Library Door -> Level 2 complete, 90 pts awarded, Classroom 90 pts unchanged, Level 3 unlocked
    const exitRes = store.completeLibraryDoorExitAction();
    expect(exitRes.ok).toBe(true);
    expect(exitRes.newlyCompleted).toBe(true);

    store = useGameStore.getState();
    expect(store.levelScores[1]).toBe(90);
    expect(store.levelScores[2]).toBe(90);
    expect(store.totalScore).toBe(180);
    expect(store.completedLevels).toEqual([1, 2]);
    expect(store.unlockedLevels).toEqual([1, 2, 3]);
    expect(store.currentLevel).toBe(3);
    expect(store.inventory).toEqual(['classroom_key', 'library_pass']);

    // Repeat exit cannot award duplicate points
    const replayExit = store.completeLibraryDoorExitAction();
    expect(replayExit.newlyCompleted).toBe(false);
    expect(useGameStore.getState().totalScore).toBe(180);
    expect(useGameStore.getState().completedLevels).toEqual([1, 2]);
    expect(useGameStore.getState().inventory).toEqual([
      'classroom_key',
      'library_pass',
    ]);
  });
});
