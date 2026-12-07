import {
  CLASSROOM_HINT_PENALTY,
  CLASSROOM_MAX_ANSWER_LENGTH,
  CLASSROOM_MAX_SCORE,
  CLASSROOM_RIDDLES,
  CLASSROOM_RIDDLE_BY_ID,
  CLASSROOM_WRONG_ANSWER_PENALTY,
} from '@/data/classroomRiddles';
import type {
  ClassroomActionResult,
  ClassroomHotspotId,
  ClassroomRiddleId,
  ClassroomState,
} from '@/types';

const VALID_RIDDLE_IDS: readonly ClassroomRiddleId[] = [
  'blackboard',
  'notebook',
  'textbook',
];

const VALID_HOTSPOT_IDS: readonly ClassroomHotspotId[] = [
  'blackboard',
  'notebook',
  'textbook',
  'drawer',
  'key',
  'door',
];

function isValidRiddleId(value: unknown): value is ClassroomRiddleId {
  return (
    typeof value === 'string' &&
    VALID_RIDDLE_IDS.includes(value as ClassroomRiddleId)
  );
}

function isValidHotspotId(value: unknown): value is ClassroomHotspotId {
  return (
    typeof value === 'string' &&
    VALID_HOTSPOT_IDS.includes(value as ClassroomHotspotId)
  );
}

