import {
  LIBRARY_MAX_SCORE,
  LIBRARY_NARRATIVE,
  LIBRARY_PENALTY_POINTS,
  LIBRARY_READY_SECONDS,
  LIBRARY_ROUND_BY_NUMBER,
  LIBRARY_SYMBOL_BY_ID,
  LIBRARY_SYMBOL_IDS,
  LIBRARY_TOTAL_ROUNDS,
} from '@/data/libraryChallenge';
import type {
  LibraryActionResult,
  LibraryChallengeState,
  LibraryPausedFromState,
  LibraryRoundConfig,
  LibraryRoundNumber,
  LibraryState,
  LibrarySymbolId,
} from '@/types';

const VALID_CHALLENGE_STATES: readonly LibraryChallengeState[] = [
  'INTRODUCTION',
  'READY',
  'SHOW_SEQUENCE',
  'PLAYER_INPUT',
  'VALIDATING',
  'ROUND_SUCCESS',
  'ROUND_FAILED',
  'PAUSED',
  'LEVEL_COMPLETE',
];

const VALID_PAUSED_FROM: readonly LibraryPausedFromState[] = [
  'READY',
  'SHOW_SEQUENCE',
  'PLAYER_INPUT',
];

function isValidSymbolId(value: unknown): value is LibrarySymbolId {
  return (
    typeof value === 'string' &&
    LIBRARY_SYMBOL_IDS.includes(value as LibrarySymbolId)
  );
}

function isValidRoundNumber(value: unknown): value is LibraryRoundNumber {
  return value === 1 || value === 2 || value === 3;
}

function sanitizeSymbolArray(
  values: unknown,
  maxLen?: number,
): LibrarySymbolId[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const filtered: LibrarySymbolId[] = [];
  for (const item of values) {
    if (isValidSymbolId(item)) {
      filtered.push(item);
      if (typeof maxLen === 'number' && filtered.length >= maxLen) {
        break;
      }
    }
  }
  return filtered;
}

function sanitizeCompletedRounds(values: unknown): LibraryRoundNumber[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const seen = new Set<LibraryRoundNumber>();
  for (const item of values) {
    if (isValidRoundNumber(item)) {
      seen.add(item);
    }
  }
  return ([1, 2, 3] as const).filter((r) => seen.has(r));
}

export function getLibraryRoundConfig(
  round: LibraryRoundNumber,
): LibraryRoundConfig {
  return LIBRARY_ROUND_BY_NUMBER[round];
}

export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createSeededRng(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRoundSeed(
  sessionId: string | null,
  round: LibraryRoundNumber,
  attemptCounter: number,
): string {
  const safeSession = sessionId && sessionId.trim() ? sessionId.trim() : 'local';
  return `${safeSession}:library:r${round}:a${attemptCounter}`;
}

export function generateLibrarySequence(
  length: number,
  seed: string,
): LibrarySymbolId[] {
  const safeLength = Math.max(1, Math.min(12, Math.floor(length)));
  const rng = createSeededRng(seed);
  const sequence: LibrarySymbolId[] = [];
  for (let i = 0; i < safeLength; i += 1) {
    const idx = Math.floor(rng() * LIBRARY_SYMBOL_IDS.length);
    sequence.push(LIBRARY_SYMBOL_IDS[idx]);
  }
  return sequence;
}

export function calculateLibraryScore(
  incorrectAttempts: number,
  timeoutCount: number,
): number {
  const safeIncorrect =
    Number.isFinite(incorrectAttempts) && incorrectAttempts > 0
      ? Math.floor(incorrectAttempts)
      : 0;
  const safeTimeouts =
    Number.isFinite(timeoutCount) && timeoutCount > 0
      ? Math.floor(timeoutCount)
      : 0;

  const raw =
    LIBRARY_MAX_SCORE -
    safeIncorrect * LIBRARY_PENALTY_POINTS -
    safeTimeouts * LIBRARY_PENALTY_POINTS;

  return Math.max(0, Math.min(LIBRARY_MAX_SCORE, Math.round(raw)));
}

export function formatRemainingSeconds(
  deadlineMs: number | null,
  nowMs: number,
): string {
  if (deadlineMs === null || !Number.isFinite(deadlineMs)) {
    return '00:00';
  }
  const remainingSec = Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
  const minutes = Math.floor(remainingSec / 60);
  const seconds = remainingSec % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getRemainingSecondsCount(
  deadlineMs: number | null,
  nowMs: number,
): number {
  if (deadlineMs === null || !Number.isFinite(deadlineMs)) {
    return 0;
  }
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000));
}

