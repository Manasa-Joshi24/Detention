import type { LevelId } from '../types';
import {
  type ClassroomCompletionPayload,
  type LevelEvaluationResult,
  evaluateClassroomMvp,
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

export type LevelEvaluator = (
  payload: unknown,
) => { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown };

const MVP_EVALUATORS: Record<LevelId, LevelEvaluator> = {
  1: (payload) => evaluateClassroomMvp(payload as ClassroomCompletionPayload),
  2: (payload) => evaluateLibraryMvp(payload as LibraryCompletionPayload),
  3: (payload) => evaluateCorridorMvp(payload as CorridorCompletionPayload),
  4: (payload) => evaluateLaboratoryMvp(payload as LaboratoryCompletionPayload),
};

const ENGINE_REGISTRY: Record<string, Record<LevelId, LevelEvaluator>> = {
  '1.0.0-mvp': MVP_EVALUATORS,
};

export function evaluateLevelSubmission(
  gameVersion: string,
  levelId: LevelId,
  payload: unknown,
): { ok: true; result: LevelEvaluationResult } | { ok: false; message: string; details?: unknown } {
  const versionEvaluators = ENGINE_REGISTRY[gameVersion];
  if (!versionEvaluators) {
    return {
      ok: false,
      message: `Unsupported game version for score validation: ${gameVersion}`,
    };
  }
  return versionEvaluators[levelId](payload);
}

export {
  evaluateClassroomMvp,
  normalizeRiddleAnswer,
} from './classroom';
export {
  evaluateLibraryMvp,
  generateLibrarySequence,
} from './library';
export { evaluateCorridorMvp } from './corridor';
export {
  evaluateLaboratoryMvp,
  simulateLabLaser,
} from './laboratory';
