import type { CorridorHuntSave, HuntCommand, HuntState } from '@/engine/corridorHunt';
import type { LibraryTrialState, LibraryTrialDraft } from '@/engine/libraryTrials';
import type { TrialEvent, TrialProgress } from '@/engine/libraryTrials';
import type { ExperimentAction, LabExperimentSave } from '@/engine/laboratoryExperiment';
import type {
  ClassroomActionResult,
  ClassroomHintId,
  ClassroomHotspotId,
  ClassroomState,
} from './classroom';
import type {
  CorridorActionResult,
  CorridorDirection,
  CorridorState,
} from './corridor';
import type { LabActionResult, LaboratoryState } from './laboratory';
import type { FinalGameResult } from './leaderboard';
import type {
  LibraryActionResult,
  LibraryState,
  LibrarySymbolId,
} from './library';

export type LevelId = 1 | 2 | 3 | 4;

export type AvatarId = 'leo' | 'maya' | 'zane' | 'aria' | 'elias' | 'ravi' | 'noah' | 'imani' | 'sofia' | 'freya';

export type InventoryItemId = 'classroom_key' | 'library_pass' | 'security_key';

export type GameStatus = 'idle' | 'in_progress' | 'completed' | 'abandoned';

export type RoomVisualState = 'locked' | 'unlocked' | 'active' | 'completed';

export type ScreenDestination =
  | 'register'
  | 'continue'
  | 'leaderboard'
  | 'how-to-play';

export interface SoundPreferences {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  reducedMotion: boolean;
}

export interface AvatarOption {
  id: AvatarId;
  name: string;
  shortName: string;
  trait: string;
  accentHex: string;
  gender: 'male' | 'female';
  portraitIndex: number;
}

export interface AvatarFallback {
  requested: AvatarId;
  applied: AvatarId;
}

export interface StoryScene {
  id: string;
  sceneNumber: number;
  timeLabel: string;
  badge: string;
  title: string;
  description: string;
  alt: string;
  backdropKey: 'scene1' | 'scene2' | 'scene3' | 'scene4';
  expectedImagePath: string;
}

export interface LevelMetadata {
  id: LevelId;
  slug: 'classroom' | 'library' | 'corridor' | 'laboratory';
  name: string;
  shortName: string;
  subtitle: string;
  description: string;
  rewardItem: InventoryItemId | null;
  rewardLabel: string;
  maxScore: number;
}

export interface AchievementBand {
  id: string;
  title: string;
  minScore: number;
  maxScore: number;
  description: string;
}

export interface MilestoneDestinationStatus {
  destination: ScreenDestination;
  label: string;
  ready: boolean;
  availableInMilestone: string;
  title: string;
  message: string;
}

export type LevelScores = Record<LevelId, number>;

export type SessionSource = 'server' | 'legacy_local';

export type SyncStatus = 'idle' | 'submitting' | 'synced' | 'error';

export interface ChallengeSeeds {
  sessionSeed: string;
  library: string;
}

export interface GameState {
  sessionId: string | null;
  playerId: string | null;
  authUserId: string | null;
  sessionSource: SessionSource;
  challengeSeeds: ChallengeSeeds | null;
  gameVersion: string;
  playerName: string;
  avatarId: AvatarId;
  introCompleted: boolean;
  currentLevel: LevelId;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  levelScores: LevelScores;
  totalScore: number;
  gameStatus: GameStatus;
  inventory: InventoryItemId[];
  mainGateUnlocked: boolean;
  sessionStartedAt: number | null;
  completedAt: number | null;
  finalResult: FinalGameResult | null;
  levelSyncStatus: Record<LevelId, SyncStatus>;
  levelSyncErrors: Record<LevelId, string | null>;
  finalizationSyncStatus: SyncStatus;
  finalizationError: string | null;
  classroom: ClassroomState;
  library: LibraryState;
  libraryTrials: LibraryTrialState;
  corridor: CorridorState;
  corridorHunt: CorridorHuntSave;
  laboratory: LaboratoryState;
  labExperiment: LabExperimentSave | null;
  soundPreferences: SoundPreferences;
}

