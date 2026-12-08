import {
  CLASSROOM_BOOKS,
  CLASSROOM_HINT_BY_ID,
  CLASSROOM_HINT_PENALTY,
  CLASSROOM_INVESTIGATION_STAGES,
  CLASSROOM_MAX_ANSWER_LENGTH,
  CLASSROOM_MAX_SCORE,
  CLASSROOM_WRONG_ANSWER_PENALTY,
} from '@/data/classroomRiddles';
import type {
  ClassroomActionResult,
  ClassroomEvidence,
  ClassroomFragmentId,
  ClassroomHintId,
  ClassroomHotspotId,
  ClassroomJournalKey,
  ClassroomPuzzleId,
  ClassroomState,
} from '@/types';
import { generateClassroomPuzzles } from './classroomPuzzles';

const LEGACY_CLASSROOM_SEED = 'legacy-fixed';
function puzzles(state: ClassroomState) {
  return generateClassroomPuzzles(state.puzzleSeed || LEGACY_CLASSROOM_SEED);
}

const HOTSPOTS: readonly ClassroomHotspotId[] = [
  'blackboard',
  'notebook',
  'bookshelf',
  'clock',
  'register',
  'drawer',
  'key',
  'door',
  'window',
  'desks',
];

const PUZZLES: readonly ClassroomPuzzleId[] = [
  'blackboard',
  'bookshelf',
  'clock',
  'register',
  'fragments',
  'lock',
];

const HINTS: readonly ClassroomHintId[] = [
  'blackboard',
  'notebook',
  'bookshelf',
  'clock',
  'register',
  'fragments',
  'lock',
];

const JOURNALS: readonly ClassroomJournalKey[] = [
  'intro',
  'blackboard',
  'notebook',
  'bookDecoded',
  'clock',
  'register',
  'fragments',
];

const FRAGMENTS: readonly ClassroomFragmentId[] = ['book', 'register'];

function isHotspot(value: unknown): value is ClassroomHotspotId {
  return typeof value === 'string' && HOTSPOTS.includes(value as ClassroomHotspotId);
}

function isPuzzle(value: unknown): value is ClassroomPuzzleId {
  return typeof value === 'string' && PUZZLES.includes(value as ClassroomPuzzleId);
}

function isHint(value: unknown): value is ClassroomHintId {
  return typeof value === 'string' && HINTS.includes(value as ClassroomHintId);
}

function isJournal(value: unknown): value is ClassroomJournalKey {
  return typeof value === 'string' && JOURNALS.includes(value as ClassroomJournalKey);
}

function isFragment(value: unknown): value is ClassroomFragmentId {
  return typeof value === 'string' && FRAGMENTS.includes(value as ClassroomFragmentId);
}