export function createInitialLibraryState(
  startedAt: number | null = null,
): LibraryState {
  return {
    startedAt,
    completedAt: null,
    introViewed: false,
    challengeState: 'INTRODUCTION',
    pausedFromState: null,
    currentRound: 1,
    completedRounds: [],
    attemptCounter: 0,
    attemptId: null,
    currentSeed: null,
    currentSequence: [],
    playerInput: [],
    incorrectAttempts: 0,
    timeoutCount: 0,
    lastFailureReason: null,
    sequenceDisplayedAttemptId: null,
    penalizedAttemptId: null,
    readyDeadline: null,
    revealDeadline: null,
    answerDeadline: null,
    doorUnlocked: false,
    completed: false,
    completedRoundSubmissions: {},
    actionHistory: [],
  };
}

export function normalizePersistedLibraryState(raw: unknown): LibraryState {
  if (!raw || typeof raw !== 'object') {
    return createInitialLibraryState();
  }

  const candidate = raw as Partial<LibraryState>;
  const completedRounds = sanitizeCompletedRounds(candidate.completedRounds);
  const currentRound: LibraryRoundNumber = isValidRoundNumber(
    candidate.currentRound,
  )
    ? candidate.currentRound
    : 1;
  const roundConfig = getLibraryRoundConfig(currentRound);

  const incorrectAttempts =
    typeof candidate.incorrectAttempts === 'number' &&
    Number.isFinite(candidate.incorrectAttempts) &&
    candidate.incorrectAttempts >= 0
      ? Math.floor(candidate.incorrectAttempts)
      : 0;

  const timeoutCount =
    typeof candidate.timeoutCount === 'number' &&
    Number.isFinite(candidate.timeoutCount) &&
    candidate.timeoutCount >= 0
      ? Math.floor(candidate.timeoutCount)
      : 0;

  const attemptCounter =
    typeof candidate.attemptCounter === 'number' &&
    Number.isFinite(candidate.attemptCounter) &&
    candidate.attemptCounter >= 0
      ? Math.floor(candidate.attemptCounter)
      : 0;

  const currentSeed =
    typeof candidate.currentSeed === 'string' && candidate.currentSeed.trim()
      ? candidate.currentSeed
      : null;

  const parsedSeq = sanitizeSymbolArray(
    candidate.currentSequence,
    roundConfig.sequenceLength,
  );
  const currentSequence =
    parsedSeq.length === roundConfig.sequenceLength
      ? parsedSeq
      : currentSeed
        ? generateLibrarySequence(roundConfig.sequenceLength, currentSeed)
        : [];

  const playerInput = sanitizeSymbolArray(
    candidate.playerInput,
    roundConfig.sequenceLength,
  );

  const doorUnlocked = completedRounds.length >= LIBRARY_TOTAL_ROUNDS;
  const completed = doorUnlocked && Boolean(candidate.completed);

  const rawState = candidate.challengeState;
  let challengeState: LibraryChallengeState =
    typeof rawState === 'string' &&
    VALID_CHALLENGE_STATES.includes(rawState as LibraryChallengeState)
      ? (rawState as LibraryChallengeState)
      : candidate.introViewed
        ? 'READY'
        : 'INTRODUCTION';

  if (completed) {
    challengeState = 'LEVEL_COMPLETE';
  } else if (challengeState === 'LEVEL_COMPLETE') {
    challengeState = doorUnlocked ? 'ROUND_SUCCESS' : 'READY';
  } else if (challengeState === 'VALIDATING') {
    challengeState = 'PLAYER_INPUT';
  }

  const pausedFromState =
    challengeState === 'PAUSED' &&
    typeof candidate.pausedFromState === 'string' &&
    VALID_PAUSED_FROM.includes(
      candidate.pausedFromState as LibraryPausedFromState,
    )
      ? (candidate.pausedFromState as LibraryPausedFromState)
      : null;

  if (challengeState === 'PAUSED' && !pausedFromState) {
    challengeState = 'PLAYER_INPUT';
  }

  const readyDeadline =
    typeof candidate.readyDeadline === 'number' &&
    Number.isFinite(candidate.readyDeadline)
      ? candidate.readyDeadline
      : null;

  const revealDeadline =
    typeof candidate.revealDeadline === 'number' &&
    Number.isFinite(candidate.revealDeadline)
      ? candidate.revealDeadline
      : null;

  const answerDeadline =
    typeof candidate.answerDeadline === 'number' &&
    Number.isFinite(candidate.answerDeadline)
      ? candidate.answerDeadline
      : null;

  const hasValidAttempt =
    currentSequence.length === roundConfig.sequenceLength &&
    Boolean(candidate.attemptId);

  if (
    !hasValidAttempt &&
    (challengeState === 'READY' ||
      challengeState === 'SHOW_SEQUENCE' ||
      challengeState === 'PLAYER_INPUT' ||
      challengeState === 'PAUSED')
  ) {
    challengeState = candidate.introViewed ? 'ROUND_FAILED' : 'INTRODUCTION';
  }

  const startedAt =
    typeof candidate.startedAt === 'number' &&
    Number.isFinite(candidate.startedAt)
      ? candidate.startedAt
      : null;

  const completedAt =
    completed &&
    typeof candidate.completedAt === 'number' &&
    Number.isFinite(candidate.completedAt)
      ? candidate.completedAt
      : null;

  const actionHistory = Array.isArray(candidate.actionHistory)
    ? candidate.actionHistory.slice(-80)
    : [];

  return {
    startedAt,
    completedAt,
    introViewed: Boolean(candidate.introViewed),
    challengeState,
    pausedFromState,
    currentRound,
    completedRounds,
    attemptCounter,
    attemptId: typeof candidate.attemptId === 'string' ? candidate.attemptId : null,
    currentSeed,
    currentSequence,
    playerInput,
    incorrectAttempts,
    timeoutCount,
    lastFailureReason:
      candidate.lastFailureReason === 'incorrect_sequence' ||
      candidate.lastFailureReason === 'answer_timeout'
        ? candidate.lastFailureReason
        : null,
    sequenceDisplayedAttemptId:
      typeof candidate.sequenceDisplayedAttemptId === 'string'
        ? candidate.sequenceDisplayedAttemptId
        : null,
    penalizedAttemptId:
      typeof candidate.penalizedAttemptId === 'string'
        ? candidate.penalizedAttemptId
        : null,
    readyDeadline,
    revealDeadline,
    answerDeadline,
    doorUnlocked,
    completed,
    actionHistory,
  };
}

