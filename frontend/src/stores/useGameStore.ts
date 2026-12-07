import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  appendLibrarySymbolInput,
  beginCorridorChallenge,
  beginLaboratoryChallenge,
  beginLibraryChallenge,
  clearLibrarySymbolInput,
  collectClassroomKeyFromDrawer,
  completeLibraryDoorExit,
  continueToNextLibraryRound,
  createInitialClassroomState,
  createInitialCorridorState,
  createInitialLaboratoryState,
  createInitialLibraryState,
  enterClassroomState,
  enterCorridorState,
  enterLaboratoryState,
  enterLibraryState,
  inspectClassroomClue,
  moveCorridorPlayer,
  normalizePersistedClassroomState,
  normalizePersistedCorridorState,
  normalizePersistedLaboratoryState,
  normalizePersistedLibraryState,
  openTeacherDrawer,
  pauseCorridorChallenge,
  pauseLaboratoryChallenge,
  pauseLibraryChallenge,
  reconcileLibraryClock,
  replayLibraryIntroduction,
  resumeCorridorChallenge,
  resumeLaboratoryChallenge,
  resumeLibraryChallenge,
  retryCorridorAttempt,
  retryLaboratoryAttempt,
  retryLibraryRound,
  revealClassroomHint,
  rotateLabMirror,
  submitClassroomAnswer,
  submitLibrarySequence,
  undoLibrarySymbolInput,
  unlockClassroomExitDoor,
} from '@/engine';
import {
  audioService,
  createSafeLocalStorage,
  DEFAULT_SOUND_PREFERENCES,
  GAME_SESSION_STORAGE_KEY,
  GAME_VERSION,
  leaderboardService,
  saveSoundPreferences,
} from '@/services';
import type {
  AvatarId,
  ClassroomHotspotId,
  ClassroomRiddleId,
  CorridorDirection,
  FinalGameResult,
  GameState,
  GameStore,
  InventoryItemId,
  LeaderboardEntry,
  LevelId,
  LevelScores,
  LibrarySymbolId,
} from '@/types';
import {
  clampScore,
  computeTotalScore,
  createLocalPlayerId,
  createLocalSessionId,
  getAchievementForScore,
  normalizeNickname,
} from '@/utils';

function createInitialLevelScores(): LevelScores {
  return {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  };
}

function createInitialSessionState(): Omit<GameState, 'soundPreferences'> {
  const levelScores = createInitialLevelScores();
  return {
    sessionId: null,
    playerId: null,
    playerName: '',
    avatarId: 'maya',
    introCompleted: false,
    currentLevel: 1,
    unlockedLevels: [1],
    completedLevels: [],
    levelScores,
    totalScore: computeTotalScore(levelScores),
    gameStatus: 'idle',
    inventory: [],
    mainGateUnlocked: false,
    sessionStartedAt: null,
    completedAt: null,
    finalResult: null,
    classroom: createInitialClassroomState(),
    library: createInitialLibraryState(),
    corridor: createInitialCorridorState(),
    laboratory: createInitialLaboratoryState(),
  };
}

export const INITIAL_GAME_STATE: GameState = {
  ...createInitialSessionState(),
  soundPreferences: { ...DEFAULT_SOUND_PREFERENCES },
};

function sanitizeLevelArray(
  raw: unknown,
  fallback: LevelId[],
): LevelId[] {
  if (!Array.isArray(raw)) {
    return fallback;
  }
  const seen = new Set<LevelId>();
  const valid: LevelId[] = [];
  for (const val of raw) {
    if (
      (val === 1 || val === 2 || val === 3 || val === 4) &&
      !seen.has(val)
    ) {
      seen.add(val);
      valid.push(val);
    }
  }
  return valid.length > 0 ? valid : fallback;
}