function unique<T>(values: unknown, guard: (v: unknown) => v is T): T[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<T>();
  const result: T[] = [];
  for (const item of values) {
    if (guard(item) && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

function emptyEvidence(): ClassroomEvidence {
  return {
    smallerRoot: null,
    greaterRoot: null,
    bookValue: null,
    clockDigit: null,
    registerDigit: null,
    decodedMessage: null,
  };
}

function appendHistory(
  state: ClassroomState,
  entry: ClassroomState['actionHistory'][number],
): ClassroomState['actionHistory'] {
  return [...state.actionHistory, entry].slice(-80);
}

function withJournal(
  state: ClassroomState,
  key: ClassroomJournalKey,
): ClassroomJournalKey[] {
  return state.journalKeys.includes(key)
    ? state.journalKeys
    : [...state.journalKeys, key];
}

function discovered(
  state: ClassroomState,
  id: ClassroomHotspotId,
): ClassroomHotspotId[] {
  return state.discoveredIds.includes(id)
    ? state.discoveredIds
    : [...state.discoveredIds, id];
}

function started(state: ClassroomState, nowMs: number): ClassroomState {
  return state.startedAt === null ? { ...state, startedAt: nowMs } : state;
}

export function createInitialClassroomState(
  startedAt: number | null = null,
  puzzleSeed = LEGACY_CLASSROOM_SEED,
  puzzleVersion: ClassroomState['puzzleVersion'] = puzzleSeed === LEGACY_CLASSROOM_SEED ? 'mvp' : 'dynamic',
): ClassroomState {
  return {
    puzzleVersion,
    puzzleSeed,
    startedAt,
    completedAt: null,
    activeHotspot: null,
    introComplete: false,
    discoveredIds: [],
    solvedIds: [],
    hintedIds: [],
    journalKeys: [],
    fragmentsCollected: [],
    fragmentsAssembled: false,
    selectedBook: null,
    decoderShift: 0,
    lockDigits: [0, 0, 0, 0],
    evidence: emptyEvidence(),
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

function looksLikeMvp(raw: Partial<ClassroomState>): boolean {
  return raw.puzzleVersion === 'mvp' || raw.puzzleVersion === undefined;
}

export function normalizePersistedClassroomState(raw: unknown): ClassroomState {
  const base = createInitialClassroomState();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const candidate = raw as Partial<ClassroomState> & { solvedIds?: unknown };
  const puzzleSeed = typeof candidate.puzzleSeed === 'string' && candidate.puzzleSeed
    ? candidate.puzzleSeed
    : LEGACY_CLASSROOM_SEED;
  const generated = generateClassroomPuzzles(puzzleSeed);
  const wrongAnswers =
    typeof candidate.wrongAnswers === 'number' &&
    Number.isFinite(candidate.wrongAnswers) &&
    candidate.wrongAnswers >= 0
      ? Math.floor(candidate.wrongAnswers)
      : 0;

  const startedAt =
    typeof candidate.startedAt === 'number' && Number.isFinite(candidate.startedAt)
      ? candidate.startedAt
      : null;

  const legacySolved = Array.isArray(candidate.solvedIds) ? candidate.solvedIds : [];
  const legacyEscapeComplete = (['blackboard', 'notebook', 'textbook'] as const).every((id) => legacySolved.includes(id)) || Boolean(candidate.doorUnlocked);
  if (looksLikeMvp(candidate) && candidate.completed && candidate.keyCollected && legacyEscapeComplete) {
    return {
      ...createInitialClassroomState(startedAt, LEGACY_CLASSROOM_SEED),
      introComplete: true,
      completed: true,
      completedAt:
        typeof candidate.completedAt === 'number' && Number.isFinite(candidate.completedAt)
          ? candidate.completedAt
          : startedAt,
      wrongAnswers,
      hintedIds: unique(candidate.hintedIds, isHint),
      solvedIds: ['blackboard', 'notebook', 'textbook'],
      journalKeys: ['intro', 'blackboard', 'notebook'],
      drawerUnlocked: true,
      drawerOpened: true,
      keyCollected: true,
      doorUnlocked: true,
      discoveredIds: ['blackboard', 'notebook', 'textbook', 'drawer', 'key', 'door'],
    };
  }

  if (looksLikeMvp(candidate) && !candidate.completed) {
    const solvedIds = unique(candidate.solvedIds, isPuzzle);
    const discoveredIds = unique(candidate.discoveredIds, isHotspot);
    const hintedIds = unique(candidate.hintedIds, isHint);
    const drawerUnlocked = ['blackboard', 'notebook', 'textbook'].every((id) => solvedIds.includes(id as ClassroomPuzzleId));
    const drawerOpened = drawerUnlocked && Boolean(candidate.drawerOpened);
    const keyCollected = drawerOpened && Boolean(candidate.keyCollected);
    const doorUnlocked = keyCollected && Boolean(candidate.doorUnlocked);
    return {
      ...createInitialClassroomState(startedAt, LEGACY_CLASSROOM_SEED, 'mvp'),
      activeHotspot: isHotspot(candidate.activeHotspot) ? candidate.activeHotspot : null,
      introComplete: Boolean(candidate.introComplete) || Boolean(startedAt),
      discoveredIds,
      solvedIds,
      hintedIds,
      journalKeys: unique(candidate.journalKeys, isJournal),
      wrongAnswers,
      drawerUnlocked,
      drawerOpened,
      keyCollected,
      doorUnlocked,
      completed: doorUnlocked && Boolean(candidate.completed),
      submittedAnswers: candidate.submittedAnswers && typeof candidate.submittedAnswers === 'object' ? candidate.submittedAnswers : {},
      actionHistory: Array.isArray(candidate.actionHistory) ? candidate.actionHistory.slice(-80) : [],
    };
  }

  const solvedIds = unique(candidate.solvedIds, isPuzzle);
  const hintedIds = unique(candidate.hintedIds, isHint);
  const journalKeys = unique(candidate.journalKeys, isJournal);
  const fragmentsCollected = unique(candidate.fragmentsCollected, isFragment);
  const discoveredIds = unique(candidate.discoveredIds, isHotspot);

  const evidenceRaw = candidate.evidence ?? emptyEvidence();
  const evidence: ClassroomEvidence = {
    smallerRoot: solvedIds.includes('blackboard')
      ? generated.quadratic.smallerRoot
      : null,
    greaterRoot: solvedIds.includes('blackboard')
      ? generated.quadratic.greaterRoot
      : null,
    bookValue: solvedIds.includes('bookshelf') ? generated.cipher.numberWord : null,
    clockDigit: solvedIds.includes('clock') ? generated.clock.digit : null,
    registerDigit: solvedIds.includes('register')
      ? generated.sequence.digit
      : null,
    decodedMessage: solvedIds.includes('bookshelf')
      ? generated.cipher.plaintext
      : evidenceRaw.decodedMessage === generated.cipher.plaintext
        ? generated.cipher.plaintext
        : null,
  };

  const fragmentsAssembled =
    fragmentsCollected.length >= 2 && Boolean(candidate.fragmentsAssembled);
  const drawerUnlocked = solvedIds.includes('lock');
  const drawerOpened = drawerUnlocked && Boolean(candidate.drawerOpened);
  const keyCollected = drawerOpened && Boolean(candidate.keyCollected);
  const doorUnlocked = keyCollected && Boolean(candidate.doorUnlocked);
  const completed = doorUnlocked && Boolean(candidate.completed);

  const lockDigits = Array.isArray(candidate.lockDigits)
    ? ([0, 1, 2, 3].map((i) => {
        const n = candidate.lockDigits?.[i];
        return typeof n === 'number' && n >= 0 && n <= 9 ? Math.floor(n) : 0;
      }) as [number, number, number, number])
    : base.lockDigits;

  const selectedBook =
    typeof candidate.selectedBook === 'number' &&
    candidate.selectedBook >= 1 &&
    candidate.selectedBook <= CLASSROOM_BOOKS.length
      ? Math.floor(candidate.selectedBook)
      : null;

  const decoderShift =
    typeof candidate.decoderShift === 'number' && Number.isFinite(candidate.decoderShift)
      ? ((Math.floor(candidate.decoderShift) % 26) + 26) % 26
      : 0;

  return {
      puzzleVersion: puzzleSeed === LEGACY_CLASSROOM_SEED
        ? candidate.puzzleVersion === 'mvp' ? 'mvp' : 'secret'
        : 'dynamic',
    puzzleSeed,
    startedAt,
    completedAt:
      completed &&
      typeof candidate.completedAt === 'number' &&
      Number.isFinite(candidate.completedAt)
        ? candidate.completedAt
        : null,
    activeHotspot: isHotspot(candidate.activeHotspot)
      ? candidate.activeHotspot
      : null,
    introComplete: Boolean(candidate.introComplete) || Boolean(startedAt),
    discoveredIds,
    solvedIds,
    hintedIds,
    journalKeys,
    fragmentsCollected,
    fragmentsAssembled,
    selectedBook,
    decoderShift,
    lockDigits,
    evidence,
    wrongAnswers,
    drawerUnlocked,
    drawerOpened,
    keyCollected,
    doorUnlocked,
    completed,
    submittedAnswers:
      candidate.submittedAnswers && typeof candidate.submittedAnswers === 'object'
        ? candidate.submittedAnswers
        : {},
    actionHistory: Array.isArray(candidate.actionHistory)
      ? candidate.actionHistory.slice(-80)
      : [],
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
  if (state.puzzleVersion === 'mvp') {
    return Math.max(0, 3 - ['blackboard', 'notebook', 'textbook'].filter((id) => state.solvedIds.includes(id as ClassroomPuzzleId)).length);
  }
  return Math.max(0, CLASSROOM_INVESTIGATION_STAGES - state.solvedIds.length);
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

export function caesarShiftBack(text: string, shift: number): string {
  const s = ((shift % 26) + 26) % 26;
  return text
    .toUpperCase()
    .replace(/[A-Z]/g, (ch) =>
      String.fromCharCode(((ch.charCodeAt(0) - 65 - s + 26) % 26) + 65),
    );
}

export function parseRootPair(raw: string): number[] | null {
  const matches = raw.match(/-?\d+/g);
  if (!matches || matches.length < 2) return null;
  return matches.slice(0, 2).map((n) => Number.parseInt(n, 10));
}

export function investigationComplete(state: ClassroomState): boolean {
  return (
    state.solvedIds.includes('blackboard') &&
    state.solvedIds.includes('bookshelf') &&
    state.solvedIds.includes('clock') &&
    state.solvedIds.includes('register') &&
    state.solvedIds.includes('fragments')
  );
}

export function enterClassroomState(
  state: ClassroomState,
  nowMs: number,
  puzzleSeed = state.puzzleSeed,
): ClassroomState {
  if (state.startedAt !== null && state.puzzleSeed === puzzleSeed) {
    return state;
  }
  return {
    ...state,
    puzzleSeed,
    puzzleVersion: puzzleSeed === LEGACY_CLASSROOM_SEED
      ? state.puzzleVersion
      : 'dynamic',
    startedAt: nowMs,
    journalKeys: withJournal(state, 'intro'),
    actionHistory: appendHistory(state, {
      type: 'enter_classroom',
      targetId: 'classroom',
      timestamp: nowMs,
      detail: 'The classroom door slammed shut.',
    }),
  };
}

export function completeClassroomIntro(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  const next = started(
    {
      ...state,
      introComplete: true,
      journalKeys: withJournal(state, 'intro'),
      actionHistory: state.introComplete
        ? state.actionHistory
        : appendHistory(state, {
            type: 'intro_complete',
            targetId: 'blackboard',
            timestamp: nowMs,
            detail: 'Chalk wrote a warning across the blackboard.',
          }),
    },
    nowMs,
  );
  return {
    ok: true,
    state: next,
    message: 'The chalk settles. Search the classroom for what was hidden.',
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function inspectClassroomClue(
  state: ClassroomState,
  clueId: ClassroomHotspotId,
  nowMs: number,
): ClassroomActionResult {
  let next: ClassroomState = started(
    {
      ...state,
      activeHotspot: clueId,
      discoveredIds: discovered(state, clueId),
    },
    nowMs,
  );

  let message = 'You study the classroom.';
  let journal: ClassroomJournalKey | null = null;

  switch (clueId) {
    case 'blackboard':
      journal = 'blackboard';
      message = state.solvedIds.includes('blackboard')
        ? 'The equation still glows. You already found both roots.'
        : `Chalk forms a silent equation: ${state.journalKeys.includes('notebook') ? 'the notebook told you how to read it.' : 'you will need more than the slate alone.'}`;
      break;
    case 'notebook':
      journal = 'notebook';
      message =
        'A student notebook lies open. The ink looks recent — and not entirely human.';
      break;
    case 'bookshelf':
      message =
        'Eight volumes wait on the haunted shelf. One of them is not what it seems.';
      break;
    case 'clock':
      journal = 'clock';
      message =
        'The wall clock is frozen. Its hands refuse the present hour.';
      break;
    case 'register':
      journal = 'register';
      message = 'The attendance register creaks as you lift the cover.';
      break;
    case 'drawer':
      message = state.drawerOpened
        ? 'The teacher’s drawer stands open.'
        : 'An antique combination lock seals the teacher’s drawer.';
      break;
    case 'door':
      message = state.keyCollected
        ? 'The exit waits for the Classroom Key.'
        : 'The door is bolted. It slammed the moment you entered.';
      break;
    case 'window':
      message =
        'Moonlight cuts through the curtains. Branches scrape the glass like fingers.';
      break;
    case 'desks':
      message = 'Empty desks. Someone left in a hurry — or never left at all.';
      break;
    case 'key':
      message = 'A brass key gleams with cold light.';
      break;
  }

  if (journal) {
    next = { ...next, journalKeys: withJournal(next, journal) };
  }

  if (!state.discoveredIds.includes(clueId)) {
    next = {
      ...next,
      actionHistory: appendHistory(next, {
        type: 'inspect_clue',
        targetId: clueId,
        timestamp: nowMs,
        detail: `Inspected ${clueId}.`,
      }),
    };
  }

  return {
    ok: true,
    state: next,
    message,
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function revealClassroomHint(
  state: ClassroomState,
  clueId: ClassroomHintId,
  nowMs: number,
): ClassroomActionResult {
  const hint = CLASSROOM_HINT_BY_ID[clueId];
  const nextBase = started({ ...state, activeHotspot: mapHintToHotspot(clueId) }, nowMs);

  if (state.hintedIds.includes(clueId) || state.completed) {
    return {
      ok: true,
      state: nextBase,
      message: `Hint: ${hint.text}`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const next: ClassroomState = {
    ...nextBase,
    hintedIds: [...state.hintedIds, clueId],
    actionHistory: appendHistory(nextBase, {
      type: 'reveal_hint',
      targetId: mapHintToHotspot(clueId),
      timestamp: nowMs,
      detail: `Revealed hint for ${clueId} (-${CLASSROOM_HINT_PENALTY} pts).`,
      penalty: CLASSROOM_HINT_PENALTY,
    }),
  };

  return {
    ok: true,
    state: next,
    message: `Hint revealed (-${CLASSROOM_HINT_PENALTY} pts): ${hint.text}`,
    feedbackKind: 'warning',
    penaltyApplied: CLASSROOM_HINT_PENALTY,
  };
}

function mapHintToHotspot(id: ClassroomHintId): ClassroomHotspotId {
  if (id === 'lock' || id === 'fragments') return 'drawer';
  return id;
}

function rejectEmpty(
  state: ClassroomState,
  nowMs: number,
  hotspot: ClassroomHotspotId,
  raw: string,
): ClassroomActionResult | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: hotspot }, nowMs),
      message: 'Offer an answer before submitting.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }
  if (trimmed.length > CLASSROOM_MAX_ANSWER_LENGTH) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: hotspot }, nowMs),
      message: `Answers must be ${CLASSROOM_MAX_ANSWER_LENGTH} characters or fewer.`,
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }
  return null;
}

function applyWrong(
  state: ClassroomState,
  nowMs: number,
  hotspot: ClassroomHotspotId,
  detail: string,
): ClassroomActionResult {
  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: hotspot,
    wrongAnswers: state.wrongAnswers + 1,
    actionHistory: appendHistory(state, {
      type: 'submit_answer_wrong',
      targetId: hotspot,
      timestamp: nowMs,
      detail: `${detail} (-${CLASSROOM_WRONG_ANSWER_PENALTY} pts).`,
      penalty: CLASSROOM_WRONG_ANSWER_PENALTY,
    }),
  };
  return {
    ok: false,
    state: next,
    message: `Not quite (-${CLASSROOM_WRONG_ANSWER_PENALTY} pts). The classroom keeps its secrets.`,
    feedbackKind: 'error',
    penaltyApplied: CLASSROOM_WRONG_ANSWER_PENALTY,
  };
}

export function submitClassroomAnswer(
  state: ClassroomState,
  clueId: ClassroomHotspotId | ClassroomPuzzleId | ClassroomHintId | string,
  rawAnswer: string,
  nowMs: number,
): ClassroomActionResult {
  if (state.puzzleVersion === 'mvp') {
    return submitClassroomMvpRiddle(state, clueId, rawAnswer, nowMs);
  }
  if (clueId === 'blackboard') {
    return submitBlackboardRoots(state, rawAnswer, nowMs);
  }
  if (clueId === 'clock') {
    return submitClockDigit(state, rawAnswer, nowMs);
  }
  if (clueId === 'register') {
    return submitRegisterNumber(state, rawAnswer, nowMs);
  }
  if (clueId === 'bookshelf') {
    return decodeClassroomBook(state, nowMs, rawAnswer);
  }
  return {
    ok: false,
    state,
    message: 'That object does not take a written answer.',
    feedbackKind: 'warning',
    penaltyApplied: 0,
  };
}

function submitClassroomMvpRiddle(
  state: ClassroomState,
  clueId: string,
  rawAnswer: string,
  nowMs: number,
): ClassroomActionResult {
  if (clueId !== 'blackboard' && clueId !== 'notebook' && clueId !== 'textbook') {
    return { ok: false, state, message: 'That object has no old classroom answer.', feedbackKind: 'warning', penaltyApplied: 0 };
  }
  const empty = rejectEmpty(state, nowMs, clueId, rawAnswer);
  if (empty) return empty;
  if (state.solvedIds.includes(clueId)) {
    return { ok: true, alreadySolved: true, state: { ...state, activeHotspot: clueId }, message: 'That classroom answer is already recorded.', feedbackKind: 'info', penaltyApplied: 0 };
  }
  const answers: Record<'blackboard' | 'notebook' | 'textbook', readonly string[]> = {
    blackboard: ['clock', 'a clock'],
    notebook: ['piano', 'a piano'],
    textbook: ['towel', 'a towel'],
  };
  if (!answers[clueId].includes(normalizeRiddleAnswer(rawAnswer))) {
    return applyWrong(state, nowMs, clueId, `Incorrect ${clueId} answer`);
  }
  const solvedIds = [...state.solvedIds, clueId] as ClassroomPuzzleId[];
  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: clueId,
    discoveredIds: discovered(state, clueId),
    solvedIds,
    drawerUnlocked: ['blackboard', 'notebook', 'textbook'].every((id) => solvedIds.includes(id as ClassroomPuzzleId)),
    journalKeys: withJournal(state, clueId === 'textbook' ? 'bookDecoded' : clueId),
    submittedAnswers: { ...(state.submittedAnswers ?? {}), [clueId]: rawAnswer.trim() },
    actionHistory: appendHistory(state, { type: 'submit_answer_correct', targetId: clueId, timestamp: nowMs, detail: `Solved the ${clueId} riddle.` }),
  };
  return { ok: true, state: next, message: next.drawerUnlocked ? 'The third answer clicks into place. The teacher’s drawer unlocks.' : 'The answer settles into the journal.', feedbackKind: 'success', penaltyApplied: 0 };
}

export function submitBlackboardRoots(
  state: ClassroomState,
  rawAnswer: string,
  nowMs: number,
): ClassroomActionResult {
  const puzzle = puzzles(state).quadratic;
  const empty = rejectEmpty(state, nowMs, 'blackboard', rawAnswer);
  if (empty) return empty;

  if (state.solvedIds.includes('blackboard')) {
    return {
      ok: true,
      alreadySolved: true,
      state: { ...state, activeHotspot: 'blackboard' },
      message: 'Both roots are already recorded in your journal.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (!state.discoveredIds.includes('notebook')) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: 'blackboard' }, nowMs),
      message:
        'The equation hangs unfinished until you find the instruction that explains it.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const pair = parseRootPair(rawAnswer);
  const ok =
    pair !== null &&
    new Set(pair).has(puzzle.smallerRoot) &&
    new Set(pair).has(puzzle.greaterRoot);

  if (!ok) {
    return applyWrong(state, nowMs, 'blackboard', 'Incorrect blackboard roots');
  }

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'blackboard',
    discoveredIds: discovered(state, 'blackboard'),
    solvedIds: [...state.solvedIds, 'blackboard'],
    journalKeys: withJournal(state, 'blackboard'),
    evidence: {
      ...state.evidence,
      smallerRoot: puzzle.smallerRoot,
      greaterRoot: puzzle.greaterRoot,
    },
    submittedAnswers: {
      ...(state.submittedAnswers ?? {}),
      blackboard: rawAnswer.trim(),
    },
    actionHistory: appendHistory(state, {
      type: 'submit_answer_correct',
      targetId: 'blackboard',
      timestamp: nowMs,
      detail: 'Recorded both roots of the blackboard equation.',
    }),
  };

  return {
    ok: true,
    state: next,
    message:
      'The roots settle into the chalk dust. One names a volume. The other names a language.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function selectClassroomBook(
  state: ClassroomState,
  bookNumber: number,
  nowMs: number,
): ClassroomActionResult {
  if (bookNumber === 0) {
    return { ok: true, state: { ...state, selectedBook: null, activeHotspot: 'bookshelf' }, message: 'The volume slides back into its place.', feedbackKind: 'info', penaltyApplied: 0 };
  }
  if (bookNumber < 1 || bookNumber > CLASSROOM_BOOKS.length) {
    return {
      ok: false,
      state,
      message: 'That volume is not on the shelf.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }
  const def = CLASSROOM_BOOKS[bookNumber - 1];
  const cipherBook = bookNumber === puzzles(state).quadratic.greaterRoot;
  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'bookshelf',
    discoveredIds: discovered(state, 'bookshelf'),
    selectedBook: bookNumber,
    actionHistory: appendHistory(state, {
      type: 'select_book',
      targetId: 'bookshelf',
      timestamp: nowMs,
      detail: `Opened Book ${bookNumber}: ${def.title}.`,
    }),
  };
  return {
    ok: true,
    state: next,
    message: cipherBook
      ? `${def.title} slides free. A ciphered scrap waits inside.`
      : `${def.title} opens. ${def.flavor}`,
    feedbackKind: 'info',
    penaltyApplied: 0,
  };
}

export function setClassroomDecoderShift(
  state: ClassroomState,
  shift: number,
): ClassroomState {
  const decoderShift = ((Math.floor(shift) % 26) + 26) % 26;
  return { ...state, decoderShift, activeHotspot: 'bookshelf' };
}

export function decodeClassroomBook(
  state: ClassroomState,
  nowMs: number,
  submittedAnswer?: string,
): ClassroomActionResult {
  const puzzle = puzzles(state);
  if (state.solvedIds.includes('bookshelf')) {
    return {
      ok: true,
      alreadySolved: true,
      state: { ...state, activeHotspot: 'bookshelf' },
      message: `Already decoded: ${puzzle.cipher.plaintext}. BOOK = ${puzzle.cipher.numberWord}.`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (state.puzzleVersion === 'dynamic' && !state.solvedIds.includes('blackboard')) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: 'bookshelf' }, nowMs),
      message: 'The notebook’s equation must reveal which book and cipher shift to use.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (state.selectedBook !== puzzle.quadratic.greaterRoot) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: 'bookshelf' }, nowMs),
      message: 'This volume holds no cipher. Try another spine.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const decoded = caesarShiftBack(puzzle.cipher.ciphertext, state.decoderShift);
  if (
    decoded !== puzzle.cipher.plaintext ||
    (submittedAnswer !== undefined && normalizeRiddleAnswer(submittedAnswer) !== normalizeRiddleAnswer(puzzle.cipher.plaintext))
  ) {
    return applyWrong(
      state,
      nowMs,
      'bookshelf',
      `Incorrect decode (${decoded})`,
    );
  }

  const fragmentsCollected = state.fragmentsCollected.includes('book')
    ? state.fragmentsCollected
    : [...state.fragmentsCollected, 'book' as const];

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'bookshelf',
    solvedIds: [...state.solvedIds, 'bookshelf'],
    journalKeys: withJournal(state, 'bookDecoded'),
    fragmentsCollected,
    evidence: {
      ...state.evidence,
      bookValue: puzzle.cipher.numberWord,
      decodedMessage: puzzle.cipher.plaintext,
    },
    submittedAnswers: {
      ...(state.submittedAnswers ?? {}),
      bookshelf: puzzle.cipher.plaintext,
    },
    actionHistory: appendHistory(state, {
      type: 'decode_book',
      targetId: 'bookshelf',
      timestamp: nowMs,
      detail: `Decoded ${puzzle.cipher.ciphertext} → ${puzzle.cipher.plaintext}. BOOK = ${puzzle.cipher.numberWord}.`,
    }),
  };

  return {
    ok: true,
    state: next,
    message: `The wheel clicks true. ${puzzle.cipher.ciphertext} becomes ${puzzle.cipher.plaintext}. A torn scrap of paper comes free.`,
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function submitClockDigit(
  state: ClassroomState,
  rawAnswer: string,
  nowMs: number,
): ClassroomActionResult {
  const digit = puzzles(state).clock.digit;
  const empty = rejectEmpty(state, nowMs, 'clock', rawAnswer);
  if (empty) return empty;

  if (state.solvedIds.includes('clock')) {
    return {
      ok: true,
      alreadySolved: true,
      state: { ...state, activeHotspot: 'clock' },
      message: `CLOCK = ${digit} is already in your journal.`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const parsed = Number.parseInt(rawAnswer.trim(), 10);
  if (parsed !== digit) {
    return applyWrong(state, nowMs, 'clock', 'Incorrect clock digit');
  }

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'clock',
    discoveredIds: discovered(state, 'clock'),
    solvedIds: [...state.solvedIds, 'clock'],
    journalKeys: withJournal(state, 'clock'),
    evidence: { ...state.evidence, clockDigit: digit },
    submittedAnswers: {
      ...(state.submittedAnswers ?? {}),
      clock: String(digit),
    },
    actionHistory: appendHistory(state, {
      type: 'submit_answer_correct',
      targetId: 'clock',
      timestamp: nowMs,
      detail: `Recorded CLOCK = ${digit}.`,
    }),
  };

  return {
    ok: true,
    state: next,
    message: 'The frozen hands seem to nod. A digit ticks into your journal.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function submitRegisterNumber(
  state: ClassroomState,
  rawAnswer: string,
  nowMs: number,
): ClassroomActionResult {
  const sequence = puzzles(state).sequence;
  const empty = rejectEmpty(state, nowMs, 'register', rawAnswer);
  if (empty) return empty;

  if (state.solvedIds.includes('register')) {
    return {
      ok: true,
      alreadySolved: true,
      state: { ...state, activeHotspot: 'register' },
      message: `REGISTER = ${sequence.digit} is already recorded.`,
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const parsed = Number.parseInt(rawAnswer.trim(), 10);
  if (parsed !== sequence.missing) {
    return applyWrong(state, nowMs, 'register', 'Incorrect register sequence');
  }

  const fragmentsCollected = state.fragmentsCollected.includes('register')
    ? state.fragmentsCollected
    : [...state.fragmentsCollected, 'register' as const];

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'register',
    discoveredIds: discovered(state, 'register'),
    solvedIds: [...state.solvedIds, 'register'],
    journalKeys: withJournal(state, 'register'),
    fragmentsCollected,
    evidence: { ...state.evidence, registerDigit: sequence.digit },
    submittedAnswers: {
      ...(state.submittedAnswers ?? {}),
      register: String(sequence.missing),
    },
    actionHistory: appendHistory(state, {
      type: 'submit_answer_correct',
      targetId: 'register',
      timestamp: nowMs,
      detail: `Missing attendance number ${sequence.missing}. REGISTER = ${sequence.digit}.`,
    }),
  };

  return {
    ok: true,
    state: next,
    message:
      'The missing number writes itself in fading ink. A second torn scrap slips from the binding.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function collectClassroomFragment(
  state: ClassroomState,
  fragment: ClassroomFragmentId,
  nowMs: number,
): ClassroomActionResult {
  const required =
    fragment === 'book'
      ? state.solvedIds.includes('bookshelf')
      : state.solvedIds.includes('register');
  if (!required) {
    return {
      ok: false,
      state,
      message: 'No scrap of paper is free yet.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }
  if (state.fragmentsCollected.includes(fragment)) {
    return {
      ok: true,
      state,
      message: 'That fragment is already in your bag.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }
  const next: ClassroomState = {
    ...started(state, nowMs),
    fragmentsCollected: [...state.fragmentsCollected, fragment],
    actionHistory: appendHistory(state, {
      type: 'collect_fragment',
      targetId: 'fragments',
      timestamp: nowMs,
      detail: `Collected paper fragment (${fragment}).`,
    }),
  };
  return {
    ok: true,
    state: next,
    message: 'A torn instruction settles into your inventory.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function assembleClassroomFragments(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  if (state.fragmentsAssembled && state.solvedIds.includes('fragments')) {
    return {
      ok: true,
      alreadySolved: true,
      state: { ...state, activeHotspot: 'drawer' },
      message: puzzles(state).instructions.join(' '),
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (state.fragmentsCollected.length < 2) {
    return {
      ok: false,
      state: started(state, nowMs),
      message: 'You still need both torn pieces before they can speak.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const next: ClassroomState = {
    ...started(state, nowMs),
    fragmentsAssembled: true,
    solvedIds: state.solvedIds.includes('fragments')
      ? state.solvedIds
      : [...state.solvedIds, 'fragments'],
    journalKeys: withJournal(state, 'fragments'),
    actionHistory: appendHistory(state, {
      type: 'assemble_fragments',
      targetId: 'fragments',
      timestamp: nowMs,
      detail: 'Assembled the torn instructions.',
    }),
  };

  return {
    ok: true,
    state: next,
    message: `The scraps lock together. ${puzzles(state).instructions.join(' ')} No finished code.`,
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function rotateClassroomLockDigit(
  state: ClassroomState,
  index: number,
  digit: number,
): ClassroomState {
  if (index < 0 || index > 3) return state;
  const next = [...state.lockDigits] as [number, number, number, number];
  next[index] = ((Math.floor(digit) % 10) + 10) % 10;
  return { ...state, lockDigits: next, activeHotspot: 'drawer' };
}

export function submitClassroomLock(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  if (state.solvedIds.includes('lock') && state.drawerUnlocked) {
    return {
      ok: true,
      alreadySolved: true,
      state: { ...state, activeHotspot: 'drawer' },
      message: 'The combination has already released the drawer.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (!investigationComplete(state)) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: 'drawer' }, nowMs),
      message:
        'The lock will not accept a guessed code. Finish the investigation — the torn instructions must be whole.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const attempt = state.lockDigits.join('');
  const combination = puzzles(state).combination;
  if (attempt !== combination) {
    const next: ClassroomState = {
      ...started(state, nowMs),
      activeHotspot: 'drawer',
      wrongAnswers: state.wrongAnswers + 1,
      actionHistory: appendHistory(state, {
        type: 'submit_lock_wrong',
        targetId: 'lock',
        timestamp: nowMs,
        detail: `Incorrect combination ${attempt} (-${CLASSROOM_WRONG_ANSWER_PENALTY} pts).`,
        penalty: CLASSROOM_WRONG_ANSWER_PENALTY,
      }),
    };
    return {
      ok: false,
      state: next,
      message: `The wheels refuse to yield (-${CLASSROOM_WRONG_ANSWER_PENALTY} pts).`,
      feedbackKind: 'error',
      penaltyApplied: CLASSROOM_WRONG_ANSWER_PENALTY,
    };
  }

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'drawer',
    solvedIds: state.solvedIds.includes('lock')
      ? state.solvedIds
      : [...state.solvedIds, 'lock'],
    drawerUnlocked: true,
    submittedAnswers: {
      ...(state.submittedAnswers ?? {}),
      lock: combination,
    },
    actionHistory: appendHistory(state, {
      type: 'submit_lock_correct',
      targetId: 'lock',
      timestamp: nowMs,
      detail: 'Combination accepted. Drawer unlocked.',
    }),
  };

  return {
    ok: true,
    state: next,
    message: 'Four wheels agree. The antique lock sighs open.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function openTeacherDrawer(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  if (state.puzzleVersion === 'mvp' && !state.drawerUnlocked) {
    return { ok: false, state: { ...started(state, nowMs), activeHotspot: 'drawer' }, message: 'Solve all three classroom riddles before opening the teacher’s drawer.', feedbackKind: 'warning', penaltyApplied: 0 };
  }
  if (!state.drawerUnlocked) {
    return inspectClassroomClue(
      { ...state, activeHotspot: 'drawer' },
      'drawer',
      nowMs,
    );
  }

  if (state.drawerOpened) {
    return {
      ok: true,
      state: { ...state, activeHotspot: 'drawer' },
      message: state.keyCollected
        ? 'The drawer is empty — the Classroom Key is in your inventory.'
        : 'The drawer is open. A glowing Classroom Key waits inside.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'drawer',
    drawerOpened: true,
    actionHistory: appendHistory(state, {
      type: 'open_drawer',
      targetId: 'drawer',
      timestamp: nowMs,
      detail: 'Opened the teacher’s drawer.',
    }),
  };

  return {
    ok: true,
    state: next,
    message: 'The drawer slides out on stiff wooden runners. Something gold gleams within.',
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function collectClassroomKeyFromDrawer(
  state: ClassroomState,
  nowMs: number,
): ClassroomActionResult {
  if (!state.drawerOpened) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: 'drawer' }, nowMs),
      message: 'Unlock and open the teacher’s drawer first.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  if (state.keyCollected) {
    return {
      ok: true,
      state: { ...state, activeHotspot: 'key' },
      message: 'Classroom Key is already in your inventory.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  const next: ClassroomState = {
    ...started(state, nowMs),
    activeHotspot: 'key',
    keyCollected: true,
    actionHistory: appendHistory(state, {
      type: 'collect_key',
      targetId: 'key',
      timestamp: nowMs,
      detail: 'Collected the Classroom Key.',
    }),
  };

  return {
    ok: true,
    state: next,
    message: 'The Classroom Key lifts into your inventory, still faintly warm.',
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
      state: { ...state, activeHotspot: 'door' },
      message: 'The Classroom Exit Door is already unlocked.',
      feedbackKind: 'info',
      penaltyApplied: 0,
    };
  }

  if (!state.keyCollected) {
    return {
      ok: false,
      state: started({ ...state, activeHotspot: 'door' }, nowMs),
      message: 'The door stays shut until the Classroom Key turns in its lock.',
      feedbackKind: 'warning',
      penaltyApplied: 0,
    };
  }

  const finalScore = calculateClassroomScore(
    state.wrongAnswers,
    state.hintedIds.length,
  );

  const next: ClassroomState = {
    ...started(state, nowMs),
    completedAt: nowMs,
    activeHotspot: 'door',
    doorUnlocked: true,
    completed: true,
    actionHistory: appendHistory(state, {
      type: 'unlock_door',
      targetId: 'door',
      timestamp: nowMs,
      detail: `Escaped the classroom with ${finalScore}/100 pts.`,
    }),
  };

  return {
    ok: true,
    newlyCompleted: true,
    finalScore,
    state: next,
    message: `The door yields. You escape with ${finalScore} / ${CLASSROOM_MAX_SCORE} points.`,
    feedbackKind: 'success',
    penaltyApplied: 0,
  };
}

export function buildClassroomCompletionPayload(state: ClassroomState) {
  return {
    puzzleVersion: state.puzzleVersion === 'dynamic' ? 'dynamic' as const : 'secret' as const,
    roots: {
      smaller: state.evidence.smallerRoot,
      greater: state.evidence.greaterRoot,
    },
    decodedMessage: state.evidence.decodedMessage,
    bookValue: state.evidence.bookValue,
    clockDigit: state.evidence.clockDigit,
    registerMissingNumber: puzzles(state).sequence.missing,
    registerDigit: state.evidence.registerDigit,
    fragmentsAssembled: state.fragmentsAssembled,
    combination: puzzles(state).combination,
    puzzleSeed: state.puzzleSeed,
    discoveredIds: state.discoveredIds,
    solvedIds: state.solvedIds,
    hintedIds: state.hintedIds,
    wrongAnswers: state.wrongAnswers,
    drawerOpened: state.drawerOpened,
    keyCollected: state.keyCollected,
    doorUnlocked: state.doorUnlocked,
  };
}
