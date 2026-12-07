import { clampScore } from '../utils';
import type { LevelEvaluationResult } from './classroom';

export type LibrarySymbolId =
  | 'star'
  | 'moon'
  | 'diamond'
  | 'clover'
  | 'triangle'
  | 'circle';

export type LibraryRoundNumber = 1 | 2 | 3;

export const LIBRARY_MAX_SCORE = 100;
export const LIBRARY_PENALTY_POINTS = 10;

export const LIBRARY_SYMBOL_IDS: readonly LibrarySymbolId[] = [
  'star',
  'moon',
  'diamond',
  'triangle',
  'clover',
  'circle',
];

export const LIBRARY_ROUND_LENGTHS: Record<LibraryRoundNumber, number> = {
  1: 3,
  2: 4,
  3: 5,
};

export interface LibraryRoundSubmission {
  round: LibraryRoundNumber;
  seed?: string;
  targetSequence?: LibrarySymbolId[];
  submittedSequence: LibrarySymbolId[];
}

export interface LibraryCompletionPayload {
  rounds: LibraryRoundSubmission[];
  incorrectAttempts?: number;
  timeoutCount?: number;
  doorExited?: boolean;
  durationSeconds?: number;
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

function sequencesEqual(
  a: readonly LibrarySymbolId[],
  b: readonly LibrarySymbolId[],
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

export function evaluateLibraryMvp(
  payload: LibraryCompletionPayload,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  if (payload.doorExited === false) {
    return {
      ok: false,
      message: 'Library exit door has not been cleared.',
    };
  }

  const byRound = new Map<LibraryRoundNumber, LibraryRoundSubmission>();
  for (const item of payload.rounds) {
    byRound.set(item.round, item);
  }

  for (const round of [1, 2, 3] as const) {
    const entry = byRound.get(round);
    if (!entry) {
      return {
        ok: false,
        message: `Missing completed submission for library round ${round}.`,
      };
    }

    const expectedLength = LIBRARY_ROUND_LENGTHS[round];
    if (entry.submittedSequence.length !== expectedLength) {
      return {
        ok: false,
        message: `Library round ${round} requires ${expectedLength} symbols.`,
      };
    }

    const expectedSequence = entry.seed
      ? generateLibrarySequence(expectedLength, entry.seed)
      : entry.targetSequence;

    if (!expectedSequence) {
      return {
        ok: false,
        message: `Library round ${round} requires either seed or targetSequence for verification.`,
      };
    }

    if (expectedSequence.length !== expectedLength) {
      return {
        ok: false,
        message: `Library round ${round} target sequence length must be ${expectedLength}.`,
      };
    }

    if (!sequencesEqual(entry.submittedSequence, expectedSequence)) {
      return {
        ok: false,
        message: `Library round ${round} submitted sequence does not match the expected sequence.`,
      };
    }
  }

  const incorrectAttempts = Math.max(0, Math.floor(payload.incorrectAttempts ?? 0));
  const timeoutCount = Math.max(0, Math.floor(payload.timeoutCount ?? 0));
  const penalties =
    incorrectAttempts * LIBRARY_PENALTY_POINTS +
    timeoutCount * LIBRARY_PENALTY_POINTS;
  const score = clampScore(LIBRARY_MAX_SCORE - penalties, LIBRARY_MAX_SCORE);

  return {
    ok: true,
    result: {
      score,
      attempts: 1 + incorrectAttempts + timeoutCount,
      penalties,
      metadata: {
        roundsCompleted: 3,
        mistakes: incorrectAttempts,
        timeouts: timeoutCount,
        passEarned: true,
      },
    },
  };
}
