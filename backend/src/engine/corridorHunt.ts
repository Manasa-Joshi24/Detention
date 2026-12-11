export const CORRIDOR_HUNT_VERSION = '1.4.0-corridor';
export const HUNT_SIZE = 11;
export const HUNT_TICK_MS = 140;
export const HUNT_MAX_TICKS = 90_000;
export const HUNT_MAX_RUNS = 9_000;
export const HUNT_ENERGY = 24;
export const HUNT_BATTERY = 80;

export const directions = ['up', 'right', 'down', 'left'] as const;
export type HuntDirection = typeof directions[number];
export const movementModes = ['walk', 'run', 'sneak'] as const;
export type HuntMode = typeof movementModes[number];
export const huntCommands = ['idle', 'interact', 'light', 'hint', ...movementModes.flatMap(
  mode => directions.map(direction => `${mode}-${direction}` as const),
)] as const;
export type HuntCommand = typeof huntCommands[number];
export type HuntRun = [ticks: number, command: number];
type Mood = 'patrol' | 'suspicious' | 'chase' | 'search';
type Signal = 'glass' | 'curse' | 'wall' | 'warning' | 'hide' | 'unhide' | 'key' | 'capture' | 'hint' | 'locked' | 'exit';

export interface HuntMaze {
  id: number;
  floor: readonly number[];
  shifts: readonly [number, number];
  start: number;
  key: number;
  exit: number;
  lockers: readonly number[];
  glass: readonly number[];
  curses: readonly number[];
  patrol: readonly number[];
}

const cells = Array.from({ length: HUNT_SIZE * HUNT_SIZE }, (_, i) => i);
export const huntRow = (cell: number) => Math.floor(cell / HUNT_SIZE);
export const huntCol = (cell: number) => cell % HUNT_SIZE;
export const huntDistance = (a: number, b: number) =>
  Math.abs(huntRow(a) - huntRow(b)) + Math.abs(huntCol(a) - huntCol(b));

const offsets: Record<HuntDirection, readonly [number, number]> = {
  up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1],
};
const floorSets = new WeakMap<HuntMaze, Set<number>>();

export function huntNeighbor(cell: number, direction: HuntDirection, distance = 1): number {
  const [row, col] = offsets[direction];
  const y = huntRow(cell) + row * distance;
  const x = huntCol(cell) + col * distance;
  return y >= 0 && x >= 0 && y < HUNT_SIZE && x < HUNT_SIZE ? y * HUNT_SIZE + x : -1;
}

function rngFor(seed: string) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

export function huntWalkable(maze: HuntMaze, phase: 0 | 1, cell: number): boolean {
  let floor = floorSets.get(maze);
  if (!floor) {
    floor = new Set(maze.floor);
    floorSets.set(maze, floor);
  }
  return cell === maze.shifts[phase] || floor.has(cell);
}

export function huntPath(maze: HuntMaze, phase: 0 | 1, from: number, to: number): number[] {
  if (!huntWalkable(maze, phase, from) || !huntWalkable(maze, phase, to)) return [];
  const parents = new Map<number, number>([[from, -1]]);
  const queue = [from];
  for (let i = 0; i < queue.length && !parents.has(to); i++) {
    for (const direction of directions) {
      const next = huntNeighbor(queue[i], direction);
      if (!parents.has(next) && huntWalkable(maze, phase, next)) {
        parents.set(next, queue[i]);
        queue.push(next);
      }
    }
  }
  if (!parents.has(to)) return [];
  const path = [];
  for (let cell = to; cell !== -1; cell = parents.get(cell)!) path.push(cell);
  return path.reverse();
}

const rooms = cells.filter(cell => huntRow(cell) % 2 === 1 && huntCol(cell) % 2 === 1);

function mazeGeometry(index: number) {
  const random = rngFor(`oakridge-corridor-layout:${index}`);
  const floor = new Set([rooms[Math.floor(random() * rooms.length)]]);
  const route = Array.from(floor);
  while (route.length) {
    const here = route[route.length - 1];
    const [direction] = shuffle(directions, random).filter(dir => {
      const next = huntNeighbor(here, dir, 2);
      return rooms.includes(next) && !floor.has(next);
    });
    if (direction) {
      floor.add(huntNeighbor(here, direction));
      const next = huntNeighbor(here, direction, 2);
      floor.add(next);
      route.push(next);
    } else route.pop();
  }
  const gaps = shuffle(
    cells.filter(cell => !floor.has(cell) && (
      (rooms.includes(huntNeighbor(cell, 'left')) && rooms.includes(huntNeighbor(cell, 'right')))
      || (rooms.includes(huntNeighbor(cell, 'up')) && rooms.includes(huntNeighbor(cell, 'down')))
    )), random,
  );
  gaps.slice(2, 7).forEach(cell => floor.add(cell));
  // Both shutters are optional shortcuts. The original spanning passages always stay open.
  return { id: index, floor: Array.from(floor), shifts: [gaps[0], gaps[1]] as const };
}

