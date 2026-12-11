export * from '../../../backend/src/engine/laboratoryExperiment';
import {
  createLabExperiment, LAB_EVENT_LIMIT, labStages, replayLabExperiment, solveRecipe,
  type LabEvent, type LabExperiment, type Recipe,
} from '../../../backend/src/engine/laboratoryExperiment';

export type PotionLayer = { index: number; amount: number };

export interface LabExperimentSave {
  seed: string;
  startedAt: number;
  completedAt: number | null;
  circuit: number[];
  quantities: number[];
  potionLayers?: PotionLayer[];
  optics: number[];
  events: LabEvent[];
}

export type ExperimentAction =
  | { type: 'rotate-circuit'; index: number }
  | { type: 'measure'; index: number; quantity: number }
  | { type: 'reset-mixture' }
  | { type: 'rotate-mirror'; index: number }
  | { type: 'test' | 'hint' };

let cached: { seed: string; puzzle: LabExperiment } | undefined;
export function experimentFor(seed: string) {
  if (cached?.seed !== seed) cached = { seed, puzzle: createLabExperiment(seed) };
  return cached.puzzle;
}

export function createLabExperimentSave(seed: string, now: number): LabExperimentSave {
  const puzzle = experimentFor(seed);
  return {
    seed, startedAt: now, completedAt: null, events: [],
    circuit: [...puzzle.circuit.angles], quantities: [0, 0, 0, 0], optics: [...puzzle.optics.angles],
  };
}

export function potionCapacity(recipe: Recipe) {
  return Math.max(100, ...solveRecipe(recipe).flat());
}

export function measuredPotionLayers(quantities: readonly number[], layers?: PotionLayer[]) {
  return layers ?? quantities.flatMap((amount, index) => amount > 0 ? [{ index, amount }] : []);
}

export function applyExperimentAction(save: LabExperimentSave, action: ExperimentAction, now: number) {
  const puzzle = experimentFor(save.seed);
  const progress = replayLabExperiment(puzzle, save.events);
  if (!progress) return null;
  const stage = labStages[progress.stage];
  if (!stage) return null;

  switch (action.type) {
    case 'rotate-circuit': {
      const tile = puzzle.circuit.tiles[action.index];
      if (stage !== 'circuit' || !tile || tile.fixed) return null;
      const circuit = [...save.circuit];
      circuit[action.index] = (circuit[action.index] + 1) % 4;
      return { save: { ...save, circuit }, solved: false };
    }
    case 'measure': {
      if (stage !== 'chemistry' || !Number.isInteger(action.index) || action.index < 0 || action.index >= 4
        || !Number.isInteger(action.quantity) || action.quantity < 0 || action.quantity > puzzle.chemistry.total) return null;
      const delta = action.quantity - save.quantities[action.index];
      const total = save.quantities.reduce((sum, amount) => sum + amount, 0);
      if (delta > 0 && (total + delta > puzzle.chemistry.total || action.quantity > potionCapacity(puzzle.chemistry))) return null;

      const quantities = [...save.quantities];
      quantities[action.index] = action.quantity;
      const layers = [...measuredPotionLayers(save.quantities, save.potionLayers)];
      if (delta > 0) {
        layers.push({ index: action.index, amount: delta });
      } else {
        let toRemove = -delta;
        for (let i = layers.length - 1; i >= 0 && toRemove > 0; i--) {
          const layer = layers[i];
          if (layer.index !== action.index) continue;
          const removed = Math.min(toRemove, layer.amount);
          toRemove -= removed;
          if (removed === layer.amount) layers.splice(i, 1);
          else layers[i] = { ...layer, amount: layer.amount - removed };
        }
      }
      return { save: { ...save, quantities, potionLayers: layers }, solved: false };
    }
    case 'reset-mixture':
      if (stage !== 'chemistry') return null;
      return { save: { ...save, quantities: [0, 0, 0, 0], potionLayers: [] }, solved: false };
    case 'rotate-mirror': {
      const mirror = puzzle.optics.mirrors[action.index];
      if (stage !== 'optics' || !mirror || mirror.fixed) return null;
      const optics = [...save.optics];
      optics[action.index] = 1 - optics[action.index];
      return { save: { ...save, optics }, solved: false };
    }
  }

  const submissions: Record<typeof labStages[number], LabEvent> = {
    circuit: { type: 'circuit', angles: save.circuit },
    chemistry: { type: 'chemistry', quantities: save.quantities },
    optics: { type: 'optics', angles: save.optics },
  };
  const event: LabEvent = action.type === 'hint' ? { type: 'hint' } : submissions[stage];
  const events = [...save.events, event];
  const next = replayLabExperiment(puzzle, events);
  // Reserve enough log entries to finish every remaining experiment.
  if (!next || events.length + labStages.length - next.stage > LAB_EVENT_LIMIT) return null;
  return {
    save: { ...save, events, completedAt: next.stage === labStages.length ? now : null },
    solved: next.stage > progress.stage,
  };
}
