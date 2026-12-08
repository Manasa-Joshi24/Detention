import { beforeEach, describe, expect, it } from 'vitest';
import {
  calculateClassroomScore,
  collectClassroomKeyFromDrawer,
  createInitialClassroomState,
  enterClassroomState,
  formatElapsedTime,
  inspectClassroomClue,
  normalizePersistedClassroomState,
  normalizeRiddleAnswer,
  openTeacherDrawer,
  revealClassroomHint,
  submitClassroomAnswer,
  unlockClassroomExitDoor,
} from '@/engine';
import { useGameStore } from '@/stores';

describe('Classroom Pure Engine', () => {
  it('accepts Blackboard, Notebook, and Textbook canonical answers and explicit aliases', () => {
    let state = createInitialClassroomState(1_000);

    const r1 = submitClassroomAnswer(state, 'blackboard', 'clock', 2_000);
    expect(r1.ok).toBe(true);
    state = r1.state;

    const r1Alias = submitClassroomAnswer(
      createInitialClassroomState(1_000),
      'blackboard',
      'a clock',
      2_000,
    );
    expect(r1Alias.ok).toBe(true);

    const r2 = submitClassroomAnswer(state, 'notebook', 'a piano', 3_000);
    expect(r2.ok).toBe(true);
    state = r2.state;

    const r3 = submitClassroomAnswer(state, 'textbook', 'towel', 4_000);
    expect(r3.ok).toBe(true);
    expect(r3.state.solvedIds).toEqual(['blackboard', 'notebook', 'textbook']);
    expect(r3.state.drawerUnlocked).toBe(true);
  });

  it('normalizes case, surrounding whitespace, internal spaces, and terminal punctuation', () => {
    expect(normalizeRiddleAnswer('  A   ClOcK!  ')).toBe('a clock');
    expect(normalizeRiddleAnswer('  PIANO. ')).toBe('piano');
    expect(normalizeRiddleAnswer('ToWeL???')).toBe('towel');

    let state = createInitialClassroomState(1_000);
    state = submitClassroomAnswer(state, 'blackboard', '  A   ClOcK! ', 1_100).state;
    state = submitClassroomAnswer(state, 'notebook', '  PiAnO  ', 1_200).state;
    state = submitClassroomAnswer(state, 'textbook', ' a towel. ', 1_300).state;

    expect(state.solvedIds).toHaveLength(3);
    expect(state.wrongAnswers).toBe(0);
    expect(calculateClassroomScore(state.wrongAnswers, state.hintedIds.length)).toBe(100);
  });

  it('rejects empty or overly long answers without deducting points', () => {
    const state = createInitialClassroomState(1_000);

    const emptyRes = submitClassroomAnswer(state, 'blackboard', '   ', 1_100);
    expect(emptyRes.ok).toBe(false);
    expect(emptyRes.penaltyApplied).toBe(0);
    expect(emptyRes.state.wrongAnswers).toBe(0);

    const longRes = submitClassroomAnswer(
      state,
      'blackboard',
      'a'.repeat(101),
      1_200,
    );
    expect(longRes.ok).toBe(false);
    expect(longRes.penaltyApplied).toBe(0);
    expect(longRes.state.wrongAnswers).toBe(0);
  });

  it('deducts 5 points per wrong answer', () => {
    let state = createInitialClassroomState(1_000);

    const wrong1 = submitClassroomAnswer(state, 'blackboard', 'chair', 1_100);
    expect(wrong1.ok).toBe(false);
    expect(wrong1.penaltyApplied).toBe(5);
    state = wrong1.state;

    const wrong2 = submitClassroomAnswer(state, 'blackboard', 'desk', 1_200);
    expect(wrong2.ok).toBe(false);
    expect(wrong2.penaltyApplied).toBe(5);
    state = wrong2.state;

    expect(state.wrongAnswers).toBe(2);
    expect(calculateClassroomScore(state.wrongAnswers, state.hintedIds.length)).toBe(90);
  });

  it('deducts 5 points on first hint reveal and 0 on repeat hint requests', () => {
    let state = createInitialClassroomState(1_000);

    const firstHint = revealClassroomHint(state, 'notebook', 1_100);
    expect(firstHint.ok).toBe(true);
    expect(firstHint.penaltyApplied).toBe(5);
    state = firstHint.state;

    const repeatHint = revealClassroomHint(state, 'notebook', 1_200);
    expect(repeatHint.ok).toBe(true);
    expect(repeatHint.penaltyApplied).toBe(0);
    expect(repeatHint.state.hintedIds).toEqual(['notebook']);
    expect(
      calculateClassroomScore(
        repeatHint.state.wrongAnswers,
        repeatHint.state.hintedIds.length,
      ),
    ).toBe(95);
  });

  it('prevents duplicate points or penalties when interacting with an already solved riddle', () => {
    let state = createInitialClassroomState(1_000);
    state = submitClassroomAnswer(state, 'blackboard', 'clock', 1_100).state;

    const duplicate = submitClassroomAnswer(
      state,
      'blackboard',
      'wrong answer',
      1_200,
    );
    expect(duplicate.ok).toBe(true);
    expect(duplicate.alreadySolved).toBe(true);
    expect(duplicate.penaltyApplied).toBe(0);
    expect(duplicate.state.wrongAnswers).toBe(0);
    expect(duplicate.state.solvedIds).toEqual(['blackboard']);
  });

  it('enforces Drawer -> Key -> Exit Door gating sequence strictly', () => {
    let state = createInitialClassroomState(1_000);

    // Cannot open drawer before 3 riddles
    const earlyDrawer = openTeacherDrawer(state, 1_100);
    expect(earlyDrawer.ok).toBe(false);
    expect(earlyDrawer.state.drawerOpened).toBe(false);

    // Solve 2 riddles - drawer still locked
    state = submitClassroomAnswer(state, 'blackboard', 'clock', 1_200).state;
    state = submitClassroomAnswer(state, 'notebook', 'piano', 1_300).state;
    const stillLockedDrawer = openTeacherDrawer(state, 1_400);
    expect(stillLockedDrawer.ok).toBe(false);

    // Key cannot be collected before drawer opens
    const earlyKey = collectClassroomKeyFromDrawer(state, 1_500);
    expect(earlyKey.ok).toBe(false);

    // Door cannot open before key collected
    const earlyDoor = unlockClassroomExitDoor(state, 1_600);
    expect(earlyDoor.ok).toBe(false);

    // Solve 3rd riddle -> drawer unlocks
    state = submitClassroomAnswer(state, 'textbook', 'towel', 1_700).state;
    expect(state.drawerUnlocked).toBe(true);

    // Still cannot collect key until drawer is opened
    const keyBeforeOpen = collectClassroomKeyFromDrawer(state, 1_750);
    expect(keyBeforeOpen.ok).toBe(false);

    // Open drawer
    const openRes = openTeacherDrawer(state, 1_800);
    expect(openRes.ok).toBe(true);
    state = openRes.state;
    expect(state.drawerOpened).toBe(true);

    // Door still requires picking up the key
    const doorBeforeKey = unlockClassroomExitDoor(state, 1_850);
    expect(doorBeforeKey.ok).toBe(false);

    // Collect key
    const keyRes = collectClassroomKeyFromDrawer(state, 1_900);
    expect(keyRes.ok).toBe(true);
    state = keyRes.state;
    expect(state.keyCollected).toBe(true);

    // Unlock door -> completes level
    const doorRes = unlockClassroomExitDoor(state, 2_000);
    expect(doorRes.ok).toBe(true);
    expect(doorRes.newlyCompleted).toBe(true);
    expect(doorRes.finalScore).toBe(100);
    expect(doorRes.state.completed).toBe(true);
    expect(doorRes.state.doorUnlocked).toBe(true);

    // Duplicate door unlock does not mark newlyCompleted again
    const secondDoorRes = unlockClassroomExitDoor(doorRes.state, 2_500);
    expect(secondDoorRes.ok).toBe(true);
    expect(secondDoorRes.newlyCompleted).toBe(false);
  });

  it('clamps score within [0, 100] regardless of penalty volume', () => {
    expect(calculateClassroomScore(0, 0)).toBe(100);
    expect(calculateClassroomScore(1, 1)).toBe(90);
    expect(calculateClassroomScore(25, 3)).toBe(0);
    expect(calculateClassroomScore(-3, -2)).toBe(100);
  });

  it('formats elapsed time cleanly and normalizes persisted JSON safely', () => {
    expect(formatElapsedTime(10_000, 135_000)).toBe('02:05');
    expect(formatElapsedTime(null, 5_000)).toBe('00:00');

    let state = enterClassroomState(createInitialClassroomState(), 1_000);
    state = inspectClassroomClue(state, 'blackboard', 1_100).state;
    state = submitClassroomAnswer(state, 'blackboard', 'clock', 1_200).state;

    const roundTripped = normalizePersistedClassroomState(
      JSON.parse(JSON.stringify(state)),
    );
    expect(roundTripped.startedAt).toBe(1_000);
    expect(roundTripped.solvedIds).toEqual(['blackboard']);
    expect(roundTripped.discoveredIds).toEqual(['blackboard']);

    // Corrupt/tampered drawerOpened without solved riddles gets sanitized
    const tampered = normalizePersistedClassroomState({
      solvedIds: ['blackboard'],
      drawerOpened: true,
      keyCollected: true,
      completed: true,
      wrongAnswers: -5,
    });
    expect(tampered.drawerUnlocked).toBe(false);
    expect(tampered.drawerOpened).toBe(false);
    expect(tampered.keyCollected).toBe(false);
    expect(tampered.completed).toBe(false);
    expect(tampered.wrongAnswers).toBe(0);
  });
});