export const huntGeometries = Array.from({ length: 12 }, (_, index) => mazeGeometry(index));

export function createHuntMaze(seed: string, index?: number): HuntMaze {
  const random = rngFor(seed + ':corridor-hunt/v1');
  const id = index ?? Math.floor(random() * huntGeometries.length);
  const geometry = huntGeometries[id];
  const ordered = shuffle(rooms, random);
  const start = ordered[0];
  const partial: HuntMaze = { ...geometry, start, exit: start, key: start, patrol: [], lockers: [], glass: [], curses: [] };
  const distances = new Map<number, Map<number, number>>();
  const distance = (origin: number, destination: number) => {
    let lengths = distances.get(origin);
    if (!lengths) {
      lengths = new Map([[origin, 1]]);
      const queue = [origin];
      for (let i = 0; i < queue.length; i++) {
        for (const direction of directions) {
          const next = huntNeighbor(queue[i], direction);
          if (!lengths.has(next) && huntWalkable(partial, 0, next)) {
            lengths.set(next, lengths.get(queue[i])! + 1);
            queue.push(next);
          }
        }
      }
      distances.set(origin, lengths);
    }
    return lengths.get(destination) ?? 0;
  };
  const far = (origin: number, options: number[]) => [...options].sort((a, b) => distance(origin, b) - distance(origin, a));
  const key = far(start, ordered.slice(1))[Math.floor(random() * 3)];
  const exit = far(key, ordered.filter(cell => cell !== key && distance(start, cell) > 6))[Math.floor(random() * 3)];
  const useful = ordered.filter(cell => cell !== start && cell !== key && cell !== exit);
  const patrol = far(start, useful).slice(0, 3).concat(useful.slice(0, 3)).filter((cell, i, list) => list.indexOf(cell) === i);
  const lockers = useful.slice(3, 9);
  const hazardSites = shuffle(geometry.floor.filter(cell => !rooms.includes(cell) && huntDistance(cell, start) > 2), random);
  return { ...partial, key, exit, patrol, lockers, glass: hazardSites.slice(0, 5), curses: hazardSites.slice(5, 8) };
}

export interface HuntState {
  tick: number;
  player: number;
  facing: HuntDirection;
  mode: HuntMode;
  moveAt: number;
  rested: number;
  energy: number;
  noise: number;
  soundCell: number;
  flashlight: boolean;
  battery: number;
  hidden: boolean;
  witnessed: boolean;
  key: boolean;
  monster: number;
  monsterFacing: HuntDirection;
  mood: Mood;
  patrolIndex: number;
  target: number;
  monsterAt: number;
  attentionUntil: number;
  phase: 0 | 1;
  shiftAt: number;
  guardUntil: number;
  captureAt: number;
  traps: number;
  captures: number;
  hintedBefore: boolean;
  hintedAfter: boolean;
  escaped: boolean;
  signal: Signal | null;
  seen: readonly number[];
}

export function createHuntState(maze: HuntMaze): HuntState {
  return {
    tick: 0, player: maze.start, facing: 'down', mode: 'walk', moveAt: 0, rested: 0,
    energy: HUNT_ENERGY, noise: 0, soundCell: maze.start, flashlight: false, battery: HUNT_BATTERY,
    hidden: false, witnessed: false, key: false,
    monster: maze.patrol[0], monsterFacing: 'down', mood: 'patrol', patrolIndex: 1,
    target: maze.patrol[1], monsterAt: 4, attentionUntil: 0,
    phase: 0, shiftAt: 86, guardUntil: 19, captureAt: 0, traps: 0, captures: 0,
    hintedBefore: false, hintedAfter: false, escaped: false, signal: null,
    seen: huntVisible(maze, 0, maze.start, 3),
  };
}

export function huntVisible(maze: HuntMaze, phase: 0 | 1, player: number, radius: number): number[] {
  const visible = new Set([player]);
  let frontier = [player];
  for (let length = 0; length < radius && frontier.length; length++) {
    const next: number[] = [];
    for (const cell of frontier) {
      for (const direction of directions) {
        const neighbor = huntNeighbor(cell, direction);
        if (neighbor < 0 || visible.has(neighbor)) continue;
        visible.add(neighbor);
        if (huntWalkable(maze, phase, neighbor)) next.push(neighbor);
      }
    }
    frontier = next;
  }
  return Array.from(visible);
}

export const huntVisibilityRadius = (state: HuntState) =>
  (state.flashlight ? 5 : 3) - (state.tick % 37 > 32 ? 1 : 0);
