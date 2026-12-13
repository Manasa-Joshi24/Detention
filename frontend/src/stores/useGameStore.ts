import { create } from 'zustand';
import { startNewAnonymousProfile } from '@/services/supabaseClient';
import {
  applyTrialEvent, createLibraryTrials, initialLibraryTrialState,
  replayLibraryTrials, usesLibraryTrials,
} from '@/engine/libraryTrials';
import {
  appendHuntRun, corridorMazeFor, createHuntState, huntRulesVersion, restoreCorridorHunt, usesCorridorHunt,
  emptyCorridorHunt, HUNT_TICK_MS, stepHunt,
} from '@/engine/corridorHunt';
import {
  applyExperimentAction, createLabExperimentSave, LAB_EXPERIMENT_VERSION,
} from '@/engine/laboratoryExperiment';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  appendLibrarySymbolInput,
  assembleClassroomFragments,
  beginCorridorChallenge,
  beginLaboratoryChallenge,
  beginLibraryChallenge,
  clearLibrarySymbolInput,
  collectClassroomKeyFromDrawer,
  buildClassroomCompletionPayload,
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
  selectClassroomBook,
  setClassroomDecoderShift,
  rotateClassroomLockDigit,
  submitClassroomLock,
  submitLibrarySequence,
  undoLibrarySymbolInput,
  unlockClassroomExitDoor,
} from '@/engine';
import {
  apiClient,
  ApiClientError,
  audioService,
  createSafeLocalStorage,
  DEFAULT_SOUND_PREFERENCES,
  ensureAnonymousSession,
  GAME_SESSION_STORAGE_KEY,
  GAME_VERSION,
  LEADERBOARD_STORAGE_KEY,
  leaderboardService,
  removeStorageKey,
  saveSoundPreferences,
} from '@/services';
import type {
  AvatarId,
  ClassroomHintId,
  ClassroomHotspotId,
  CorridorDirection,
  FinalGameResult,
  GameState,
  GameStore,
  InventoryItemId,
  LeaderboardEntry,
  LevelId,
  LevelScores,
  LibrarySymbolId,
  SyncStatus,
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

function createInitialSyncStatus(): Record<LevelId, SyncStatus> {
  return { 1: 'idle', 2: 'idle', 3: 'idle', 4: 'idle' };
}

function createInitialSyncErrors(): Record<LevelId, string | null> {
  return { 1: null, 2: null, 3: null, 4: null };
}

function createInitialSessionState(): Omit<GameState, 'soundPreferences'> {
  const levelScores = createInitialLevelScores();
  return {
    sessionId: null,
    playerId: null,
    authUserId: null,
    sessionSource: 'legacy_local',
    challengeSeeds: null,
    gameVersion: GAME_VERSION,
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
    levelSyncStatus: createInitialSyncStatus(),
    levelSyncErrors: createInitialSyncErrors(),
    finalizationSyncStatus: 'idle',
    finalizationError: null,
    classroom: createInitialClassroomState(),
    library: createInitialLibraryState(),
    libraryTrials: initialLibraryTrialState,
    corridor: createInitialCorridorState(),
    corridorHunt: emptyCorridorHunt,
    laboratory: createInitialLaboratoryState(),
    labExperiment: null,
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
        const session = get();
        const current = session.classroom;
        const seed = (session.gameVersion === GAME_VERSION || usesLibraryTrials(session.gameVersion))
          ? session.challengeSeeds?.sessionSeed ?? session.sessionId ?? current.puzzleSeed
          : current.puzzleSeed;
        const baseClassroom = session.gameVersion === '1.1.0-secret'
          ? { ...current, puzzleVersion: 'secret' as const }
          : current;
        const nextClassroom = enterClassroomState(baseClassroom, Date.now(), seed);
        if (nextClassroom !== current) {
          set({ classroom: nextClassroom });
        }
      },

      setClassroomHotspot: (hotspot: ClassroomHotspotId | null) => {
        set((state) => {
          const shouldCloseBook = state.classroom.selectedBook !== null &&
            (hotspot === null || hotspot === 'bookshelf');
          const baseClassroom = shouldCloseBook
            ? selectClassroomBook(state.classroom, 0, Date.now()).state
            : state.classroom;
          return {
            classroom: {
              ...baseClassroom,
              activeHotspot: hotspot,
            },
          };
        });
      },

      inspectClassroomClueAction: (clueId: ClassroomHotspotId) => {
        const result = inspectClassroomClue(get().classroom, clueId, Date.now());
        set({ classroom: result.state });
        return result;
      },

      selectClassroomBookAction: (bookNumber: number) => {
        const result = selectClassroomBook(get().classroom, bookNumber, Date.now());
        set({ classroom: result.state });
        return result;
      },

      setClassroomDecoderShiftAction: (shift: number) => {
        set((state) => ({ classroom: setClassroomDecoderShift(state.classroom, shift) }));
      },

      assembleClassroomFragmentsAction: () => {
        const result = assembleClassroomFragments(get().classroom, Date.now());
        set({ classroom: result.state });
        return result;
      },

      rotateClassroomLockDigitAction: (index: number, digit: number) => {
        set((state) => ({ classroom: rotateClassroomLockDigit(state.classroom, index, digit) }));
      },

      submitClassroomLockAction: () => {
        const result = submitClassroomLock(get().classroom, Date.now());
        set({ classroom: result.state });
        return result;
      },

      submitClassroomAnswerAction: (
        clueId: ClassroomHotspotId,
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

      revealClassroomHintAction: (clueId: ClassroomHintId) => {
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

        if (state.sessionSource === 'server' && state.sessionId) {
          set({ classroom: result.state });
          void get().syncLevelCompletionAction(1);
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

      updateLibraryTrialDraft: (draft) => {
        const state = get();
        if (!usesLibraryTrials(state.gameVersion) || !state.unlockedLevels.includes(2)
          || state.completedLevels.includes(2) || state.libraryTrials.escapedAt !== null) return;
        set({ libraryTrials: { ...state.libraryTrials, ...draft } });
      },

      recordLibraryTrial: (event) => {
        const state = get();
        const seed = state.challengeSeeds?.library;
        if (!seed || !usesLibraryTrials(state.gameVersion)
          || !state.unlockedLevels.includes(2) || state.completedLevels.includes(2)) return null;
        const trials = createLibraryTrials(seed);
        const current = state.libraryTrials;
        const progress = replayLibraryTrials(trials, current.events);
        if (!progress) return null;
        if (event.type === 'observe' && (current.revealAt === null || Date.now() < current.revealAt + 6000)) return null;
        const next = applyTrialEvent(trials, progress, event);
        if (!next) return null;
        set({ libraryTrials: {
          ...current,
          events: [...current.events, event],
          revealAt: event.type === 'observe' ? null : current.revealAt,
          memoryInput: event.type === 'memory' ? [] : current.memoryInput,
          riddleInput: event.type === 'next-riddle' ? '' : current.riddleInput,
          escapedAt: event.type === 'exit' ? Date.now() : current.escapedAt,
        } });
        if (event.type === 'exit') void get().syncLevelCompletionAction(2);
        return next;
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
          state.challengeSeeds?.library ?? state.sessionId,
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
          state.challengeSeeds?.library ?? state.sessionId,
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
          state.challengeSeeds?.library ?? state.sessionId,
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

        if (state.sessionSource === 'server' && state.sessionId) {
          set({ library: result.state });
          void get().syncLevelCompletionAction(2);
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

      beginCorridorHunt: () => {
        const state = get();
        const seed = state.challengeSeeds?.sessionSeed;
        if (!seed || !usesCorridorHunt(state.gameVersion) || !state.unlockedLevels.includes(3)
          || state.corridorHunt.snapshot || state.completedLevels.includes(3)) return;
        set({ corridorHunt: { snapshot: createHuntState(corridorMazeFor(seed)), runs: [], rulesVersion: huntRulesVersion } });
      },

      advanceCorridorHunt: (command) => {
        const state = get();
        const seed = state.challengeSeeds?.sessionSeed;
        const current = state.corridorHunt.snapshot;
        if (!seed || !current || current.escaped || !usesCorridorHunt(state.gameVersion)
          || !state.unlockedLevels.includes(3) || state.completedLevels.includes(3)) return null;
        const snapshot = stepHunt(corridorMazeFor(seed), current, command);
        set({ corridorHunt: { snapshot, runs: appendHuntRun(state.corridorHunt.runs, command), rulesVersion: huntRulesVersion } });
        return snapshot;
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

        if (state.sessionSource === 'server' && state.sessionId) {
          set({
            corridor: result.state,
            inventory: nextInventory,
          });
          void get().syncLevelCompletionAction(3);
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

      enterLabExperiment: () => {
        const state = get();
        const seed = state.challengeSeeds?.sessionSeed;
        if (!seed || state.gameVersion !== LAB_EXPERIMENT_VERSION || !state.unlockedLevels.includes(4)
          || state.completedLevels.includes(4) || state.labExperiment?.seed === seed) return;
        set({ labExperiment: createLabExperimentSave(seed, Date.now()) });
      },

      dispatchLabExperiment: (action) => {
        const state = get();
        if (state.gameVersion !== LAB_EXPERIMENT_VERSION || !state.labExperiment
          || state.labExperiment.seed !== state.challengeSeeds?.sessionSeed
          || !state.unlockedLevels.includes(4) || state.completedLevels.includes(4)) return false;
        const result = applyExperimentAction(state.labExperiment, action, Date.now());
        if (!result) return false;
        set({ labExperiment: result.save });
        return action.type === 'test' ? result.solved : true;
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

        if (state.sessionSource === 'server' && state.sessionId) {
          set({ laboratory: result.state });
          void get().syncLevelCompletionAction(4);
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

      registerPlayerAndSession: async (
        playerName: string,
        avatarId: AvatarId,
      ) => {
        const current = get();
        const normalizedName = normalizeNickname(playerName);

        try {
          if (
            current.sessionSource === 'server' &&
            current.sessionId &&
            current.gameStatus === 'in_progress'
          ) {
            await apiClient
              .abandonSession(current.sessionId, 'replaced_by_new_registration')
              .catch(() => undefined);
          }

          const auth = await startNewAnonymousProfile();
          const { player, avatarFallback } = await apiClient.registerPlayer({
            playerName: normalizedName,
            avatarId,
          });
          const { session } = await apiClient.createSession(player.id);

          const freshSession = createInitialSessionState();
          set({
            ...freshSession,
            sessionId: session.sessionId,
            playerId: player.id,
            authUserId: auth.userId,
            sessionSource: 'server',
            challengeSeeds: session.challengeSeeds,
            gameVersion: session.gameVersion,
            playerName: player.playerName,
            avatarId: player.avatarId,
            introCompleted: false,
            currentLevel: session.currentLevel,
            unlockedLevels: session.unlockedLevels,
            completedLevels: session.completedLevels,
            levelScores: session.levelScores,
            totalScore: session.totalScore,
            gameStatus: 'in_progress',
            inventory: session.inventory,
            mainGateUnlocked: session.mainGateUnlocked,
            sessionStartedAt: session.startedAt,
            completedAt: null,
            finalResult: null,
          });

          return { ok: true, sessionId: session.sessionId, avatarFallback };
        } catch (err) {
          const message =
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : 'Failed to register player and start a server session.';
          return { ok: false, error: message };
        }
      },

      syncLevelCompletionAction: async (levelId: LevelId) => {
        const state = get();
        if (state.sessionSource !== 'server' || !state.sessionId) {
          return { ok: true };
        }

        if (state.completedLevels.includes(levelId)) {
          set((prev) => ({
            levelSyncStatus: { ...prev.levelSyncStatus, [levelId]: 'synced' },
            levelSyncErrors: { ...prev.levelSyncErrors, [levelId]: null },
          }));
          return { ok: true };
        }

        if (state.levelSyncStatus[levelId] === 'submitting') {
          return { ok: true };
        }

        set((prev) => ({
          levelSyncStatus: { ...prev.levelSyncStatus, [levelId]: 'submitting' },
          levelSyncErrors: { ...prev.levelSyncErrors, [levelId]: null },
        }));

        try {
          let payload: Record<string, unknown>;
          let durationSeconds: number | undefined;

          if (levelId === 1) {
            const c = state.classroom;
            payload = state.gameVersion === '1.0.0-mvp'
              ? {
                  answers: {
                    blackboard: c.submittedAnswers?.blackboard ?? 'clock',
                    notebook: c.submittedAnswers?.notebook ?? 'piano',
                    textbook: c.submittedAnswers?.textbook ?? 'towel',
                  },
                  wrongAnswers: c.wrongAnswers,
                  hintsUsed: c.hintedIds,
                  drawerOpened: c.drawerOpened,
                  keyCollected: c.keyCollected,
                  doorUnlocked: c.doorUnlocked,
                }
              : buildClassroomCompletionPayload(c);
            if (c.startedAt && c.completedAt) {
              durationSeconds = Math.max(
                0,
                Math.floor((c.completedAt - c.startedAt) / 1000),
              );
            }
          } else if (levelId === 2 && usesLibraryTrials(state.gameVersion)) {
            const trial = state.libraryTrials;
            payload = { events: trial.events };
            if (trial.startedAt !== null && trial.escapedAt !== null) {
              durationSeconds = Math.min(86400, Math.max(0, Math.floor((trial.escapedAt - trial.startedAt) / 1000)));
            }
          } else if (levelId === 2) {
            const l = state.library;
            const rounds = ([1, 2, 3] as const).map((r) => {
              const sub = l.completedRoundSubmissions?.[r];
              return {
                round: r,
                seed: sub?.seed || undefined,
                submittedSequence: sub?.submittedSequence ?? [],
              };
            });
            payload = {
              rounds,
              incorrectAttempts: l.incorrectAttempts,
              timeoutCount: l.timeoutCount,
              doorExited: l.doorUnlocked,
            };
            if (l.startedAt && l.completedAt) {
              durationSeconds = Math.max(
                0,
                Math.floor((l.completedAt - l.startedAt) / 1000),
              );
            }
          } else if (levelId === 3 && usesCorridorHunt(state.gameVersion)) {
            const hunt = state.corridorHunt;
            payload = { runs: hunt.runs };
            durationSeconds = Math.floor((hunt.snapshot?.tick ?? 0) * HUNT_TICK_MS / 1000);
          } else if (levelId === 3) {
            const cor = state.corridor;
            payload = {
              moves: cor.attemptMoveHistory ?? [],
              failedAttempts: cor.failedAttempts,
              includeChangingWall: true,
            };
            if (cor.startedAt && cor.completedAt) {
              durationSeconds = Math.max(
                0,
                Math.floor((cor.completedAt - cor.startedAt) / 1000),
              );
            }
          } else if (state.gameVersion === LAB_EXPERIMENT_VERSION) {
            const experiment = state.labExperiment;
            if (!experiment || experiment.completedAt === null) {
              throw new Error('Complete all three Laboratory experiments before opening the exit.');
            }
            payload = { events: experiment.events };
            durationSeconds = Math.min(86400, Math.max(0, Math.floor((experiment.completedAt - experiment.startedAt) / 1000)));
          } else {
            const lab = state.laboratory;
            payload = {
              rotations: lab.attemptRotationHistory ?? [],
              failedAttempts: lab.failedAttempts,
            };
            if (lab.startedAt && lab.completedAt) {
              durationSeconds = Math.max(
                0,
                Math.floor((lab.completedAt - lab.startedAt) / 1000),
              );
            }
          }

          const res = await apiClient.completeLevel(state.sessionId, levelId, {
            payload,
            durationSeconds,
            idempotencyKey: `${state.sessionId}:level:${levelId}`,
          });

          set((prev) => ({
            levelScores: res.levelScores,
            totalScore: res.totalScore,
            unlockedLevels: res.unlockedLevels,
            completedLevels: res.completedLevels,
            inventory: res.inventory,
            currentLevel: res.currentLevel,
            mainGateUnlocked: res.mainGateUnlocked,
            levelSyncStatus: { ...prev.levelSyncStatus, [levelId]: 'synced' },
            levelSyncErrors: { ...prev.levelSyncErrors, [levelId]: null },
          }));

          return { ok: true };
        } catch (err) {
          const message =
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : `Failed to validate Level ${levelId} on the server.`;
          set((prev) => ({
            levelSyncStatus: { ...prev.levelSyncStatus, [levelId]: 'error' },
            levelSyncErrors: { ...prev.levelSyncErrors, [levelId]: message },
          }));
          return { ok: false, error: message };
        }
      },

      reconcileServerSessionAction: async () => {
        const state = get();
        if (state.sessionSource !== 'server' || !state.sessionId) {
          return;
        }
        try {
          await ensureAnonymousSession();
          const { session } = await apiClient.getSession(state.sessionId);
          if (get().sessionId !== state.sessionId) return;

          set((prev) => ({
            playerId: session.playerId,
            playerName: session.playerName,
            avatarId: session.avatarId,
            challengeSeeds: session.challengeSeeds,
            gameVersion: session.gameVersion,
            currentLevel: session.currentLevel,
            unlockedLevels: session.unlockedLevels,
            completedLevels: session.completedLevels,
            levelScores: session.levelScores,
            totalScore: session.totalScore,
            inventory: session.inventory,
            mainGateUnlocked: session.mainGateUnlocked,
            gameStatus: session.status,
            sessionStartedAt: session.startedAt,
            completedAt: session.completedAt,
            finalResult: session.finalResult ?? prev.finalResult,
            levelSyncStatus: {
              1: session.completedLevels.includes(1)
                ? 'synced'
                : prev.levelSyncStatus[1],
              2: session.completedLevels.includes(2)
                ? 'synced'
                : prev.levelSyncStatus[2],
              3: session.completedLevels.includes(3)
                ? 'synced'
                : prev.levelSyncStatus[3],
              4: session.completedLevels.includes(4)
                ? 'synced'
                : prev.levelSyncStatus[4],
            },
          }));
        } catch (error) {
          if (error instanceof ApiClientError && error.code === 'SESSION_NOT_FOUND' && get().sessionId === state.sessionId) {
            get().resetProgress();
          }
        }
      },

      finalizeServerEscapeAction: async () => {
        const state = get();
        if (state.sessionSource !== 'server' || !state.sessionId) {
          return get().finalizeEscapeAction();
        }

        if (state.gameStatus === 'completed' && state.finalResult) {
          return {
            ok: true,
            result: state.finalResult,
            alreadyFinalized: true,
          };
        }

        if (state.finalizationSyncStatus === 'submitting') {
          return {
            ok: false,
            result: null,
            alreadyFinalized: false,
          };
        }

        set({
          finalizationSyncStatus: 'submitting',
          finalizationError: null,
        });

        try {
          const res = await apiClient.finalizeSession(state.sessionId);
          set({
            gameStatus: res.session.status,
            completedAt: res.result.completedAt,
            totalScore: res.result.totalScore,
            levelScores: res.result.levelScores,
            mainGateUnlocked: true,
            finalResult: res.result,
            finalizationSyncStatus: 'synced',
            finalizationError: null,
          });
          return {
            ok: true,
            result: res.result,
            alreadyFinalized: res.alreadyFinalized,
          };
        } catch (err) {
          const message =
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : 'Unable to finalize your escape on the server.';
          set({
            finalizationSyncStatus: 'error',
            finalizationError: message,
          });
          return {
            ok: false,
            result: null,
            alreadyFinalized: false,
            error: message,
          };
        }
      },

      playAgainSameProfileAsync: async () => {
        const current = get();
        if (!current.playerId || current.playerName.trim().length < 2) {
          return { ok: false, error: 'No registered player profile found.' };
        }

        try {
          if (
            current.sessionSource === 'server' &&
            current.sessionId &&
            current.gameStatus === 'in_progress'
          ) {
            await apiClient
              .abandonSession(current.sessionId, 'play_again')
              .catch(() => undefined);
          }

          await ensureAnonymousSession();
          const { session } = await apiClient.createSession(current.playerId);
          const freshSession = createInitialSessionState();

          set({
            ...freshSession,
            sessionId: session.sessionId,
            playerId: current.playerId,
            authUserId: current.authUserId,
            sessionSource: 'server',
            challengeSeeds: session.challengeSeeds,
            gameVersion: session.gameVersion,
            playerName: current.playerName,
            avatarId: current.avatarId,
            introCompleted: true,
            currentLevel: session.currentLevel,
            unlockedLevels: session.unlockedLevels,
            completedLevels: session.completedLevels,
            levelScores: session.levelScores,
            totalScore: session.totalScore,
            gameStatus: 'in_progress',
            inventory: session.inventory,
            mainGateUnlocked: session.mainGateUnlocked,
            sessionStartedAt: session.startedAt,
            completedAt: null,
            finalResult: null,
          });

          return { ok: true, sessionId: session.sessionId };
        } catch (err) {
          const message =
            err instanceof ApiClientError || err instanceof Error
              ? err.message
              : 'Unable to start a new game session.';
          return { ok: false, error: message };
        }
      },

      abandonAndResetAsync: async () => {
        const current = get();
        if (
          current.sessionSource === 'server' &&
          current.sessionId &&
          current.gameStatus === 'in_progress'
        ) {
          await apiClient
            .abandonSession(current.sessionId, 'player_reset')
            .catch(() => undefined);
        }
        get().resetProgress();
      },
    }),
    {
      name: GAME_SESSION_STORAGE_KEY,
      version: 2,
      storage: createJSONStorage(createSafeLocalStorage),
      migrate: (persistedState, version) => {
        if (version >= 2) return persistedState;
        removeStorageKey(LEADERBOARD_STORAGE_KEY);
        return { soundPreferences: (persistedState as Partial<GameState> | null)?.soundPreferences };
      },
      partialize: (state): GameState => ({
        sessionId: state.sessionId,
        playerId: state.playerId,
        authUserId: state.authUserId,
        sessionSource: state.sessionSource,
        challengeSeeds: state.challengeSeeds,
        gameVersion: state.gameVersion,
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
        levelSyncStatus: state.levelSyncStatus,
        levelSyncErrors: state.levelSyncErrors,
        finalizationSyncStatus: state.finalizationSyncStatus,
        finalizationError: state.finalizationError,
        classroom: state.classroom,
        library: state.library,
        libraryTrials: state.libraryTrials,
        corridor: state.corridor,
        corridorHunt: state.corridorHunt,
        laboratory: state.laboratory,
        labExperiment: state.labExperiment,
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
          sessionSource:
            saved.sessionSource === 'server' ? 'server' : 'legacy_local',
          authUserId: saved.authUserId ?? null,
          challengeSeeds: saved.challengeSeeds ?? null,
          gameVersion: saved.gameVersion ?? GAME_VERSION,
          libraryTrials: saved.libraryTrials ?? initialLibraryTrialState,
          corridorHunt: completedLevels.includes(3)
            ? saved.corridorHunt ?? emptyCorridorHunt
            : restoreCorridorHunt(saved.corridorHunt, saved.challengeSeeds?.sessionSeed),
          labExperiment: saved.gameVersion === LAB_EXPERIMENT_VERSION
            && saved.labExperiment?.seed === saved.challengeSeeds?.sessionSeed
            ? saved.labExperiment ?? null : null,
          levelSyncStatus: {
            ...createInitialSyncStatus(),
            ...(saved.levelSyncStatus ?? {}),
            ...(saved.gameVersion && usesLibraryTrials(saved.gameVersion) && saved.levelSyncStatus?.[2] !== 'synced'
              ? { 2: 'idle' as const } : {}),
            ...(usesCorridorHunt(saved.gameVersion ?? GAME_VERSION) && saved.levelSyncStatus?.[3] !== 'synced'
              ? { 3: 'idle' as const } : {}),
            ...(saved.gameVersion === LAB_EXPERIMENT_VERSION && saved.levelSyncStatus?.[4] !== 'synced'
              ? { 4: 'idle' as const } : {}),
          },
          levelSyncErrors: createInitialSyncErrors(),
          finalizationSyncStatus:
            saved.finalizationSyncStatus === 'synced' ? 'synced' : 'idle',
          finalizationError: null,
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
