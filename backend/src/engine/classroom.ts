import { clampScore } from '../utils';
import { generateClassroomPuzzles } from './classroomPuzzles';

export type ClassroomRiddleId = 'blackboard' | 'notebook' | 'textbook';

export const CLASSROOM_MAX_SCORE = 100;
export const CLASSROOM_WRONG_ANSWER_PENALTY = 5;
export const CLASSROOM_HINT_PENALTY = 5;

export const CLASSROOM_SECRET_HINT_IDS = [
  'blackboard',
  'notebook',
  'bookshelf',
  'clock',
  'register',
  'fragments',
  'lock',
] as const;

export type ClassroomSecretHintId = (typeof CLASSROOM_SECRET_HINT_IDS)[number];

export const CLASSROOM_SECRET_SOLVED_IDS = [
  'blackboard',
  'bookshelf',
  'clock',
  'register',
  'fragments',
  'lock',
] as const;

const ACCEPTED_ANSWERS: Record<ClassroomRiddleId, readonly string[]> = {
  blackboard: ['clock', 'a clock'],
  notebook: ['piano', 'a piano'],
  textbook: ['towel', 'a towel'],
};

export interface ClassroomCompletionPayload {
  answers: {
    blackboard: string;
    notebook: string;
    textbook: string;
  };
  wrongAnswers?: number;
  hintsUsed?: number | ClassroomRiddleId[];
  drawerOpened: boolean;
  keyCollected: boolean;
  doorUnlocked: boolean;
  durationSeconds?: number;
}