export const huntWarning = (state: HuntState) => state.shiftAt - state.tick <= 12;

const speeds: Record<HuntMode, number> = { run: 2, walk: 4, sneak: 6 };
const noise: Record<HuntMode, number> = { run: 5, walk: 2, sneak: 0 };
const energy: Record<HuntMode, number> = { run: 3, walk: 1, sneak: 0 };
const interactions = ['interact', 'light', 'hint'] as const;

export function hasHuntSight(maze: HuntMaze, phase: 0 | 1, from: number, to: number, range: number): boolean {
  if (huntDistance(from, to) > range) return false;
  if (from === to) return true;
  const direction = directions.find(dir => huntNeighbor(from, dir, huntDistance(from, to)) === to);
  if (!direction) return false;
  for (let cell = huntNeighbor(from, direction); cell !== to; cell = huntNeighbor(cell, direction)) {
    if (!huntWalkable(maze, phase, cell)) return false;
  }
  return true;
}

function playInput(maze: HuntMaze, state: HuntState, command: HuntCommand) {
  if (command === 'light') {
    state.flashlight = !state.flashlight && state.battery > 0;
  } else if (command === 'hint') {
    if (state.key ? !state.hintedAfter : !state.hintedBefore) {
      if (state.key) state.hintedAfter = true;
      else state.hintedBefore = true;
      state.signal = 'hint';
    }
  } else if (command === 'interact') {
    if (state.hidden) {
      state.hidden = false;
      state.witnessed = false;
      state.signal = 'unhide';
    } else if (!state.key && state.player === maze.key) {
      state.key = true;
      state.signal = 'key';
      state.soundCell = state.player;
      state.noise = Math.max(state.noise, 8);
    } else if (state.player === maze.exit) {
      state.escaped = state.key;
      state.signal = state.key ? 'exit' : 'locked';
    } else if (maze.lockers.includes(state.player)) {
      state.witnessed = state.tick >= state.guardUntil && hasHuntSight(maze, state.phase, state.monster, state.player, 4);
      state.hidden = true;
      state.signal = 'hide';
    }
  }
}

function movePlayer(maze: HuntMaze, state: HuntState, command: HuntCommand): boolean {
  if (command === 'idle' || interactions.some(action => action === command) || state.hidden || state.tick < state.moveAt) return false;
  const [requested, direction] = command.split('-') as [HuntMode, HuntDirection];
  const mode = requested === 'run' && state.energy < 3 ? 'walk' : requested;
  state.mode = mode;
  state.facing = direction;
  const next = huntNeighbor(state.player, direction);
  if (!huntWalkable(maze, state.phase, next)) return false;
  state.player = next;
  state.moveAt = state.tick + speeds[mode];
  state.energy = Math.max(0, state.energy - energy[mode]);
  state.soundCell = next;
  state.noise = Math.min(12, state.noise + noise[mode]);
  if (maze.glass.includes(next)) {
    state.noise = Math.min(12, state.noise + 6);
    state.signal = 'glass';
  } else if (maze.curses.includes(next)) {
    state.traps++;
    state.signal = 'curse';
  }
  return true;
}

function updateMonster(maze: HuntMaze, state: HuntState) {
  const protectedPlayer = state.tick < state.guardUntil;
  const vision = (state.mode === 'sneak' ? 2 : state.mode === 'run' ? 5 : 3)
    + (state.flashlight ? 2 : 0) + (state.key ? 1 : 0);
  const sees = !protectedPlayer && (state.hidden ? state.witnessed
    : hasHuntSight(maze, state.phase, state.monster, state.player, vision));
  const radius = Math.min(7, state.noise + (state.key && state.noise > 1 ? 1 : 0));
  const hears = !protectedPlayer && radius > 1 && huntDistance(state.monster, state.soundCell) <= radius
    && huntPath(maze, state.phase, state.monster, state.soundCell).length <= radius + 2;
  if (sees) {
    state.mood = 'chase';
    state.target = state.player;
    state.attentionUntil = state.tick + 9;
  } else if (state.mood === 'chase' && state.tick >= state.attentionUntil) {
    state.mood = 'search';
    state.attentionUntil = state.tick + 18;
  } else if (hears && state.mood !== 'chase') {
    state.mood = 'suspicious';
    state.target = state.soundCell;
    state.attentionUntil = state.tick + 22;
  } else if (state.mood === 'suspicious' && (state.target === state.monster || state.tick >= state.attentionUntil)) {
    state.mood = 'search';
    state.attentionUntil = state.tick + 13;
  } else if (state.mood === 'search' && state.tick >= state.attentionUntil) {
    state.mood = 'patrol';
  }
  if (state.mood === 'patrol') {
    if (state.monster === maze.patrol[state.patrolIndex]) state.patrolIndex = (state.patrolIndex + 1) % maze.patrol.length;
    state.target = maze.patrol[state.patrolIndex];
  }
  if (!huntWalkable(maze, state.phase, state.target)) state.target = maze.patrol[state.patrolIndex];
  if (state.tick < state.monsterAt) return;
  const chase = state.mood === 'chase';
  state.monsterAt = state.tick + (chase ? (state.key ? 3 : 4) : state.key ? 5 : 6);
  const next = huntPath(maze, state.phase, state.monster, state.target)[1];
  if (next !== undefined) {
    state.monsterFacing = directions.find(dir => huntNeighbor(state.monster, dir) === next)!;
    state.monster = next;
  }
}

