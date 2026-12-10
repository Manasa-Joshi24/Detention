import type { LevelId } from '../types';
import {
  type ClassroomCompletionPayload,
  type ClassroomSecretCompletionPayload,
  type LevelEvaluationResult,
  evaluateClassroomMvp,
  evaluateClassroomSecret,
  evaluateClassroomDynamic,
} from './classroom';
import {
  type CorridorCompletionPayload,
  evaluateCorridorMvp,
} from './corridor';
import {
  type LaboratoryCompletionPayload,
  evaluateLaboratoryMvp,
} from './laboratory';
import {
  type LibraryCompletionPayload,
  evaluateLibraryMvp,
} from './library';
import { createLibraryTrials, libraryTrialScore, LIBRARY_TRIALS_VERSION, replayLibraryTrials, type TrialEvent } from './libraryTrials';
import { createLabExperiment, LAB_EXPERIMENT_VERSION, labPenalties, labScore, labStages, replayLabExperiment, type LabEvent } from './laboratoryExperiment';

import { CORRIDOR_HUNT_VERSION, createHuntMaze, huntPenalties, huntScore, HUNT_TICK_MS, replayHunt, type HuntRun } from './corridorHunt';

export type LevelEvaluator = (
  payload: unknown,
  trustedSeed?: string,
) => { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown };

const MVP_EVALUATORS: Record<LevelId, LevelEvaluator> = {
  1: (payload) => evaluateClassroomMvp(payload as ClassroomCompletionPayload),
  2: (payload) => evaluateLibraryMvp(payload as LibraryCompletionPayload),
  3: (payload) => evaluateCorridorMvp(payload as CorridorCompletionPayload),
  4: (payload) => evaluateLaboratoryMvp(payload as LaboratoryCompletionPayload),
};

const SECRET_EVALUATORS: Record<LevelId, LevelEvaluator> = {
  1: (payload) =>
    evaluateClassroomSecret(payload as ClassroomSecretCompletionPayload),
  2: MVP_EVALUATORS[2],
  3: MVP_EVALUATORS[3],
  4: MVP_EVALUATORS[4],
};

const DYNAMIC_EVALUATORS: Record<LevelId, LevelEvaluator> = {
  ...SECRET_EVALUATORS,
  1: (payload, trustedSeed) => evaluateClassroomDynamic(
    payload as Parameters<typeof evaluateClassroomDynamic>[0],
    trustedSeed ?? '',
  ),
};

const LIBRARY_EVALUATORS: Record<LevelId, LevelEvaluator> = {
    ...DYNAMIC_EVALUATORS,
    2: (payload, trustedSeed) => {
      const { events } = payload as { events: TrialEvent[] };
      const result = trustedSeed && Array.isArray(events)
        ? replayLibraryTrials(createLibraryTrials(trustedSeed), events) : null;
      if (!result || result.stage !== 'escaped') {
        return { ok: false, message: 'Complete the three Library trials, collect the key and open the exit in order.' };
      }
      return { ok: true, result: {
        score: libraryTrialScore(result),
        attempts: result.wrong + 1,
        penalties: (result.wrong + result.hints.length) * 5,
        metadata: { puzzleVersion: LIBRARY_TRIALS_VERSION, incorrectAttempts: result.wrong, hintsUsed: result.hints.length },
      } };
    },
};

const CORRIDOR_EVALUATORS: Record<LevelId, LevelEvaluator> = {
    ...LIBRARY_EVALUATORS,
    3: (payload, trustedSeed) => {
      const { runs } = payload as { runs: HuntRun[] };
      const maze = trustedSeed ? createHuntMaze(trustedSeed) : null;
      const state = maze && Array.isArray(runs) ? replayHunt(maze, runs) : null;
      if (!state?.escaped || !state.key) return { ok: false, message: 'The recorded hunt must reach the Laboratory exit with the Security Key.' };
      return { ok: true, result: {
        score: huntScore(state), attempts: 1 + state.captures, penalties: huntPenalties(state),
        metadata: {
          puzzleVersion: CORRIDOR_HUNT_VERSION, maze: maze!.id,
          ticks: state.tick, durationSeconds: Math.floor(state.tick * HUNT_TICK_MS / 1000),
          traps: state.traps, captures: state.captures, hints: Number(state.hintedBefore) + Number(state.hintedAfter),
        },
      } };
    },
};

const ENGINE_REGISTRY: Record<string, Record<LevelId, LevelEvaluator>> = {
  '1.0.0-mvp': MVP_EVALUATORS,
  '1.1.0-secret': SECRET_EVALUATORS,
  '1.2.0-classroom': DYNAMIC_EVALUATORS,
  [LIBRARY_TRIALS_VERSION]: LIBRARY_EVALUATORS,
  [CORRIDOR_HUNT_VERSION]: CORRIDOR_EVALUATORS,
  [LAB_EXPERIMENT_VERSION]: {
    ...CORRIDOR_EVALUATORS,
    4: (payload, trustedSeed) => {
      const { events } = payload as { events: LabEvent[] };
      const progress = trustedSeed && Array.isArray(events)
        ? replayLabExperiment(createLabExperiment(trustedSeed), events) : null;
      if (!progress || progress.stage !== labStages.length) {
        return { ok: false, message: 'Complete all three Laboratory experiments in order.' };
      }
      return { ok: true, result: {
        score: labScore(progress),
        attempts: 1 + progress.mistakes,
        penalties: labPenalties(progress),
        metadata: { puzzleVersion: LAB_EXPERIMENT_VERSION, mistakes: progress.mistakes, hints: progress.hints },
      } };
    },
  },
};

export function evaluateLevelSubmission(
  gameVersion: string,
  levelId: LevelId,
  payload: unknown,
  trustedSeed?: string,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  const versionEvaluators = ENGINE_REGISTRY[gameVersion];
  if (!versionEvaluators) {
    return {
      ok: false,
      message: `Unsupported game version for score validation: ${gameVersion}`,
    };
  }
  return versionEvaluators[levelId](payload, trustedSeed);
}

export {
  evaluateClassroomMvp,
  evaluateClassroomSecret,
  evaluateClassroomDynamic,
  normalizeRiddleAnswer,
} from './classroom';
export {
  evaluateLibraryMvp,
  generateLibrarySequence,
} from './library';
export { evaluateCorridorMvp } from './corridor';
export { generateClassroomPuzzles } from './classroomPuzzles';
export {
  evaluateLaboratoryMvp,
  simulateLabLaser,
} from './laboratory';
