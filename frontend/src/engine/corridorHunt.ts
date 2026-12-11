// Keep gameplay replay identical between Next.js and the server validator.
export * from '../../../backend/src/engine/corridorHunt';
import { CORRIDOR_HUNT_VERSION, createHuntMaze, replayHunt, type HuntMaze, type HuntRun, type HuntState } from '../../../backend/src/engine/corridorHunt';
import { LAB_EXPERIMENT_VERSION } from './laboratoryExperiment';

export function usesCorridorHunt(version: string) {
  return version === CORRIDOR_HUNT_VERSION || version === LAB_EXPERIMENT_VERSION;
}

export interface CorridorHuntSave {
  snapshot: HuntState | null;
  runs: HuntRun[];
  rulesVersion?: number;
}

export const huntRulesVersion = 2;
export const emptyCorridorHunt: CorridorHuntSave = { snapshot: null, runs: [] };

export function restoreCorridorHunt(save: CorridorHuntSave | undefined, seed: string | undefined): CorridorHuntSave {
  if (!save) return emptyCorridorHunt;
  if (!seed || !save.snapshot || save.rulesVersion === huntRulesVersion) return save;

  // Resume from the same input history the server will validate.
  if (!Array.isArray(save.runs)) return emptyCorridorHunt;
  const snapshot = replayHunt(corridorMazeFor(seed), save.runs, { stopAtExit: true });
  if (!snapshot) return emptyCorridorHunt;
  const runs: HuntRun[] = [];
  let remaining = snapshot.tick;
  for (const [ticks, command] of save.runs) {
    if (remaining === 0) break;
    const count = Math.min(ticks, remaining);
    runs.push([count, command]);
    remaining -= count;
  }
  return { snapshot, runs, rulesVersion: huntRulesVersion };
}

let cached: { seed: string; maze: HuntMaze } | undefined;

export function corridorMazeFor(seed: string): HuntMaze {
  if (cached?.seed !== seed) cached = { seed, maze: createHuntMaze(seed) };
  return cached.maze;
}