function recordTimeoutFailure(state: LibraryState, nowMs: number): LibraryState {
  if (state.attemptId && state.penalizedAttemptId === state.attemptId) {
    return {
      ...state,
      challengeState: 'ROUND_FAILED',
      pausedFromState: null,
      lastFailureReason: 'answer_timeout',
      playerInput: [],
    };
  }

  return {
    ...state,
    challengeState: 'ROUND_FAILED',
    pausedFromState: null,
    timeoutCount: state.timeoutCount + 1,
    penalizedAttemptId: state.attemptId ?? `timeout_${nowMs}`,
    lastFailureReason: 'answer_timeout',
    playerInput: [],
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'answer_timeout',
        round: state.currentRound,
        attemptId: state.attemptId,
        seed: state.currentSeed,
        timestamp: nowMs,
        detail: `Round ${state.currentRound} answer timer expired (-${LIBRARY_PENALTY_POINTS} pts).`,
        penalty: LIBRARY_PENALTY_POINTS,
      },
    ],
  };
}

export function reconcileLibraryClock(
  state: LibraryState,
  nowMs: number,
): LibraryState {
  if (
    state.completed ||
    state.challengeState === 'LEVEL_COMPLETE' ||
    state.challengeState === 'INTRODUCTION' ||
    state.challengeState === 'ROUND_SUCCESS' ||
    state.challengeState === 'ROUND_FAILED'
  ) {
    return state;
  }

  if (state.answerDeadline !== null && nowMs >= state.answerDeadline) {
    return recordTimeoutFailure(state, nowMs);
  }

  const shouldLogSequenceDisplayed =
    state.readyDeadline !== null &&
    nowMs >= state.readyDeadline &&
    state.attemptId !== null &&
    state.sequenceDisplayedAttemptId !== state.attemptId;

  const baseHistory = shouldLogSequenceDisplayed
    ? [
        ...state.actionHistory,
        {
          type: 'sequence_displayed' as const,
          round: state.currentRound,
          attemptId: state.attemptId,
          seed: state.currentSeed,
          timestamp: state.readyDeadline ?? nowMs,
          detail: `Displayed Round ${state.currentRound} sequence (${state.currentSequence.length} symbols).`,
        },
      ]
    : state.actionHistory;

  const nextDisplayedAttemptId = shouldLogSequenceDisplayed
    ? state.attemptId
    : state.sequenceDisplayedAttemptId;

  let derivedActiveState: LibraryPausedFromState = 'READY';
  if (state.revealDeadline !== null && nowMs >= state.revealDeadline) {
    derivedActiveState = 'PLAYER_INPUT';
  } else if (state.readyDeadline !== null && nowMs >= state.readyDeadline) {
    derivedActiveState = 'SHOW_SEQUENCE';
  }

  if (state.challengeState === 'PAUSED') {
    if (
      !shouldLogSequenceDisplayed &&
      state.pausedFromState === derivedActiveState
    ) {
      return state;
    }
    return {
      ...state,
      pausedFromState: derivedActiveState,
      sequenceDisplayedAttemptId: nextDisplayedAttemptId,
      actionHistory: baseHistory,
    };
  }

  if (!shouldLogSequenceDisplayed && state.challengeState === derivedActiveState) {
    return state;
  }

  // Never regress phase backwards if system clock jitters
  const phaseOrder: Record<LibraryPausedFromState, number> = {
    READY: 0,
    SHOW_SEQUENCE: 1,
    PLAYER_INPUT: 2,
  };
  const currentActiveState = state.challengeState as LibraryPausedFromState;
  if (
    currentActiveState in phaseOrder &&
    phaseOrder[derivedActiveState] < phaseOrder[currentActiveState]
  ) {
    return state;
  }

  return {
    ...state,
    challengeState: derivedActiveState,
    sequenceDisplayedAttemptId: nextDisplayedAttemptId,
    actionHistory: baseHistory,
  };
}