describe('Classroom Zustand Store Integration', () => {
  beforeEach(() => {
    useGameStore.getState().resetProgress();
    useGameStore.getState().registerPlayer('MayaTester', 'maya');
    useGameStore.getState().completeIntroduction();
    useGameStore.setState({ gameVersion: '1.0.0-mvp' });
  });

  it('keeps Level 2 locked until Classroom is escaped and updates inventory/scores atomically once', () => {
    let store = useGameStore.getState();
    expect(store.unlockedLevels).toEqual([1]);
    expect(store.completedLevels).toEqual([]);
    expect(store.inventory).toEqual([]);
    expect(store.totalScore).toBe(0);

    store.enterClassroom();

    // Attempt locked Level 2 switch before finishing Level 1
    store.setCurrentLevel(2);
    expect(useGameStore.getState().currentLevel).toBe(1);

    // Incur 1 hint (-5) and 1 wrong answer (-5) => 90 points
    store.revealClassroomHintAction('blackboard');
    store.submitClassroomAnswerAction('blackboard', 'wrong');
    expect(useGameStore.getState().classroom.wrongAnswers).toBe(1);
    expect(useGameStore.getState().classroom.hintedIds).toEqual(['blackboard']);

    // Solve all 3 riddles
    store.submitClassroomAnswerAction('blackboard', 'clock');
    store.submitClassroomAnswerAction('notebook', 'a piano');
    store.submitClassroomAnswerAction('textbook', 'towel');

    // Open drawer & collect key (repeat collect does not duplicate key)
    expect(store.openTeacherDrawerAction().ok).toBe(true);
    expect(store.collectClassroomKeyAction().ok).toBe(true);
    expect(store.collectClassroomKeyAction().ok).toBe(true);
    expect(useGameStore.getState().inventory).toEqual(['classroom_key']);

    // Still locked before door unlocked
    expect(useGameStore.getState().unlockedLevels).toEqual([1]);

    // Unlock door -> completes Level 1 & unlocks Level 2
    const escapeResult = store.unlockClassroomDoorAction();
    expect(escapeResult.ok).toBe(true);
    expect(escapeResult.newlyCompleted).toBe(true);

    store = useGameStore.getState();
    expect(store.completedLevels).toEqual([1]);
    expect(store.unlockedLevels).toEqual([1, 2]);
    expect(store.currentLevel).toBe(2);
    expect(store.levelScores[1]).toBe(90);
    expect(store.totalScore).toBe(90);
    expect(store.inventory).toEqual(['classroom_key']);

    // Re-calling unlock door does not duplicate points or completion entries
    const replayResult = store.unlockClassroomDoorAction();
    expect(replayResult.newlyCompleted).toBe(false);
    expect(useGameStore.getState().totalScore).toBe(90);
    expect(useGameStore.getState().completedLevels).toEqual([1]);
  });

  it('preserves partial classroom progress when returning to map and re-entering', () => {
    const store = useGameStore.getState();
    store.enterClassroom();
    store.submitClassroomAnswerAction('blackboard', 'clock');
    store.revealClassroomHintAction('notebook');

    // Leave to map -> state stays intact in store
    store.setCurrentLevel(1);
    const snapshot = useGameStore.getState().classroom;
    expect(snapshot.solvedIds).toEqual(['blackboard']);
    expect(snapshot.hintedIds).toEqual(['notebook']);
    expect(snapshot.completed).toBe(false);
  });
});
