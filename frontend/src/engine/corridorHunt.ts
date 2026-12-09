// Keep gameplay replay identical between Next.js and the server validator.
export * from '../../../backend/src/engine/corridorHunt';
import { createHuntMaze, type HuntMaze, type HuntRun, type HuntState } from '../../../backend/src/engine/corridorHunt';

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