function uniqueRiddleIds(values: unknown): ClassroomRiddleId[] {
  if (!Array.isArray(values)) {
    return [];
  }
  const seen = new Set<ClassroomRiddleId>();
  const result: ClassroomRiddleId[] = [];
  for (const item of values) {
    if (isValidRiddleId(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

export function createInitialClassroomState(
  startedAt: number | null = null,
): ClassroomState {
  return {
    startedAt,
    completedAt: null,
    activeHotspot: null,
    discoveredIds: [],
    solvedIds: [],
    hintedIds: [],
    wrongAnswers: 0,
    drawerUnlocked: false,
    drawerOpened: false,
    keyCollected: false,
    doorUnlocked: false,
    completed: false,
    submittedAnswers: {},
    actionHistory: [],
  };
}

export function normalizePersistedClassroomState(raw: unknown): ClassroomState {
  if (!raw || typeof raw !== 'object') {
    return createInitialClassroomState();
  }

  const candidate = raw as Partial<ClassroomState>;
  const discoveredIds = uniqueRiddleIds(candidate.discoveredIds);
  const solvedIds = uniqueRiddleIds(candidate.solvedIds);
  const hintedIds = uniqueRiddleIds(candidate.hintedIds);

  const mergedDiscovered = uniqueRiddleIds([
    ...discoveredIds,
    ...solvedIds,
    ...hintedIds,
  ]);

  const wrongAnswers =
    typeof candidate.wrongAnswers === 'number' &&
    Number.isFinite(candidate.wrongAnswers) &&
    candidate.wrongAnswers >= 0
      ? Math.floor(candidate.wrongAnswers)
      : 0;

  const drawerUnlocked = solvedIds.length >= CLASSROOM_RIDDLES.length;
  const drawerOpened = drawerUnlocked && Boolean(candidate.drawerOpened);
  const keyCollected = drawerOpened && Boolean(candidate.keyCollected);
  const doorUnlocked = keyCollected && Boolean(candidate.doorUnlocked);
  const completed = doorUnlocked && Boolean(candidate.completed);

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

  const activeHotspot = isValidHotspotId(candidate.activeHotspot)
    ? candidate.activeHotspot
    : null;

  const actionHistory = Array.isArray(candidate.actionHistory)
    ? candidate.actionHistory.slice(-50)
    : [];

  return {
    startedAt,
    completedAt,
    activeHotspot,
    discoveredIds: mergedDiscovered,
    solvedIds,
    hintedIds,
    wrongAnswers,
    drawerUnlocked,
    drawerOpened,
    keyCollected,
    doorUnlocked,
    completed,
    actionHistory,
  };
}

export function normalizeRiddleAnswer(raw: string): string {
  return raw
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '')
    .trim();
}

export function calculateClassroomScore(
  wrongAnswers: number,
  hintsUsedCount: number,
): number {
  const safeWrong =
    Number.isFinite(wrongAnswers) && wrongAnswers > 0
      ? Math.floor(wrongAnswers)
      : 0;
  const safeHints =
    Number.isFinite(hintsUsedCount) && hintsUsedCount > 0
      ? Math.floor(hintsUsedCount)
      : 0;

  const rawScore =
    CLASSROOM_MAX_SCORE -
    safeWrong * CLASSROOM_WRONG_ANSWER_PENALTY -
    safeHints * CLASSROOM_HINT_PENALTY;

  return Math.max(0, Math.min(CLASSROOM_MAX_SCORE, Math.round(rawScore)));
}

export function getRemainingRiddlesCount(state: ClassroomState): number {
  return Math.max(0, CLASSROOM_RIDDLES.length - state.solvedIds.length);
}

export function formatElapsedTime(
  startedAt: number | null,
  endTime: number | null,
): string {
  if (startedAt === null || endTime === null || !Number.isFinite(endTime)) {
    return '00:00';
  }
  const totalSeconds = Math.max(0, Math.floor((endTime - startedAt) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function enterClassroomState(
  state: ClassroomState,
  nowMs: number,
): ClassroomState {
  if (state.startedAt !== null) {
    return state;
  }

  return {
    ...state,
    startedAt: nowMs,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'enter_classroom',
        targetId: 'classroom',
        timestamp: nowMs,
        detail: 'Entered Room 204: The Classroom.',
      },
    ],
  };
}

export function inspectClassroomClue(
  state: ClassroomState,
  clueId: ClassroomRiddleId,
  nowMs: number,
): ClassroomActionResult {
  const riddle = CLASSROOM_RIDDLE_BY_ID[clueId];
  const alreadyDiscovered = state.discoveredIds.includes(clueId);
  const discoveredIds = alreadyDiscovered
    ? state.discoveredIds
    : [...state.discoveredIds, clueId];

  const nextState: ClassroomState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    activeHotspot: clueId,
    discoveredIds,
    actionHistory: alreadyDiscovered
      ? state.actionHistory
      : [
          ...state.actionHistory,
          {
            type: 'inspect_clue',
            targetId: clueId,
            timestamp: nowMs,
            detail: `Discovered ${riddle.objectName} clue.`,
          },
        ],
  };

  return {
    ok: true,
    state: nextState,
    message: state.solvedIds.includes(clueId)
      ? `${riddle.objectName} riddle already solved (${riddle.canonicalAnswer}).`
      : riddle.discoveryFlavor,
    feedbackKind: state.solvedIds.includes(clueId) ? 'success' : 'info',
    penaltyApplied: 0,
  };
}

export function revealClassroomHint(
  state: ClassroomState,
  clueId: ClassroomRiddleId,
  nowMs: number,
): ClassroomActionResult {
  const riddle = CLASSROOM_RIDDLE_BY_ID[clueId];
  const discoveredIds = state.discoveredIds.includes(clueId)
    ? state.discoveredIds
    : [...state.discoveredIds, clueId];

  if (state.hintedIds.includes(clueId)) {
    const nextState: ClassroomState = {
      ...state,
      startedAt: state.startedAt ?? nowMs,
      activeHotspot: clueId,
      discoveredIds,
    };
    return {
      ok: true,
      state: nextState,
      message: `Hint (${riddle.objectName}): ${riddle.hint}`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (state.completed) {
    return {
      ok: true,
      state,
      message: `Classroom is already escaped. Hint: ${riddle.hint}`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const nextState: ClassroomState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    activeHotspot: clueId,
    discoveredIds,
    hintedIds: [...state.hintedIds, clueId],
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'reveal_hint',
        targetId: clueId,
        timestamp: nowMs,
        detail: `Revealed hint for ${riddle.objectName} (-${CLASSROOM_HINT_PENALTY} pts).`,
        penalty: CLASSROOM_HINT_PENALTY,
      },
    ],
  };

  return {
    ok: true,
    state: nextState,
    message: `Hint revealed (-${CLASSROOM_HINT_PENALTY} pts): ${riddle.hint}`,
    feedbackKind: 'warning',
    penaltyApplied: CLASSROOM_HINT_PENALTY,
  };
}

export function submitClassroomAnswer(
  state: ClassroomState,
  clueId: ClassroomRiddleId,
  rawAnswer: string,
  nowMs: number,
): ClassroomActionResult {
  const riddle = CLASSROOM_RIDDLE_BY_ID[clueId];
  const discoveredIds = state.discoveredIds.includes(clueId)
    ? state.discoveredIds
    : [...state.discoveredIds, clueId];

  if (state.completed || state.solvedIds.includes(clueId)) {
    return {
      ok: true,
      alreadySolved: true,
      state: {
        ...state,
        activeHotspot: clueId,
        discoveredIds,
      },
      message: `${riddle.objectName} riddle is already solved (${riddle.canonicalAnswer}). No duplicate points awarded.`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const trimmed = rawAnswer.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        activeHotspot: clueId,
        discoveredIds,
      },
      message: 'Type an answer before submitting.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (trimmed.length > CLASSROOM_MAX_ANSWER_LENGTH) {
    return {
      ok: false,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        activeHotspot: clueId,
        discoveredIds,
      },
      message: `Answers must be ${CLASSROOM_MAX_ANSWER_LENGTH} characters or fewer.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const normalized = normalizeRiddleAnswer(rawAnswer);
  const isCorrect = riddle.acceptedAnswers.includes(normalized);

  if (isCorrect) {
    const nextSolvedIds = [...state.solvedIds, clueId];
    const drawerUnlocked = nextSolvedIds.length >= CLASSROOM_RIDDLES.length;

    const nextState: ClassroomState = {
      ...state,
      startedAt: state.startedAt ?? nowMs,
      activeHotspot: clueId,
      discoveredIds,
      solvedIds: nextSolvedIds,
      drawerUnlocked,
      submittedAnswers: {
        ...(state.submittedAnswers ?? {}),
        [clueId]: rawAnswer.trim(),
      },
      actionHistory: [
        ...state.actionHistory,
        {
          type: 'submit_answer_correct',
          targetId: clueId,
          timestamp: nowMs,
          detail: `Solved ${riddle.objectName} riddle (${riddle.canonicalAnswer}).`,
        },
      ],
    };

    return {
      ok: true,
      alreadySolved: false,
      state: nextState,
      message: drawerUnlocked
        ? `Correct! "${riddle.canonicalAnswer}" unlocks the final seal—the Teacher's Drawer is now unlocked!`
        : `Correct! "${riddle.canonicalAnswer}" solved (${nextSolvedIds.length}/${CLASSROOM_RIDDLES.length} riddles).`,
      feedbackKind: 'success',
      penaltyApplied: 0,
    };
  }

  const nextState: ClassroomState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    activeHotspot: clueId,
    discoveredIds,
    wrongAnswers: state.wrongAnswers + 1,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'submit_answer_wrong',
        targetId: clueId,
        timestamp: nowMs,
        detail: `Incorrect answer for ${riddle.objectName} (-${CLASSROOM_WRONG_ANSWER_PENALTY} pts).`,
        penalty: CLASSROOM_WRONG_ANSWER_PENALTY,
      },
    ],
  };

  return {
    ok: false,
    state: nextState,
    message: `Not quite (-${CLASSROOM_WRONG_ANSWER_PENALTY} pts). Inspect the clue carefully or reveal a hint.`,
    feedbackKind: 'error',
    penaltyApplied: CLASSROOM_WRONG_ANSWER_PENALTY,
  };
}