function sanitizeInventory(raw: unknown): InventoryItemId[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<InventoryItemId>();
  const result: InventoryItemId[] = [];
  for (const val of raw) {
    if (
      (val === 'classroom_key' ||
        val === 'library_pass' ||
        val === 'security_key') &&
      !seen.has(val)
    ) {
      seen.add(val);
      result.push(val);
    }
  }
  return result;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_GAME_STATE,

      setPlayerName: (name: string) => {
        set({ playerName: name });
      },

      setAvatarId: (avatarId: AvatarId) => {
        set({ avatarId });
      },

      registerPlayer: (playerName: string, avatarId: AvatarId) => {
        const normalizedName = normalizeNickname(playerName);
        const sessionId = createLocalSessionId();
        const playerId = createLocalPlayerId();
        const freshSession = createInitialSessionState();

        set({
          ...freshSession,
          sessionId,
          playerId,
          playerName: normalizedName,
          avatarId,
          introCompleted: false,
          currentLevel: 1,
          unlockedLevels: [1],
          completedLevels: [],
          totalScore: 0,
          sessionStartedAt: Date.now(),
          completedAt: null,
          finalResult: null,
          gameStatus: 'in_progress',
        });

        return sessionId;
      },

      completeIntroduction: () => {
        set({ introCompleted: true });
      },

      setCurrentLevel: (level: LevelId) => {
        if (!get().unlockedLevels.includes(level)) {
          return;
        }
        set({ currentLevel: level });
      },

      toggleMusic: () => {
        const current = get().soundPreferences;
        const nextPreferences = {
          ...current,
          musicEnabled: !current.musicEnabled,
        };
        saveSoundPreferences(nextPreferences);
        audioService.syncPreferences(nextPreferences);
        set({ soundPreferences: nextPreferences });
      },

      toggleSfx: () => {
        const current = get().soundPreferences;
        const nextPreferences = {
          ...current,
          sfxEnabled: !current.sfxEnabled,
        };
        saveSoundPreferences(nextPreferences);
        audioService.syncPreferences(nextPreferences);
        set({ soundPreferences: nextPreferences });
      },

      toggleReducedMotion: () => {
        const current = get().soundPreferences;
        const nextPreferences = {
          ...current,
          reducedMotion: !current.reducedMotion,
        };
        saveSoundPreferences(nextPreferences);
        set({ soundPreferences: nextPreferences });
      },

      startNewSession: (playerName?: string, avatarId?: AvatarId) => {
        const resolvedName =
          typeof playerName === 'string'
            ? normalizeNickname(playerName)
            : normalizeNickname(get().playerName);
        const resolvedAvatar = avatarId ?? get().avatarId;
        const sessionId = createLocalSessionId();
        const playerId = get().playerId ?? createLocalPlayerId();

        set({
          ...createInitialSessionState(),
          sessionId,
          playerId,
          playerName: resolvedName,
          avatarId: resolvedAvatar,
          sessionStartedAt: Date.now(),
          gameStatus: 'in_progress',
        });
      },

      playAgainSameProfile: () => {
        const state = get();
        const resolvedName = normalizeNickname(state.playerName) || 'Student';
        const resolvedAvatar = state.avatarId;
        const playerId = state.playerId ?? createLocalPlayerId();
        const sessionId = createLocalSessionId();

        set({
          ...createInitialSessionState(),
          sessionId,
          playerId,
          playerName: resolvedName,
          avatarId: resolvedAvatar,
          introCompleted: true,
          sessionStartedAt: Date.now(),
          gameStatus: 'in_progress',
        });

        return sessionId;
      },

      resetProgress: () => {
        set({
          ...createInitialSessionState(),
        });
      },

      enterClassroom: () => {
        const current = get().classroom;
        const nextClassroom = enterClassroomState(current, Date.now());
        if (nextClassroom !== current) {
          set({ classroom: nextClassroom });
        }
      },

      setClassroomHotspot: (hotspot: ClassroomHotspotId | null) => {
        set((state) => ({
          classroom: {
            ...state.classroom,
            activeHotspot: hotspot,
          },
        }));
      },

      inspectClassroomClueAction: (clueId: ClassroomRiddleId) => {
        const result = inspectClassroomClue(get().classroom, clueId, Date.now());
        set({ classroom: result.state });
        return result;
      },

      submitClassroomAnswerAction: (
        clueId: ClassroomRiddleId,
        rawAnswer: string,
      ) => {
        const result = submitClassroomAnswer(
          get().classroom,
          clueId,
          rawAnswer,
          Date.now(),
        );
        set({ classroom: result.state });
        return result;
      },

      revealClassroomHintAction: (clueId: ClassroomRiddleId) => {
        const result = revealClassroomHint(get().classroom, clueId, Date.now());
        set({ classroom: result.state });
        return result;
      },

      openTeacherDrawerAction: () => {
        const result = openTeacherDrawer(get().classroom, Date.now());
        set({ classroom: result.state });
        return result;
      },

      collectClassroomKeyAction: () => {
        const state = get();
        const result = collectClassroomKeyFromDrawer(state.classroom, Date.now());
        if (!result.ok) {
          set({ classroom: result.state });
          return result;
        }
        const nextInventory = state.inventory.includes('classroom_key')
          ? state.inventory
          : [...state.inventory, 'classroom_key' as const];

        set({
          classroom: result.state,
          inventory: nextInventory,
        });
        return result;
      },

      unlockClassroomDoorAction: () => {
        const state = get();
        const result = unlockClassroomExitDoor(state.classroom, Date.now());

        if (!result.ok) {
          set({ classroom: result.state });
          return result;
        }

        const alreadyCompletedLevel1 = state.completedLevels.includes(1);
        if (!result.newlyCompleted || alreadyCompletedLevel1) {
          set({ classroom: result.state });
          return result;
        }

        const finalScore = clampScore(result.finalScore ?? 0, 100);
        const nextLevelScores: LevelScores = {
          ...state.levelScores,
          1: finalScore,
        };
        const nextCompletedLevels: LevelId[] = [...state.completedLevels, 1];
        const nextUnlockedLevels: LevelId[] = state.unlockedLevels.includes(2)
          ? state.unlockedLevels
          : [...state.unlockedLevels, 2];
        const nextInventory = state.inventory.includes('classroom_key')
          ? state.inventory
          : [...state.inventory, 'classroom_key' as const];
        const nextTotalScore = computeTotalScore(nextLevelScores);

        set({
          classroom: result.state,
          levelScores: nextLevelScores,
          completedLevels: nextCompletedLevels,
          unlockedLevels: nextUnlockedLevels,
          inventory: nextInventory,
          totalScore: nextTotalScore,
          currentLevel: state.currentLevel === 1 ? 2 : state.currentLevel,
        });

        return result;
      },

      enterLibraryAction: () => {
        const current = get().library;
        const nextLibrary = enterLibraryState(current, Date.now());
        if (nextLibrary !== current) {
          set({ library: nextLibrary });
        }
      },

      reconcileLibraryClockAction: () => {
        const current = get().library;
        const nextLibrary = reconcileLibraryClock(current, Date.now());
        if (nextLibrary !== current) {
          set({ library: nextLibrary });
        }
        return nextLibrary;
      },

      beginLibraryChallengeAction: (customSeed?: string) => {
        const state = get();
        const result = beginLibraryChallenge(
          state.library,
          state.sessionId,
          Date.now(),
          customSeed,
        );
        set({ library: result.state });
        return result;
      },

      replayLibraryIntroAction: () => {
        const current = get().library;
        const nextLibrary = replayLibraryIntroduction(current);
        if (nextLibrary !== current) {
          set({ library: nextLibrary });
        }
      },

      appendLibrarySymbolAction: (symbolId: LibrarySymbolId) => {
        const result = appendLibrarySymbolInput(
          get().library,
          symbolId,
          Date.now(),
        );
        set({ library: result.state });
        return result;
      },

      undoLibrarySymbolAction: () => {
        const result = undoLibrarySymbolInput(get().library, Date.now());
        set({ library: result.state });
        return result;
      },

      clearLibraryInputAction: () => {
        const result = clearLibrarySymbolInput(get().library, Date.now());
        set({ library: result.state });
        return result;
      },

      submitLibrarySequenceAction: () => {
        const result = submitLibrarySequence(get().library, Date.now());
        set({ library: result.state });
        return result;
      },

      continueLibraryRoundAction: (customSeed?: string) => {
        const state = get();
        const result = continueToNextLibraryRound(
          state.library,
          state.sessionId,
          Date.now(),
          customSeed,
        );
        set({ library: result.state });
        return result;
      },

      retryLibraryRoundAction: (customSeed?: string) => {
        const state = get();
        const result = retryLibraryRound(
          state.library,
          state.sessionId,
          Date.now(),
          customSeed,
        );
        set({ library: result.state });
        return result;
      },

      pauseLibraryChallengeAction: () => {
        const current = get().library;
        const nextLibrary = pauseLibraryChallenge(current, Date.now());
        if (nextLibrary !== current) {
          set({ library: nextLibrary });
        }
      },

      resumeLibraryChallengeAction: () => {
        const current = get().library;
        const nextLibrary = resumeLibraryChallenge(current, Date.now());
        if (nextLibrary !== current) {
          set({ library: nextLibrary });
        }
      },

      completeLibraryDoorExitAction: () => {
        const state = get();
        const result = completeLibraryDoorExit(state.library, Date.now());

        if (!result.ok) {
          set({ library: result.state });
          return result;
        }

        const alreadyCompletedLevel2 = state.completedLevels.includes(2);
        if (!result.newlyCompleted || alreadyCompletedLevel2) {
          set({ library: result.state });
          return result;
        }

        const finalScore = clampScore(result.finalScore ?? 0, 100);
        const nextLevelScores: LevelScores = {
          ...state.levelScores,
          2: finalScore,
        };
        const nextCompletedLevels: LevelId[] = [...state.completedLevels, 2];
        const nextUnlockedLevels: LevelId[] = state.unlockedLevels.includes(3)
          ? state.unlockedLevels
          : [...state.unlockedLevels, 3];
        const nextInventory = state.inventory.includes('library_pass')
          ? state.inventory
          : [...state.inventory, 'library_pass' as const];
        const nextTotalScore = computeTotalScore(nextLevelScores);

        set({
          library: result.state,
          levelScores: nextLevelScores,
          completedLevels: nextCompletedLevels,
          unlockedLevels: nextUnlockedLevels,
          inventory: nextInventory,
          totalScore: nextTotalScore,
          currentLevel: state.currentLevel === 2 ? 3 : state.currentLevel,
        });

        return result;
      },

      enterCorridorAction: () => {
        const current = get().corridor;
        const nextCorridor = enterCorridorState(current, Date.now());
        if (nextCorridor !== current) {
          set({ corridor: nextCorridor });
        }
      },

      beginCorridorChallengeAction: () => {
        const current = get().corridor;
        const nextCorridor = beginCorridorChallenge(current, Date.now());
        set({ corridor: nextCorridor });
      },

      moveCorridorPlayerAction: (direction: CorridorDirection) => {
        const state = get();
        const result = moveCorridorPlayer(state.corridor, direction, Date.now());

        const nextInventory =
          result.keyCollectedNow && !state.inventory.includes('security_key')
            ? [...state.inventory, 'security_key' as const]
            : state.inventory;

        if (!result.newlyCompleted || state.completedLevels.includes(3)) {
          set({
            corridor: result.state,
            inventory: nextInventory,
          });
          return result;
        }

        const finalScore = clampScore(result.finalScore ?? 0, 100);
        const nextLevelScores: LevelScores = {
          ...state.levelScores,
          3: finalScore,
        };
        const nextCompletedLevels: LevelId[] = [...state.completedLevels, 3];
        const nextUnlockedLevels: LevelId[] = state.unlockedLevels.includes(4)
          ? state.unlockedLevels
          : [...state.unlockedLevels, 4];
        const completedInventory = nextInventory.includes('security_key')
          ? nextInventory
          : [...nextInventory, 'security_key' as const];
        const nextTotalScore = computeTotalScore(nextLevelScores);

        set({
          corridor: result.state,
          levelScores: nextLevelScores,
          completedLevels: nextCompletedLevels,
          unlockedLevels: nextUnlockedLevels,
          inventory: completedInventory,
          totalScore: nextTotalScore,
          currentLevel: state.currentLevel === 3 ? 4 : state.currentLevel,
        });

        return result;
      },

      retryCorridorAttemptAction: (options?: { voluntaryRestart?: boolean }) => {
        const state = get();
        const result = retryCorridorAttempt(state.corridor, Date.now(), options);
        if (!result.ok) {
          set({ corridor: result.state });
          return result;
        }

        const nextInventory = state.inventory.filter(
          (item) => item !== 'security_key',
        );

        set({
          corridor: result.state,
          inventory: nextInventory,
        });
        return result;
      },

      pauseCorridorChallengeAction: () => {
        const current = get().corridor;
        const nextCorridor = pauseCorridorChallenge(current);
        if (nextCorridor !== current) {
          set({ corridor: nextCorridor });
        }
      },

      resumeCorridorChallengeAction: () => {
        const current = get().corridor;
        const nextCorridor = resumeCorridorChallenge(current);
        if (nextCorridor !== current) {
          set({ corridor: nextCorridor });
        }
      },

      enterLaboratoryAction: () => {
        const current = get().laboratory;
        const nextLab = enterLaboratoryState(current, Date.now());
        if (nextLab !== current) {
          set({ laboratory: nextLab });
        }
      },

      beginLaboratoryChallengeAction: () => {
        const current = get().laboratory;
        const nextLab = beginLaboratoryChallenge(current, Date.now());
        set({ laboratory: nextLab });
      },

      rotateLabMirrorAction: (row: number, col: number) => {
        const state = get();
        const result = rotateLabMirror(state.laboratory, row, col, Date.now());

        if (!result.newlyCompleted || state.completedLevels.includes(4)) {
          set({ laboratory: result.state });
          return result;
        }

        const finalScore = clampScore(result.finalScore ?? 0, 100);
        const nextLevelScores: LevelScores = {
          ...state.levelScores,
          4: finalScore,
        };
        const nextCompletedLevels: LevelId[] = [...state.completedLevels, 4];
        const nextTotalScore = computeTotalScore(nextLevelScores);

        set({
          laboratory: result.state,
          levelScores: nextLevelScores,
          completedLevels: nextCompletedLevels,
          totalScore: nextTotalScore,
          mainGateUnlocked: true,
        });

        return result;
      },

      retryLaboratoryAttemptAction: (options?: {
        voluntaryRestart?: boolean;
      }) => {
        const state = get();
        const result = retryLaboratoryAttempt(
          state.laboratory,
          Date.now(),
          options,
        );
        set({ laboratory: result.state });
        return result;
      },

      pauseLaboratoryChallengeAction: () => {
        const current = get().laboratory;
        const nextLab = pauseLaboratoryChallenge(current);
        if (nextLab !== current) {
          set({ laboratory: nextLab });
        }
      },

      resumeLaboratoryChallengeAction: () => {
        const current = get().laboratory;
        const nextLab = resumeLaboratoryChallenge(current);
        if (nextLab !== current) {
          set({ laboratory: nextLab });
        }
      },

      finalizeEscapeAction: () => {
        const state = get();

        if (state.gameStatus === 'completed' && state.finalResult) {
          return {
            ok: true,
            result: state.finalResult,
            alreadyFinalized: true,
          };
        }

        const allLevelsDone = ([1, 2, 3, 4] as const).every((lvl) =>
          state.completedLevels.includes(lvl),
        );

        if (
          !allLevelsDone ||
          !state.sessionId ||
          state.playerName.trim().length < 2
        ) {
          return {
            ok: false,
            result: null,
            alreadyFinalized: false,
          };
        }

        const nowMs = Date.now();
        const resolvedPlayerId = state.playerId ?? createLocalPlayerId();
        const resolvedStartedAt =
          state.sessionStartedAt ?? state.classroom.startedAt ?? nowMs;
        const durationSeconds = Math.max(
          0,
          Math.floor((nowMs - resolvedStartedAt) / 1000),
        );

        const levelScores: LevelScores = {
          1: clampScore(state.levelScores[1], 100),
          2: clampScore(state.levelScores[2], 100),
          3: clampScore(state.levelScores[3], 100),
          4: clampScore(state.levelScores[4], 100),
        };
        const totalScore = computeTotalScore(levelScores);
        const achievement = getAchievementForScore(totalScore);

        const finalResult: FinalGameResult = {
          sessionId: state.sessionId,
          playerId: resolvedPlayerId,
          playerName: normalizeNickname(state.playerName),
          avatarId: state.avatarId,
          levelScores,
          totalScore,
          durationSeconds,
          startedAt: resolvedStartedAt,
          completedAt: nowMs,
          achievementId: achievement.id,
          achievementTitle: achievement.title,
          gameVersion: GAME_VERSION,
        };

        const leaderboardEntry: LeaderboardEntry = {
          sessionId: finalResult.sessionId,
          playerId: finalResult.playerId,
          playerName: finalResult.playerName,
          avatarId: finalResult.avatarId,
          levelScores: finalResult.levelScores,
          totalScore: finalResult.totalScore,
          durationSeconds: finalResult.durationSeconds,
          completedAt: finalResult.completedAt,
          achievementTitle: finalResult.achievementTitle,
          gameVersion: finalResult.gameVersion,
        };

        leaderboardService.saveCompletedGame(leaderboardEntry);

        set({
          playerId: resolvedPlayerId,
          sessionStartedAt: resolvedStartedAt,
          completedAt: nowMs,
          totalScore,
          levelScores,
          mainGateUnlocked: true,
          gameStatus: 'completed',
          finalResult,
        });

        return {
          ok: true,
          result: finalResult,
          alreadyFinalized: false,
        };
      },
    }),
    {
      name: GAME_SESSION_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(createSafeLocalStorage),
      migrate: (persistedState) => persistedState,
      partialize: (state): GameState => ({
        sessionId: state.sessionId,
        playerId: state.playerId,
        playerName: state.playerName,
        avatarId: state.avatarId,
        introCompleted: state.introCompleted,
        currentLevel: state.currentLevel,
        unlockedLevels: state.unlockedLevels,
        completedLevels: state.completedLevels,
        levelScores: state.levelScores,
        totalScore: state.totalScore,
        gameStatus: state.gameStatus,
        inventory: state.inventory,
        mainGateUnlocked: state.mainGateUnlocked,
        sessionStartedAt: state.sessionStartedAt,
        completedAt: state.completedAt,
        finalResult: state.finalResult,
        classroom: state.classroom,
        library: state.library,
        corridor: state.corridor,
        laboratory: state.laboratory,
        soundPreferences: state.soundPreferences,
      }),
      merge: (persistedState, currentState): GameStore => {
        if (!persistedState || typeof persistedState !== 'object') {
          return currentState;
        }
        const saved = persistedState as Partial<GameState>;
        const rawScores = saved.levelScores;
        const levelScores: LevelScores = {
          1:
            typeof rawScores?.[1] === 'number' ? clampScore(rawScores[1], 100) : 0,
          2:
            typeof rawScores?.[2] === 'number' ? clampScore(rawScores[2], 100) : 0,
          3:
            typeof rawScores?.[3] === 'number' ? clampScore(rawScores[3], 100) : 0,
          4:
            typeof rawScores?.[4] === 'number' ? clampScore(rawScores[4], 100) : 0,
        };

        const completedLevels = Array.isArray(saved.completedLevels)
          ? sanitizeLevelArray(saved.completedLevels, [])
          : [];
        const baseUnlocked = sanitizeLevelArray(saved.unlockedLevels, [1]);
        const unlockedSet = new Set<LevelId>([1, ...baseUnlocked]);
        for (const completed of completedLevels) {
          if (completed < 4) {
            unlockedSet.add((completed + 1) as LevelId);
          }
        }
        const unlockedLevels = Array.from(unlockedSet).sort((a, b) => a - b);

        const classroom = normalizePersistedClassroomState(saved.classroom);
        const library = normalizePersistedLibraryState(saved.library);
        const corridor = normalizePersistedCorridorState(saved.corridor);
        const laboratory = normalizePersistedLaboratoryState(saved.laboratory);
        const inventory = sanitizeInventory(saved.inventory);
        const mainGateUnlocked =
          Boolean(saved.mainGateUnlocked) || completedLevels.includes(4);
        const allFourCompleted = completedLevels.length === 4;
        const finalResult =
          allFourCompleted &&
          saved.finalResult &&
          typeof saved.finalResult === 'object'
            ? saved.finalResult
            : null;
        const gameStatus =
          saved.gameStatus === 'completed' && !allFourCompleted
            ? 'in_progress'
            : (saved.gameStatus ?? currentState.gameStatus);

        return {
          ...currentState,
          ...saved,
          levelScores,
          totalScore: computeTotalScore(levelScores),
          unlockedLevels,
          completedLevels,
          inventory,
          mainGateUnlocked,
          finalResult,
          gameStatus,
          classroom,
          library,
          corridor,
          laboratory,
          soundPreferences: {
            ...currentState.soundPreferences,
            ...(saved.soundPreferences ?? {}),
          },
        };
      },
      onRehydrateStorage: () => (state) => {
        if (state) {
          audioService.syncPreferences(state.soundPreferences);
        }
      },
    },
  ),
);
