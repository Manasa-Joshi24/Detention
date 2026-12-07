export type LibrarySymbolId =
  | 'star'
  | 'moon'
  | 'diamond'
  | 'triangle'
  | 'clover'
  | 'circle';

export type LibraryRoundNumber = 1 | 2 | 3;

export type LibraryChallengeState =
  | 'INTRODUCTION'
  | 'READY'
  | 'SHOW_SEQUENCE'
  | 'PLAYER_INPUT'
  | 'VALIDATING'
  | 'ROUND_SUCCESS'
  | 'ROUND_FAILED'
  | 'PAUSED'
  | 'LEVEL_COMPLETE';

export type LibraryPausedFromState = 'READY' | 'SHOW_SEQUENCE' | 'PLAYER_INPUT';

export type LibraryFailureReason =
  | 'incorrect_sequence'
  | 'answer_timeout'
  | null;

export type LibraryEventType =
  | 'round_started'
  | 'sequence_displayed'
  | 'answer_submitted'
  | 'round_completed'
  | 'incorrect_sequence'
  | 'answer_timeout'
  | 'round_retried'
  | 'level_completed';

export interface LibraryActionLogEntry {
  type: LibraryEventType;
  round: LibraryRoundNumber;
  attemptId: string | null;
  seed: string | null;
  timestamp: number;
  detail: string;
  penalty?: number;
}

export interface LibraryRoundConfig {
  round: LibraryRoundNumber;
  sequenceLength: number;
  memoriseSeconds: number;
  answerSeconds: number;
  label: string;
}

export interface LibrarySymbolDefinition {
  id: LibrarySymbolId;
  name: string;
  colorToken: 'gold' | 'primary' | 'secondary' | 'warning' | 'success' | 'danger';
  borderClass: string;
  textClass: string;
  glowClass: string;
  activeBgClass: string;
}

export interface LibraryState {
  startedAt: number | null;
  completedAt: number | null;
  introViewed: boolean;
  challengeState: LibraryChallengeState;
  pausedFromState: LibraryPausedFromState | null;
  currentRound: LibraryRoundNumber;
  completedRounds: LibraryRoundNumber[];
  attemptCounter: number;
  attemptId: string | null;
  currentSeed: string | null;
  currentSequence: LibrarySymbolId[];
  playerInput: LibrarySymbolId[];
  incorrectAttempts: number;
  timeoutCount: number;
  lastFailureReason: LibraryFailureReason;
  sequenceDisplayedAttemptId: string | null;
  penalizedAttemptId: string | null;
  readyDeadline: number | null;
  revealDeadline: number | null;
  answerDeadline: number | null;
  doorUnlocked: boolean;
  completed: boolean;
  completedRoundSubmissions?: Partial<
    Record<
      LibraryRoundNumber,
      {
        round: LibraryRoundNumber;
        seed: string;
        submittedSequence: LibrarySymbolId[];
      }
    >
  >;
  actionHistory: LibraryActionLogEntry[];
}

export type LibraryFeedbackKind = 'success' | 'error' | 'warning' | 'info';

export interface LibraryActionResult {
  ok: boolean;
  state: LibraryState;
  message: string;
  feedbackKind: LibraryFeedbackKind;
  penaltyApplied: number;
  newlyCompleted?: boolean;
  finalScore?: number;
}
