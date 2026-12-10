// Keep gameplay replay identical between Next.js and the server validator.
export * from '../../../backend/src/engine/corridorHunt';
import { CORRIDOR_HUNT_VERSION, createHuntMaze, type HuntMaze, type HuntRun, type HuntState } from '../../../backend/src/engine/corridorHunt';
import { LAB_EXPERIMENT_VERSION } from './laboratoryExperiment';

export function usesCorridorHunt(version: string) {
  return version === CORRIDOR_HUNT_VERSION || version === LAB_EXPERIMENT_VERSION;
}

export interface CorridorHuntSave {
  snapshot: HuntState | null;
  runs: HuntRun[];
}

export const emptyCorridorHunt: CorridorHuntSave = { snapshot: null, runs: [] };

let cached: { seed: string; maze: HuntMaze } | undefined;

export function corridorMazeFor(seed: string): HuntMaze {
  if (cached?.seed !== seed) cached = { seed, maze: createHuntMaze(seed) };
  return cached.maze;
}