export interface LevelEvaluationResult {
  score: number;
  attempts: number;
  penalties: number;
  metadata: Record<string, unknown>;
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

export function evaluateClassroomMvp(
  payload: ClassroomCompletionPayload,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  const riddleIds: readonly ClassroomRiddleId[] = [
    'blackboard',
    'notebook',
    'textbook',
  ];

  const wrongRiddles: ClassroomRiddleId[] = [];
  for (const id of riddleIds) {
    const normalized = normalizeRiddleAnswer(payload.answers[id] ?? '');
    if (!ACCEPTED_ANSWERS[id].includes(normalized)) {
      wrongRiddles.push(id);
    }
  }

  if (wrongRiddles.length > 0) {
    return {
      ok: false,
      message: 'One or more classroom riddle answers are incorrect.',
      details: { invalidRiddles: wrongRiddles },
    };
  }

  if (!payload.drawerOpened || !payload.keyCollected || !payload.doorUnlocked) {
    return {
      ok: false,
      message:
        'Classroom escape sequence is incomplete (drawerOpened, keyCollected, and doorUnlocked must all be true).',
    };
  }

  const wrongAnswers = Math.max(0, Math.floor(payload.wrongAnswers ?? 0));
  const hintsUsedCount = Array.isArray(payload.hintsUsed)
    ? new Set(payload.hintsUsed).size
    : Math.max(0, Math.floor(payload.hintsUsed ?? 0));

  if (hintsUsedCount > 3) {
    return {
      ok: false,
      message: 'hintsUsed cannot exceed 3 in the classroom level.',
    };
  }

  const penalties =
    wrongAnswers * CLASSROOM_WRONG_ANSWER_PENALTY +
    hintsUsedCount * CLASSROOM_HINT_PENALTY;
  const score = clampScore(CLASSROOM_MAX_SCORE - penalties, CLASSROOM_MAX_SCORE);

  return {
    ok: true,
    result: {
      score,
      attempts: 1 + wrongAnswers,
      penalties,
      metadata: {
        riddlesSolved: 3,
        wrongAnswers,
        hintsUsed: hintsUsedCount,
        drawerUnlocked: true,
        keyCollected: true,
        doorUnlocked: true,
      },
    },
  };
}

export interface ClassroomSecretCompletionPayload {
  puzzleVersion: 'secret';
  roots: { smaller: number | null; greater: number | null };
  decodedMessage: string | null;
  bookValue: number | null;
  clockDigit: number | null;
  registerMissingNumber: number;
  registerDigit: number | null;
  fragmentsAssembled: boolean;
  combination: string;
  discoveredIds?: string[];
  solvedIds?: string[];
  hintedIds?: ClassroomSecretHintId[] | number;
  wrongAnswers?: number;
  drawerOpened: boolean;
  keyCollected: boolean;
  doorUnlocked: boolean;
  durationSeconds?: number;
}

function asHintCount(value: ClassroomSecretCompletionPayload['hintedIds']): number {
  if (Array.isArray(value)) {
    return new Set(value).size;
  }
  return Math.max(0, Math.floor(value ?? 0));
}

export function evaluateClassroomSecret(
  payload: ClassroomSecretCompletionPayload,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  const missing: string[] = [];

  if (payload.roots?.smaller !== 3 || payload.roots?.greater !== 5) {
    missing.push('blackboard-roots');
  }
  const decoded = normalizeRiddleAnswer(payload.decodedMessage ?? '');
  if (decoded !== 'six') {
    missing.push('decoded-book');
  }
  if (payload.bookValue !== 6) {
    missing.push('book-value');
  }
  if (payload.clockDigit !== 7) {
    missing.push('clock-digit');
  }
  if (payload.registerMissingNumber !== 30 || payload.registerDigit !== 3) {
    missing.push('register');
  }
  if (!payload.fragmentsAssembled) {
    missing.push('fragments');
  }
  if (String(payload.combination) !== '7635') {
    missing.push('combination');
  }

  if (missing.length > 0) {
    return {
      ok: false,
      message: 'Classroom investigation is incomplete or incorrect.',
      details: { invalidSteps: missing },
    };
  }

  if (!payload.drawerOpened || !payload.keyCollected || !payload.doorUnlocked) {
    return {
      ok: false,
      message:
        'Classroom escape sequence is incomplete (drawerOpened, keyCollected, and doorUnlocked must all be true).',
    };
  }

  const requiredSolved = [...CLASSROOM_SECRET_SOLVED_IDS];
  const solved = Array.isArray(payload.solvedIds) ? payload.solvedIds : [];
  const missingSolved = requiredSolved.filter((id) => !solved.includes(id));
  if (missingSolved.length > 0) {
    return {
      ok: false,
      message: 'Required classroom puzzle stages were not completed.',
      details: { missingSolved },
    };
  }

  const wrongAnswers = Math.max(0, Math.floor(payload.wrongAnswers ?? 0));
  const hintsUsedCount = asHintCount(payload.hintedIds);
  if (hintsUsedCount > CLASSROOM_SECRET_HINT_IDS.length) {
    return {
      ok: false,
      message: `hintsUsed cannot exceed ${CLASSROOM_SECRET_HINT_IDS.length} in the classroom level.`,
    };
  }

  const penalties =
    wrongAnswers * CLASSROOM_WRONG_ANSWER_PENALTY +
    hintsUsedCount * CLASSROOM_HINT_PENALTY;
  const score = clampScore(CLASSROOM_MAX_SCORE - penalties, CLASSROOM_MAX_SCORE);

  return {
    ok: true,
    result: {
      score,
      attempts: 1 + wrongAnswers,
      penalties,
      metadata: {
        puzzleVersion: 'secret',
        combination: '7635',
        wrongAnswers,
        hintsUsed: hintsUsedCount,
        drawerUnlocked: true,
        keyCollected: true,
        doorUnlocked: true,
      },
    },
  };
}

export interface ClassroomDynamicCompletionPayload extends Omit<ClassroomSecretCompletionPayload, 'puzzleVersion'> {
  puzzleVersion: 'dynamic';
  puzzleSeed: string;
}

export function evaluateClassroomDynamic(
  payload: ClassroomDynamicCompletionPayload,
  trustedSeed: string,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  if (!trustedSeed || payload.puzzleSeed !== trustedSeed) {
    return { ok: false, message: 'The classroom challenge seed does not match this session.' };
  }
  const puzzle = generateClassroomPuzzles(trustedSeed);
  const invalidSteps: string[] = [];
  if (payload.roots?.smaller !== puzzle.quadratic.smallerRoot || payload.roots?.greater !== puzzle.quadratic.greaterRoot) invalidSteps.push('blackboard-roots');
  if (normalizeRiddleAnswer(payload.decodedMessage ?? '') !== normalizeRiddleAnswer(puzzle.cipher.plaintext) || payload.bookValue !== puzzle.cipher.numberWord) invalidSteps.push('decoded-book');
  if (payload.clockDigit !== puzzle.clock.digit) invalidSteps.push('clock-digit');
  if (payload.registerMissingNumber !== puzzle.sequence.missing || payload.registerDigit !== puzzle.sequence.digit) invalidSteps.push('register');
  if (!payload.fragmentsAssembled) invalidSteps.push('fragments');
  if (payload.combination !== puzzle.combination) invalidSteps.push('combination');
  if (invalidSteps.length) return { ok: false, message: 'Classroom investigation is incomplete or incorrect.', details: { invalidSteps } };
  if (!payload.drawerOpened || !payload.keyCollected || !payload.doorUnlocked) return { ok: false, message: 'Classroom escape sequence is incomplete (drawerOpened, keyCollected, and doorUnlocked must all be true).' };
  const solved = Array.isArray(payload.solvedIds) ? payload.solvedIds : [];
  const missingSolved = [...CLASSROOM_SECRET_SOLVED_IDS].filter((id) => !solved.includes(id));
  if (missingSolved.length) return { ok: false, message: 'Required classroom puzzle stages were not completed.', details: { missingSolved } };
  const wrongAnswers = Math.max(0, Math.floor(payload.wrongAnswers ?? 0));
  const hintsUsedCount = asHintCount(payload.hintedIds);
  if (hintsUsedCount > CLASSROOM_SECRET_HINT_IDS.length) return { ok: false, message: `hintsUsed cannot exceed ${CLASSROOM_SECRET_HINT_IDS.length} in the classroom level.` };
  const penalties = wrongAnswers * CLASSROOM_WRONG_ANSWER_PENALTY + hintsUsedCount * CLASSROOM_HINT_PENALTY;
  return { ok: true, result: { score: clampScore(CLASSROOM_MAX_SCORE - penalties, CLASSROOM_MAX_SCORE), attempts: 1 + wrongAnswers, penalties, metadata: { puzzleVersion: 'dynamic', puzzleSeed: trustedSeed, combination: puzzle.combination, wrongAnswers, hintsUsed: hintsUsedCount, drawerUnlocked: true, keyCollected: true, doorUnlocked: true } } };
}
