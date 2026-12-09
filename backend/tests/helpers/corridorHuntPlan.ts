import {
  appendHuntRun, createHuntState, directions, huntDistance, huntNeighbor, huntPath, huntScore,
  stepHunt, type HuntCommand, type HuntMaze, type HuntRun, type HuntState,
} from '../../src/engine/corridorHunt';

export function planHunt(maze: HuntMaze, initial = createHuntState(maze)) {
  let best: { commands: HuntCommand[]; runs: HuntRun[]; state: HuntState } | undefined;

  for (let strategy = 0; strategy < 30; strategy++) {
    let state = initial;
    const commands: HuntCommand[] = [];
    for (let step = 0; step < 1400 && !state.escaped; step++) {
      const goal = state.key ? maze.exit : maze.key;
      let command: HuntCommand = 'idle';
      if (!state.captureAt && state.tick + 1 >= state.moveAt) {
        if (state.hidden || state.player === goal) command = 'interact';
        else {
          const threat = huntDistance(state.monster, state.player);
          const avoid = new Set(strategy % 3 === 0 ? maze.curses : []);
          if (strategy % 5 !== 0 && threat < 5) avoid.add(state.monster);
          if (strategy % 7 === 0 && state.tick % 61 < 9) avoid.add(state.target);
          const detour = { ...maze, floor: maze.floor.filter(cell => !avoid.has(cell) || cell === state.player || cell === goal) };
          const stepTo = huntPath(detour, state.phase, state.player, goal)[1] ?? huntPath(maze, state.phase, state.player, goal)[1];
          const direction = directions.find(item => huntNeighbor(state.player, item) === stepTo);
          const movement = (strategy + state.captures) % 5;
          const mode = movement < 2 ? 'run' : movement === 2 ? 'walk' : threat < 4 ? 'run' : 'sneak';
          if (direction && !(strategy % 4 === 1 && state.tick % 26 < 3)) command = `${mode}-${direction}`;
        }
      }
      state = stepHunt(maze, state, command);
      commands.push(command);
    }
    if (!state.escaped) continue;
    const candidate = { commands, runs: commands.reduce<HuntRun[]>(appendHuntRun, []), state };
    if (!best || huntScore(state) > huntScore(best.state) ||
      (huntScore(state) === huntScore(best.state) && commands.length < best.commands.length)) best = candidate;
    if (huntScore(state) >= 90 && strategy >= 4) break;
  }
  if (!best) throw new Error('Could not generate a complete test playthrough for Corridor ' + maze.id);
  return best;
}