export function enterLibraryState(
  state: LibraryState,
  nowMs: number,
): LibraryState {
  const withStart =
    state.startedAt === null ? { ...state, startedAt: nowMs } : state;
  return reconcileLibraryClock(withStart, nowMs);
}

export function startLibraryRoundAttempt(
  state: LibraryState,
  sessionId: string | null,
  round: LibraryRoundNumber,
  nowMs: number,
  options?: {
    eventType?: 'round_started' | 'round_retried';
    customSeed?: string;
  },
): LibraryActionResult {
  const eventType = options?.eventType ?? 'round_started';
  const nextCounter = state.attemptCounter + 1;
  const seed =
    options?.customSeed && options.customSeed.trim()
      ? options.customSeed.trim()
      : createRoundSeed(sessionId, round, nextCounter);
  const config = getLibraryRoundConfig(round);
  const sequence = generateLibrarySequence(config.sequenceLength, seed);
  const attemptId = `lib_r${round}_a${nextCounter}_${nowMs}`;

  const readyDeadline = nowMs + LIBRARY_READY_SECONDS * 1000;
  const revealDeadline = readyDeadline + config.memoriseSeconds * 1000;
  const answerDeadline = revealDeadline + config.answerSeconds * 1000;

  const nextState: LibraryState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    introViewed: true,
    challengeState: 'READY',
    pausedFromState: null,
    currentRound: round,
    attemptCounter: nextCounter,
    attemptId,
    currentSeed: seed,
    currentSequence: sequence,
    playerInput: [],
    lastFailureReason: null,
    sequenceDisplayedAttemptId: null,
    penalizedAttemptId: null,
    readyDeadline,
    revealDeadline,
    answerDeadline,
    actionHistory: [
      ...state.actionHistory,
      {
        type: eventType,
        round,
        attemptId,
        seed,
        timestamp: nowMs,
        detail:
          eventType === 'round_retried'
            ? `Retried Round ${round} with a new ${config.sequenceLength}-symbol sequence.`
            : `Started Round ${round} (${config.sequenceLength} symbols, ${config.memoriseSeconds}s view, ${config.answerSeconds}s input).`,
      },
    ],
  };

  return {
    ok: true,
    state: nextState,
    message: `Get ready! Round ${round} begins in ${LIBRARY_READY_SECONDS} seconds.`,
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function beginLibraryChallenge(
  state: LibraryState,
  sessionId: string | null,
  nowMs: number,
  customSeed?: string,
): LibraryActionResult {
  if (state.completed) {
    return {
      ok: false,
      state,
      message: 'The Library challenge is already completed.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  return startLibraryRoundAttempt(state, sessionId, state.currentRound, nowMs, {
    eventType: 'round_started',
    customSeed,
  });
}

export function replayLibraryIntroduction(state: LibraryState): LibraryState {
  if (
    state.completed ||
    state.challengeState === 'SHOW_SEQUENCE' ||
    state.challengeState === 'PLAYER_INPUT' ||
    state.challengeState === 'READY' ||
    state.challengeState === 'PAUSED'
  ) {
    return state;
  }

  return {
    ...state,
    challengeState: 'INTRODUCTION',
  };
}

export function appendLibrarySymbolInput(
  state: LibraryState,
  symbolId: LibrarySymbolId,
  nowMs: number,
): LibraryActionResult {
  const reconciled = reconcileLibraryClock(state, nowMs);

  if (reconciled.challengeState !== 'PLAYER_INPUT') {
    const message =
      reconciled.challengeState === 'ROUND_FAILED'
        ? LIBRARY_NARRATIVE.timeoutDialogue
        : reconciled.challengeState === 'SHOW_SEQUENCE' ||
            reconciled.challengeState === 'READY'
          ? 'Watch the sequence first—input unlocks after memorisation.'
          : 'Symbol input is currently locked.';
    return {
      ok: false,
      state: reconciled,
      message,
      feedbackKind:
        reconciled.challengeState === 'ROUND_FAILED' ? 'error' : 'warning',
      penaltyApplied:
        reconciled.challengeState === 'ROUND_FAILED' &&
        state.challengeState !== 'ROUND_FAILED'
          ? LIBRARY_PENALTY_POINTS
          : 0,
    };
  }

  const config = getLibraryRoundConfig(reconciled.currentRound);
  if (reconciled.playerInput.length >= config.sequenceLength) {
    return {
      ok: false,
      state: reconciled,
      message: `All ${config.sequenceLength} answer slots are filled. Submit, Undo, or Clear.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const nextInput = [...reconciled.playerInput, symbolId];
  const symbolDef = LIBRARY_SYMBOL_BY_ID[symbolId];

  return {
    ok: true,
    state: {
      ...reconciled,
      playerInput: nextInput,
    },
    message: `Selected ${symbolDef.name} (${nextInput.length}/${config.sequenceLength}).`,
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function undoLibrarySymbolInput(
  state: LibraryState,
  nowMs: number,
): LibraryActionResult {
  const reconciled = reconcileLibraryClock(state, nowMs);

  if (reconciled.challengeState !== 'PLAYER_INPUT') {
    return {
      ok: false,
      state: reconciled,
      message:
        reconciled.challengeState === 'ROUND_FAILED'
          ? LIBRARY_NARRATIVE.timeoutDialogue
          : 'Input is currently disabled.',
      feedbackKind:
        reconciled.challengeState === 'ROUND_FAILED' ? 'error' : 'warning',
      penaltyApplied: 0,
    };
  }

  if (reconciled.playerInput.length === 0) {
    return {
      ok: false,
      state: reconciled,
      message: 'No symbols to undo.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  return {
    ok: true,
    state: {
      ...reconciled,
      playerInput: reconciled.playerInput.slice(0, -1),
    },
    message: 'Removed last symbol.',
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function clearLibrarySymbolInput(
  state: LibraryState,
  nowMs: number,
): LibraryActionResult {
  const reconciled = reconcileLibraryClock(state, nowMs);

  if (reconciled.challengeState !== 'PLAYER_INPUT') {
    return {
      ok: false,
      state: reconciled,
      message:
        reconciled.challengeState === 'ROUND_FAILED'
          ? LIBRARY_NARRATIVE.timeoutDialogue
          : 'Input is currently disabled.',
      feedbackKind:
        reconciled.challengeState === 'ROUND_FAILED' ? 'error' : 'warning',
      penaltyApplied: 0,
    };
  }

  return {
    ok: true,
    state: {
      ...reconciled,
      playerInput: [],
    },
    message: 'Cleared your answer slots.',
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function beginLibraryValidation(
  state: LibraryState,
  nowMs: number,
): LibraryActionResult {
  const reconciled = reconcileLibraryClock(state, nowMs);

  if (reconciled.challengeState !== 'PLAYER_INPUT') {
    return {
      ok: false,
      state: reconciled,
      message:
        reconciled.challengeState === 'ROUND_FAILED'
          ? LIBRARY_NARRATIVE.timeoutDialogue
          : 'Cannot submit right now.',
      feedbackKind:
        reconciled.challengeState === 'ROUND_FAILED' ? 'error' : 'warning',
      penaltyApplied: 0,
    };
  }

  const config = getLibraryRoundConfig(reconciled.currentRound);
  if (reconciled.playerInput.length < config.sequenceLength) {
    return {
      ok: false,
      state: reconciled,
      message: `Select all ${config.sequenceLength} symbols before submitting.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  return {
    ok: true,
    state: {
      ...reconciled,
      challengeState: 'VALIDATING',
    },
    message: 'Checking sequence with the Library Ghost...',
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function submitLibrarySequence(
  state: LibraryState,
  nowMs: number,
): LibraryActionResult {
  const reconciled = reconcileLibraryClock(state, nowMs);

  if (reconciled.challengeState === 'ROUND_FAILED') {
    const timeoutTriggeredJustNow = state.challengeState !== 'ROUND_FAILED';
    return {
      ok: false,
      state: reconciled,
      message:
        reconciled.lastFailureReason === 'answer_timeout'
          ? LIBRARY_NARRATIVE.timeoutDialogue
          : LIBRARY_NARRATIVE.failureDialogue,
      feedbackKind: 'error',
      penaltyApplied: timeoutTriggeredJustNow ? LIBRARY_PENALTY_POINTS : 0,
    };
  }

  if (
    reconciled.challengeState !== 'PLAYER_INPUT' &&
    reconciled.challengeState !== 'VALIDATING'
  ) {
    return {
      ok: false,
      state: reconciled,
      message: 'Submission is only accepted during the active answer phase.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const config = getLibraryRoundConfig(reconciled.currentRound);
  if (reconciled.playerInput.length !== config.sequenceLength) {
    return {
      ok: false,
      state: {
        ...reconciled,
        challengeState: 'PLAYER_INPUT',
      },
      message: `Enter exactly ${config.sequenceLength} symbols before submitting.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (
    reconciled.attemptId &&
    reconciled.penalizedAttemptId === reconciled.attemptId
  ) {
    return {
      ok: false,
      state: {
        ...reconciled,
        challengeState: 'ROUND_FAILED',
      },
      message: 'This attempt has already been scored. Click Retry Round.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const submittedLog = {
    type: 'answer_submitted' as const,
    round: reconciled.currentRound,
    attemptId: reconciled.attemptId,
    seed: reconciled.currentSeed,
    timestamp: nowMs,
    detail: `Submitted Round ${reconciled.currentRound} sequence [${reconciled.playerInput.join(', ')}].`,
  };

  const isMatch =
    reconciled.currentSequence.length === config.sequenceLength &&
    reconciled.playerInput.every(
      (sym, index) => sym === reconciled.currentSequence[index],
    );

  if (isMatch) {
    const nextCompletedRounds = sanitizeCompletedRounds([
      ...reconciled.completedRounds,
      reconciled.currentRound,
    ]);
    const doorUnlocked = nextCompletedRounds.length >= LIBRARY_TOTAL_ROUNDS;

    const nextState: LibraryState = {
      ...reconciled,
      challengeState: 'ROUND_SUCCESS',
      pausedFromState: null,
      completedRounds: nextCompletedRounds,
      doorUnlocked,
      completedRoundSubmissions: {
        ...(reconciled.completedRoundSubmissions ?? {}),
        [reconciled.currentRound]: {
          round: reconciled.currentRound,
          seed: reconciled.currentSeed ?? '',
          submittedSequence: [...reconciled.playerInput],
        },
      },
      lastFailureReason: null,
      readyDeadline: null,
      revealDeadline: null,
      answerDeadline: null,
      actionHistory: [
        ...reconciled.actionHistory,
        submittedLog,
        {
          type: 'round_completed',
          round: reconciled.currentRound,
          attemptId: reconciled.attemptId,
          seed: reconciled.currentSeed,
          timestamp: nowMs,
          detail: `Completed Round ${reconciled.currentRound} of ${LIBRARY_TOTAL_ROUNDS}.`,
        },
      ],
    };

    return {
      ok: true,
      state: nextState,
      message: LIBRARY_NARRATIVE.roundSuccessDialogue[reconciled.currentRound],
      feedbackKind: 'success',
      penaltyApplied: 0,
    };
  }

  const nextState: LibraryState = {
    ...reconciled,
    challengeState: 'ROUND_FAILED',
    pausedFromState: null,
    incorrectAttempts: reconciled.incorrectAttempts + 1,
    penalizedAttemptId: reconciled.attemptId ?? `wrong_${nowMs}`,
    lastFailureReason: 'incorrect_sequence',
    readyDeadline: null,
    revealDeadline: null,
    answerDeadline: null,
    actionHistory: [
      ...reconciled.actionHistory,
      submittedLog,
      {
        type: 'incorrect_sequence',
        round: reconciled.currentRound,
        attemptId: reconciled.attemptId,
        seed: reconciled.currentSeed,
        timestamp: nowMs,
        detail: `Incorrect sequence in Round ${reconciled.currentRound} (-${LIBRARY_PENALTY_POINTS} pts).`,
        penalty: LIBRARY_PENALTY_POINTS,
      },
    ],
  };

  return {
    ok: false,
    state: nextState,
    message: LIBRARY_NARRATIVE.failureDialogue,
    feedbackKind: 'error',
    penaltyApplied: LIBRARY_PENALTY_POINTS,
  };
}

export function continueToNextLibraryRound(
  state: LibraryState,
  sessionId: string | null,
  nowMs: number,
  customSeed?: string,
): LibraryActionResult {
  if (state.challengeState !== 'ROUND_SUCCESS') {
    return {
      ok: false,
      state,
      message: 'Complete the current round before advancing.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (state.currentRound >= 3) {
    return {
      ok: false,
      state,
      message: 'All three rounds are complete! Exit through the Library Door.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const nextRound = (state.currentRound + 1) as LibraryRoundNumber;
  return startLibraryRoundAttempt(state, sessionId, nextRound, nowMs, {
    eventType: 'round_started',
    customSeed,
  });
}

export function retryLibraryRound(
  state: LibraryState,
  sessionId: string | null,
  nowMs: number,
  customSeed?: string,
): LibraryActionResult {
  if (state.challengeState !== 'ROUND_FAILED') {
    return {
      ok: false,
      state,
      message: 'Retry is only available after a failed or timed-out attempt.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  return startLibraryRoundAttempt(
    state,
    sessionId,
    state.currentRound,
    nowMs,
    {
      eventType: 'round_retried',
      customSeed,
    },
  );
}

export function pauseLibraryChallenge(
  state: LibraryState,
  nowMs: number,
): LibraryState {
  const reconciled = reconcileLibraryClock(state, nowMs);

  if (
    reconciled.challengeState !== 'READY' &&
    reconciled.challengeState !== 'SHOW_SEQUENCE' &&
    reconciled.challengeState !== 'PLAYER_INPUT'
  ) {
    return reconciled;
  }

  return {
    ...reconciled,
    challengeState: 'PAUSED',
    pausedFromState: reconciled.challengeState,
  };
}

export function resumeLibraryChallenge(
  state: LibraryState,
  nowMs: number,
): LibraryState {
  if (state.challengeState !== 'PAUSED') {
    return reconcileLibraryClock(state, nowMs);
  }

  const restored: LibraryState = {
    ...state,
    challengeState: state.pausedFromState ?? 'PLAYER_INPUT',
    pausedFromState: null,
  };

  return reconcileLibraryClock(restored, nowMs);
}

export function completeLibraryDoorExit(
  state: LibraryState,
  nowMs: number,
): LibraryActionResult {
  if (state.completed) {
    const finalScore = calculateLibraryScore(
      state.incorrectAttempts,
      state.timeoutCount,
    );
    return {
      ok: true,
      newlyCompleted: false,
      finalScore,
      state: {
        ...state,
        challengeState: 'LEVEL_COMPLETE',
      },
      message: 'The Library exit door is already unlocked.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const allRoundsDone =
    state.completedRounds.includes(1) &&
    state.completedRounds.includes(2) &&
    state.completedRounds.includes(3);

  if (!allRoundsDone) {
    const remaining = Math.max(
      0,
      LIBRARY_TOTAL_ROUNDS - state.completedRounds.length,
    );
    return {
      ok: false,
      state,
      message: `The Library door remains sealed. Complete ${remaining} more round${remaining === 1 ? '' : 's'} first.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const finalScore = calculateLibraryScore(
    state.incorrectAttempts,
    state.timeoutCount,
  );

  const nextState: LibraryState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    completedAt: nowMs,
    doorUnlocked: true,
    completed: true,
    challengeState: 'LEVEL_COMPLETE',
    pausedFromState: null,
    readyDeadline: null,
    revealDeadline: null,
    answerDeadline: null,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'level_completed',
        round: 3,
        attemptId: state.attemptId,
        seed: state.currentSeed,
        timestamp: nowMs,
        detail: `Unlocked Library exit door and escaped with ${finalScore}/${LIBRARY_MAX_SCORE} pts.`,
      },
    ],
  };

  return {
    ok: true,
    newlyCompleted: true,
    finalScore,
    state: nextState,
    message: `Library escaped with ${finalScore} / ${LIBRARY_MAX_SCORE} points!`,
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}