export function openTeacherDrawer(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  const remaining = getRemainingRiddlesCount(state);
  if (remaining > 0) {
    return {
      ok: false,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        activeHotspot: 'drawer',
      },
      message: `The Teacher's Drawer is locked tightly. Solve ${remaining} more riddle${remaining === 1 ? '' : 's'} first.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (state.drawerOpened) {
    return {
      ok: true,
      state: {
        ...state,
        activeHotspot: 'drawer',
      },
      message: state.keyCollected
        ? 'The Teacher’s Drawer is open and empty—the Classroom Key is in your bag.'
        : 'The Teacher’s Drawer is open! Click the glowing Classroom Key inside to collect it.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const nextState: ClassroomState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    activeHotspot: 'drawer',
    drawerUnlocked: true,
    drawerOpened: true,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'open_drawer',
        targetId: 'drawer',
        timestamp: nowMs,
        detail: 'Opened the Teacher’s Drawer and found the Classroom Key.',
      },
    ],
  };

  return {
    ok: true,
    state: nextState,
    message:
      'Drawer unlocked and opened! A glowing brass Classroom Key rests inside.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function collectClassroomKeyFromDrawer(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  if (!state.drawerUnlocked) {
    const remaining = getRemainingRiddlesCount(state);
    return {
      ok: false,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        activeHotspot: 'drawer',
      },
      message: `Solve ${remaining} more riddle${remaining === 1 ? '' : 's'} to unlock the Teacher's Drawer first.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (!state.drawerOpened) {
    return {
      ok: false,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        activeHotspot: 'drawer',
      },
      message: 'Open the Teacher’s Drawer first to reveal the Classroom Key.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (state.keyCollected) {
    return {
      ok: true,
      state: {
        ...state,
        activeHotspot: 'key',
      },
      message: 'Classroom Key is already stored in your inventory.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const nextState: ClassroomState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    activeHotspot: 'key',
    keyCollected: true,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'collect_key',
        targetId: 'key',
        timestamp: nowMs,
        detail: 'Collected the Classroom Key into inventory.',
      },
    ],
  };

  return {
    ok: true,
    state: nextState,
    message:
      'Classroom Key collected! Use it on the Classroom Exit Door to escape.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function unlockClassroomExitDoor(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  if (state.completed) {
    const finalScore = calculateClassroomScore(
      state.wrongAnswers,
      state.hintedIds.length,
    );
    return {
      ok: true,
      newlyCompleted: false,
      finalScore,
      state: {
        ...state,
        activeHotspot: 'door',
      },
      message: 'The Classroom Exit Door is already unlocked.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (!state.keyCollected) {
    const message = !state.drawerUnlocked
      ? `The Classroom Exit Door is bolted shut. Solve ${getRemainingRiddlesCount(state)} more riddle${getRemainingRiddlesCount(state) === 1 ? '' : 's'} to unlock the Teacher's Drawer.`
      : !state.drawerOpened
        ? 'The Classroom Exit Door requires the Classroom Key. Open the unlocked Teacher’s Drawer.'
        : 'Collect the glowing Classroom Key from the open drawer before trying the exit door.';

    return {
      ok: false,
      state: {
        ...state,
        startedAt: state.startedAt ?? nowMs,
        activeHotspot: 'door',
      },
      message,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const finalScore = calculateClassroomScore(
    state.wrongAnswers,
    state.hintedIds.length,
  );

  const nextState: ClassroomState = {
    ...state,
    startedAt: state.startedAt ?? nowMs,
    completedAt: nowMs,
    activeHotspot: 'door',
    doorUnlocked: true,
    completed: true,
    actionHistory: [
      ...state.actionHistory,
      {
        type: 'unlock_door',
        targetId: 'door',
        timestamp: nowMs,
        detail: `Unlocked Classroom Exit Door with ${finalScore}/100 pts.`,
      },
    ],
  };

  return {
    ok: true,
    newlyCompleted: true,
    finalScore,
    state: nextState,
    message: `Classroom Exit Door unlocked! Escaped with ${finalScore} / ${CLASSROOM_MAX_SCORE} points.`,
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}