export interface GameActions {
  setPlayerName: (name: string) => void;
  setAvatarId: (avatarId: AvatarId) => void;
  registerPlayer: (playerName: string, avatarId: AvatarId) => string;
  completeIntroduction: () => void;
  setCurrentLevel: (level: LevelId) => void;
  toggleMusic: () => void;
  toggleSfx: () => void;
  toggleReducedMotion: () => void;
  startNewSession: (playerName?: string, avatarId?: AvatarId) => void;
  resetProgress: () => void;
  enterClassroom: () => void;
  setClassroomHotspot: (hotspot: ClassroomHotspotId | null) => void;
  inspectClassroomClueAction: (
    clueId: ClassroomHotspotId,
  ) => ClassroomActionResult;
  selectClassroomBookAction: (bookNumber: number) => ClassroomActionResult;
  setClassroomDecoderShiftAction: (shift: number) => void;
  assembleClassroomFragmentsAction: () => ClassroomActionResult;
  rotateClassroomLockDigitAction: (index: number, digit: number) => void;
  submitClassroomLockAction: () => ClassroomActionResult;
  submitClassroomAnswerAction: (
    clueId: ClassroomHotspotId,
    rawAnswer: string,
  ) => ClassroomActionResult;
  revealClassroomHintAction: (
    clueId: ClassroomHintId,
  ) => ClassroomActionResult;
  openTeacherDrawerAction: () => ClassroomActionResult;
  collectClassroomKeyAction: () => ClassroomActionResult;
  unlockClassroomDoorAction: () => ClassroomActionResult;
  updateLibraryTrialDraft: (draft: Partial<LibraryTrialDraft>) => void;
  recordLibraryTrial: (event: TrialEvent) => TrialProgress | null;
  enterLibraryAction: () => void;
  reconcileLibraryClockAction: () => LibraryState;
  beginLibraryChallengeAction: (customSeed?: string) => LibraryActionResult;
  replayLibraryIntroAction: () => void;
  appendLibrarySymbolAction: (symbolId: LibrarySymbolId) => LibraryActionResult;
  undoLibrarySymbolAction: () => LibraryActionResult;
  clearLibraryInputAction: () => LibraryActionResult;
  submitLibrarySequenceAction: () => LibraryActionResult;
  continueLibraryRoundAction: (customSeed?: string) => LibraryActionResult;
  retryLibraryRoundAction: (customSeed?: string) => LibraryActionResult;
  pauseLibraryChallengeAction: () => void;
  resumeLibraryChallengeAction: () => void;
  completeLibraryDoorExitAction: () => LibraryActionResult;
  beginCorridorHunt: () => void;
  advanceCorridorHunt: (command: HuntCommand) => HuntState | null;
  enterCorridorAction: () => void;
  beginCorridorChallengeAction: () => void;
  moveCorridorPlayerAction: (direction: CorridorDirection) => CorridorActionResult;
  retryCorridorAttemptAction: (options?: {
    voluntaryRestart?: boolean;
  }) => CorridorActionResult;
  pauseCorridorChallengeAction: () => void;
  resumeCorridorChallengeAction: () => void;
  enterLaboratoryAction: () => void;
  enterLabExperiment: () => void;
  dispatchLabExperiment: (action: ExperimentAction) => boolean;
  beginLaboratoryChallengeAction: () => void;
  rotateLabMirrorAction: (row: number, col: number) => LabActionResult;
  retryLaboratoryAttemptAction: (options?: {
    voluntaryRestart?: boolean;
  }) => LabActionResult;
  pauseLaboratoryChallengeAction: () => void;
  resumeLaboratoryChallengeAction: () => void;
  finalizeEscapeAction: () => {
    ok: boolean;
    result: FinalGameResult | null;
    alreadyFinalized: boolean;
  };
  playAgainSameProfile: () => string;
  registerPlayerAndSession: (
    playerName: string,
    avatarId: AvatarId,
  ) => Promise<{
    ok: boolean;
    sessionId?: string;
    error?: string;
    avatarFallback?: AvatarFallback;
  }>;
  syncLevelCompletionAction: (
    levelId: LevelId,
  ) => Promise<{ ok: boolean; error?: string }>;
  reconcileServerSessionAction: () => Promise<void>;
  finalizeServerEscapeAction: () => Promise<{
    ok: boolean;
    result: FinalGameResult | null;
    alreadyFinalized: boolean;
    error?: string;
  }>;
  playAgainSameProfileAsync: () => Promise<{
    ok: boolean;
    sessionId?: string;
    error?: string;
  }>;
  abandonAndResetAsync: () => Promise<void>;
}

export type GameStore = GameState & GameActions;
