export * from '../../../backend/src/engine/laboratoryExperiment';
import { createLabExperiment, type LabEvent, type LabExperiment } from '../../../backend/src/engine/laboratoryExperiment';

export interface LabExperimentSave {
  seed: string;
  startedAt: number;
  completedAt: number | null;
  circuit: number[];
  quantities: number[];
  optics: number[];
  events: LabEvent[];
  extraMistakes: number;
}

export type ExperimentAction =
  | { type: 'rotate-circuit'; index: number }
  | { type: 'measure'; index: number; quantity: number }
  | { type: 'rotate-mirror'; index: number }
  | { type: 'test' | 'hint' };

let cached: { seed: string; puzzle: LabExperiment } | undefined;
export function experimentFor(seed: string) {
  if (cached?.seed !== seed) cached = { seed, puzzle: createLabExperiment(seed) };
  return cached.puzzle;
}