function caught(maze: HuntMaze, state: HuntState) {
  if (state.captureAt || state.tick < state.guardUntil) return false;
  const distance = huntDistance(state.monster, state.player);
  if (distance > 1 || !huntWalkable(maze, state.phase, state.monster)
    || !huntWalkable(maze, state.phase, state.player)) return false;
  if (state.hidden && (distance !== 0 || !state.witnessed)) return false;
  state.captures++;
  state.captureAt = state.tick + 7;
  state.flashlight = false;
  state.signal = 'capture';
  state.target = state.player;
  state.attentionUntil = state.captureAt + 13;
  state.mood = 'search';
  return true;
}

export function stepHunt(maze: HuntMaze, previous: HuntState, command: HuntCommand): HuntState {
  if (previous.escaped) return previous;
  const state = { ...previous, tick: previous.tick + 1, signal: null } as HuntState;
  if (state.captureAt) {
    if (state.tick < state.captureAt) return state;
    Object.assign(state, {
      captureAt: 0, player: maze.start, hidden: false, witnessed: false, guardUntil: state.tick + 29,
      moveAt: state.tick + 1, energy: HUNT_ENERGY, noise: 0, rested: 0, mode: 'walk',
    });
    return state;
  }

  if (state.tick === state.shiftAt - 12) state.signal = 'warning';
  if (state.tick >= state.shiftAt && ![state.player, state.monster].includes(maze.shifts[state.phase])) {
    state.phase = state.phase === 0 ? 1 : 0;
    state.shiftAt = state.tick + (state.key ? 72 : 94);
    state.signal = 'wall';
  }
  if (state.tick % 4 === 0) state.noise = Math.max(0, state.noise - 1);
  if (state.flashlight && state.tick % 5 === 0) {
    state.battery--;
    if (!state.battery) state.flashlight = false;
  }

  playInput(maze, state, command);
  if (state.escaped) return state;
  const moving = movePlayer(maze, state, command);
  if (moving) state.rested = 0;
  else if (state.hidden || command === 'idle' || state.tick >= state.moveAt) {
    state.rested++;
    if (state.rested > (state.hidden ? 2 : 5) && state.rested % (state.hidden ? 3 : 4) === 0) {
      state.energy = Math.min(HUNT_ENERGY, state.energy + 1);
    }
    if (state.rested > 5 && !state.hidden) state.mode = 'walk';
  }
  if (!caught(maze, state)) {
    updateMonster(maze, state);
    caught(maze, state);
  }

  const visible = huntVisible(maze, state.phase, state.player, huntVisibilityRadius(state));
  if (visible.some(cell => !state.seen.includes(cell))) state.seen = Array.from(new Set([...state.seen, ...visible]));
  return state;
}

export function huntScore(state: HuntState) {
  return Math.max(0, 100 - huntPenalties(state));
}

export function huntPenalties(state: HuntState) {
  return state.traps * 5 + state.captures * 10 + (Number(state.hintedBefore) + Number(state.hintedAfter)) * 5;
}

export function appendHuntRun(runs: readonly HuntRun[], command: HuntCommand): HuntRun[] {
  const code = huntCommands.indexOf(command);
  const last = runs[runs.length - 1];
  return last?.[1] === code && !interactions.some(action => action === command)
    ? [...runs.slice(0, -1), [last[0] + 1, code]]
    : [...runs, [1, code]];
}

export function replayHunt(maze: HuntMaze, runs: readonly HuntRun[], { stopAtExit = false } = {}): HuntState | null {
  if (runs.length > HUNT_MAX_RUNS) return null;
  let state = createHuntState(maze);
  for (const run of runs) {
    if (!Array.isArray(run) || run.length !== 2) return null;
    const [ticks, code] = run;
    const command = huntCommands[code];
    if (!command || !Number.isInteger(ticks) || ticks < 1 || state.tick + ticks > HUNT_MAX_TICKS
      || (ticks > 1 && interactions.some(action => action === command))) return null;
    for (let i = 0; i < ticks; i++) {
      if (state.escaped) return stopAtExit ? state : null;
      state = stepHunt(maze, state, command);
    }
  }
  return state;
}
