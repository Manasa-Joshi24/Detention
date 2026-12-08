import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildLeaderboardSnapshot,
  compareLeaderboardEntries,
  reconcileLibraryClock,
  validateLeaderboardEntry,
} from '@/engine';
import {
  LEADERBOARD_STORAGE_KEY,
  leaderboardService,
  removeStorageKey,
} from '@/services';
import { useGameStore } from '@/stores';
import type { LeaderboardEntry } from '@/types';
import {
  getAchievementForScore,
  getResumeRoute,
  hasActiveUnfinishedSession,
} from '@/utils';

function makeEntry(overrides: Partial<LeaderboardEntry> = {}): LeaderboardEntry {
  return {
    sessionId: 'sess-default',
    playerId: 'player-default',
    playerName: 'Maya',
    avatarId: 'maya',
    levelScores: { 1: 90, 2: 90, 3: 90, 4: 90 },
    totalScore: 360,
    durationSeconds: 300,
    completedAt: 1_700_000_000_000,
    achievementTitle: 'Master Escape Artist',
    gameVersion: '1.0.0-mvp',
    ...overrides,
  };
}

function playAllFourLevelsToGate(playerName = 'MayaTest', avatar: 'maya' | 'leo' = 'maya') {
  const store = useGameStore.getState();
  store.registerPlayer(playerName, avatar);
  useGameStore.setState({ gameVersion: '1.0.0-mvp' });
  store.completeIntroduction();

  // Level 1 -> 95 pts (1 hint)
  store.enterClassroom();
  store.revealClassroomHintAction('blackboard');
  store.submitClassroomAnswerAction('blackboard', 'clock');
  store.submitClassroomAnswerAction('notebook', 'piano');
  store.submitClassroomAnswerAction('textbook', 'towel');
  store.openTeacherDrawerAction();
  store.collectClassroomKeyAction();
  store.unlockClassroomDoorAction();

  // Level 2 -> 100 pts
  store.enterLibraryAction();
  for (let r = 1; r <= 3; r += 1) {
    if (r === 1) store.beginLibraryChallengeAction(`s-${playerName}-r1`);
    else store.continueLibraryRoundAction(`s-${playerName}-r${r}`);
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

  // Level 3 -> 100 pts (safe 14-move path)
  store.enterCorridorAction();
  store.beginCorridorChallengeAction();
  const safeRoute = [
    'right', 'down', 'down', 'left', 'down', 'down',
    'right', 'right', 'down', 'right', 'right', 'down', 'right', 'right',
  ] as const;
  for (const d of safeRoute) {
    store.moveCorridorPlayerAction(d);
  }

  // Level 4 -> 100 pts (3 rotations)
  store.enterLaboratoryAction();
  store.beginLaboratoryChallengeAction();
  store.rotateLabMirrorAction(2, 2);
  store.rotateLabMirrorAction(0, 2);
  store.rotateLabMirrorAction(0, 4);
}

describe('Achievements & Leaderboard Pure Engine', () => {
  it('maps all score boundaries to exact achievement bands without exceeding 400', () => {
    expect(getAchievementForScore(450).title).toBe('Midnight Legend');
    expect(getAchievementForScore(400).title).toBe('Midnight Legend');
    expect(getAchievementForScore(399).title).toBe('Master Escape Artist');
    expect(getAchievementForScore(350).title).toBe('Master Escape Artist');
    expect(getAchievementForScore(349).title).toBe('Ghost Hunter');
    expect(getAchievementForScore(300).title).toBe('Ghost Hunter');
    expect(getAchievementForScore(299).title).toBe('Fearless Survivor');
    expect(getAchievementForScore(250).title).toBe('Fearless Survivor');
    expect(getAchievementForScore(249).title).toBe('Brave Explorer');
    expect(getAchievementForScore(200).title).toBe('Brave Explorer');
    expect(getAchievementForScore(199).title).toBe('Lucky Survivor');
    expect(getAchievementForScore(0).title).toBe('Lucky Survivor');
    expect(getAchievementForScore(-25).title).toBe('Lucky Survivor');
  });

  it('handles empty leaderboards and rejects invalid or corrupted entries', () => {
    const empty = buildLeaderboardSnapshot([], 'player-1');
    expect(empty.topEntries).toEqual([]);
    expect(empty.totalPlayers).toBe(0);
    expect(empty.currentPlayerRank).toBeNull();

    expect(validateLeaderboardEntry(null)).toBeNull();
    expect(validateLeaderboardEntry({ sessionId: 's1' })).toBeNull();
    expect(
      validateLeaderboardEntry({
        ...makeEntry(),
        levelScores: { 1: 100, 2: 100, 3: 100 }, // missing level 4
      }),
    ).toBeNull();
    expect(
      validateLeaderboardEntry({
        ...makeEntry(),
        avatarId: 'unknown_avatar',
      }),
    ).toBeNull();

    const valid = validateLeaderboardEntry(makeEntry({ levelScores: { 1: 120, 2: 100, 3: 100, 4: 100 } }));
    expect(valid).not.toBeNull();
    expect(valid?.totalScore).toBe(400);
  });

  it('sorts deterministically by score desc, duration asc, completedAt asc, sessionId asc, keeping best per player', () => {
    const e1 = makeEntry({
      sessionId: 's-b',
      playerId: 'p1',
      playerName: 'Maya',
      totalScore: 360,
      durationSeconds: 200,
      completedAt: 1_000,
    });
    const e1Better = makeEntry({
      sessionId: 's-c',
      playerId: 'p1',
      playerName: 'Maya',
      totalScore: 380,
      durationSeconds: 250,
      completedAt: 2_000,
    });
    const e2FasterTie = makeEntry({
      sessionId: 's-a',
      playerId: 'p2',
      playerName: 'Leo',
      totalScore: 380,
      durationSeconds: 180,
      completedAt: 3_000,
    });
    const e3EarlierTimestampTie = makeEntry({
      sessionId: 's-z',
      playerId: 'p3',
      playerName: 'Aria',
      totalScore: 380,
      durationSeconds: 180,
      completedAt: 1_500,
    });
    const e4SessionIdTie = makeEntry({
      sessionId: 's-a0',
      playerId: 'p4',
      playerName: 'Zane',
      totalScore: 380,
      durationSeconds: 180,
      completedAt: 1_500,
    });

    expect(compareLeaderboardEntries(e3EarlierTimestampTie, e2FasterTie)).toBeLessThan(0);

    const snapshot = buildLeaderboardSnapshot(
      [e1, e1Better, e2FasterTie, e3EarlierTimestampTie, e4SessionIdTie, e1Better],
      'p1',
      50,
    );

    expect(snapshot.totalPlayers).toBe(4);
    expect(snapshot.topEntries.map((r) => r.playerId)).toEqual([
      'p4',
      'p3',
      'p2',
      'p1',
    ]);
    expect(snapshot.currentPlayerRank).toBe(4);
    expect(snapshot.currentPlayerEntry?.totalScore).toBe(380);
  });
});

describe('Final Escape, Store Finalization & Play Again Integration', () => {
  const memoryStorage = new Map<string, string>();
  const originalWindow = globalThis.window;

  beforeEach(() => {
    memoryStorage.clear();
    const fakeStorage: Storage = {
      get length() {
        return memoryStorage.size;
      },
      clear: () => memoryStorage.clear(),
      getItem: (key: string) => memoryStorage.get(key) ?? null,
      key: (index: number) => Array.from(memoryStorage.keys())[index] ?? null,
      removeItem: (key: string) => {
        memoryStorage.delete(key);
      },
      setItem: (key: string, value: string) => {
        memoryStorage.set(key, value);
      },
    };
    (globalThis as unknown as { window: { localStorage: Storage } }).window = {
      localStorage: fakeStorage,
    };
    useGameStore.getState().resetProgress();
    removeStorageKey(LEADERBOARD_STORAGE_KEY);
  });

  afterEach(() => {
    (globalThis as unknown as { window: typeof originalWindow }).window =
      originalWindow;
  });

  it('prevents finalizing incomplete games and blocks unfinished sessions from /results', () => {
    const store = useGameStore.getState();
    store.registerPlayer('IncompletePlayer', 'leo');
    useGameStore.setState({ gameVersion: '1.0.0-mvp' });
    store.completeIntroduction();

    const failFinalize = store.finalizeEscapeAction();
    expect(failFinalize.ok).toBe(false);
    expect(failFinalize.result).toBeNull();
    expect(leaderboardService.getAllCompletedSessions()).toEqual([]);

    const state = useGameStore.getState();
    expect(hasActiveUnfinishedSession(state)).toBe(true);
    expect(getResumeRoute(state)).toBe('/map');
  });

  it('atomically finalizes completed 4-level games once, saves to leaderboard, and supports Play Again preserving history & preferences', () => {
    playAllFourLevelsToGate('MayaWinner', 'maya');

    let state = useGameStore.getState();
    expect(state.completedLevels).toEqual([1, 2, 3, 4]);
    expect(state.mainGateUnlocked).toBe(true);
    expect(state.gameStatus).toBe('in_progress');
    expect(getResumeRoute(state)).toBe('/escape');

    // Customize audio/motion preferences before finalizing
    state.toggleSfx();
    const prefBefore = useGameStore.getState().soundPreferences;

    // Finalize escape (e.g., via Skip Animation or Scene 5)
    const fin1 = useGameStore.getState().finalizeEscapeAction();
    expect(fin1.ok).toBe(true);
    expect(fin1.alreadyFinalized).toBe(false);
    expect(fin1.result?.totalScore).toBe(395); // 95 + 100 + 100 + 100
    expect(fin1.result?.achievementTitle).toBe('Master Escape Artist');

    state = useGameStore.getState();
    expect(state.gameStatus).toBe('completed');
    expect(state.finalResult?.totalScore).toBe(395);
    expect(getResumeRoute(state)).toBe('/results');

    const recordedTime = state.completedAt;

    // Repeated finalization (e.g. refresh or double-click) is idempotent and does not duplicate leaderboard entry
    const fin2 = useGameStore.getState().finalizeEscapeAction();
    expect(fin2.ok).toBe(true);
    expect(fin2.alreadyFinalized).toBe(true);
    expect(useGameStore.getState().completedAt).toBe(recordedTime);
    expect(leaderboardService.getAllCompletedSessions()).toHaveLength(1);

    // Play Again preserves profile, playerId, soundPreferences, and historical leaderboard entry!
    const oldSessionId = state.sessionId;
    const oldPlayerId = state.playerId;
    const newSessionId = useGameStore.getState().playAgainSameProfile();

    expect(newSessionId).not.toBe(oldSessionId);
    state = useGameStore.getState();
    expect(state.playerId).toBe(oldPlayerId);
    expect(state.playerName).toBe('MayaWinner');
    expect(state.avatarId).toBe('maya');
    expect(state.totalScore).toBe(0);
    expect(state.completedLevels).toEqual([]);
    expect(state.unlockedLevels).toEqual([1]);
    expect(state.inventory).toEqual([]);
    expect(state.mainGateUnlocked).toBe(false);
    expect(state.finalResult).toBeNull();
    expect(state.gameStatus).toBe('in_progress');
    expect(state.soundPreferences).toEqual(prefBefore);

    // Historical leaderboard entry remains intact!
    const lb = leaderboardService.getLeaderboard(oldPlayerId);
    expect(lb.totalPlayers).toBe(1);
    expect(lb.currentPlayerRank).toBe(1);
    expect(lb.currentPlayerEntry?.totalScore).toBe(395);
  });

  it('enforces store persistence version 1 and repairs corrupted unlockedLevels/finalResult invariants on merge', () => {
    const options = useGameStore.persist.getOptions();
    expect(options.version).toBe(1);

    const current = useGameStore.getState();
    const merged = options.merge!(
      {
        playerName: 'RecoveredStudent',
        completedLevels: [1, 2],
        unlockedLevels: [1], // corrupted/stale: missing 2 and 3
        levelScores: { 1: 95, 2: 90, 3: 0, 4: 0 },
        gameStatus: 'completed', // invalid when only 2 levels completed
        finalResult: {
          sessionId: 'stale',
          playerId: 'p1',
          playerName: 'RecoveredStudent',
          avatarId: 'maya',
          totalScore: 400,
          levelScores: { 1: 100, 2: 100, 3: 100, 4: 100 },
          achievementTitle: 'Midnight Legend',
          achievementSubtitle: 'Flawless',
          completionTimeMs: 1000,
          completedAt: 2000,
        },
      },
      current,
    );

    expect(merged.unlockedLevels).toEqual([1, 2, 3]);
    expect(merged.totalScore).toBe(185);
    expect(merged.finalResult).toBeNull();
    expect(merged.gameStatus).toBe('in_progress');
  });
});
