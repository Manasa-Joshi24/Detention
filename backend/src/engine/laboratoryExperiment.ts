export const LAB_EXPERIMENT_VERSION = '1.5.0-laboratory';
export const LAB_EVENT_LIMIT = 384;
export const labStages = ['circuit', 'chemistry', 'optics'] as const;
export type LabStage = typeof labStages[number];
export const essences = ['Violet', 'Blue', 'Golden', 'Green'] as const;
export const beamColors = ['red', 'blue', 'green'] as const;
export type BeamColor = typeof beamColors[number];

type Direction = 0 | 1 | 2 | 3;
const directions: Direction[] = [0, 1, 2, 3];
const steps = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const opposite = (direction: Direction) => ((direction + 2) % 4) as Direction;
const port = (direction: Direction) => 1 << direction;

function neighbor(cell: number, direction: Direction, size: number) {
  const [dr, dc] = steps[direction];
  const row = Math.floor(cell / size) + dr;
  const col = cell % size + dc;
  return row >= 0 && row < size && col >= 0 && col < size ? row * size + col : -1;
}

function toward(from: number, to: number, size: number): Direction {
  if (Math.floor(from / size) === Math.floor(to / size)) return to > from ? 1 : 3;
  return to > from ? 2 : 0;
}

function expandPath(vertices: readonly number[], size: number) {
  const path = [vertices[0]];
  for (let i = 1; i < vertices.length; i++) {
    let cell = vertices[i - 1];
    const direction = toward(cell, vertices[i], size);
    while (cell !== vertices[i]) {
      cell = neighbor(cell, direction, size);
      if (cell === -1) throw new Error('Laboratory route is not orthogonal');
      path.push(cell);
    }
  }
  return path;
}

function seededRandom(seed: string) {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  return (max: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) % max;
  };
}

export type CircuitKind = 'straight' | 'elbow' | 'junction' | 'cross' | 'source' | 'reactor' | 'switch' | 'blocked';
export interface CircuitTile {
  kind: CircuitKind;
  ports: number;
  fixed: boolean;
}

export interface Circuit {
  tiles: CircuitTile[];
  angles: number[];
  source: number;
  reactor: number;
  relay: number;
}

const circuitLoops = [
  [0, 5, 35, 30, 0], [0, 5, 23, 21, 33, 30, 0],
  [1, 4, 16, 17, 35, 30, 12, 13, 1], [0, 3, 15, 17, 35, 31, 19, 18, 0],
  [0, 5, 35, 32, 20, 18, 0], [2, 5, 35, 30, 12, 14, 2],
  [0, 5, 17, 15, 33, 30, 0], [0, 4, 16, 17, 35, 31, 19, 18, 0],
  [0, 3, 9, 11, 35, 30, 0], [2, 5, 35, 30, 18, 20, 2],
  [0, 5, 35, 32, 26, 24, 0], [0, 4, 10, 11, 35, 31, 25, 24, 0],
] as const;

function makeCircuit(variant: number, random: ReturnType<typeof seededRandom>): Circuit {
  const route = expandPath(circuitLoops[variant], 6).slice(0, -1);
  const shift = random(route.length);
  const source = route[shift];
  const relay = route[(shift + Math.floor(route.length / 3)) % route.length];
  const reactor = route[(shift + Math.floor(route.length * 2 / 3)) % route.length];
  let decoy = random(4);
  const decoys = [
    { kind: 'junction', ports: 11, fixed: false },
    { kind: 'cross', ports: 15, fixed: true },
    { kind: 'blocked', ports: 0, fixed: true },
    { kind: 'elbow', ports: 3, fixed: false },
  ] as const;
  const tiles = Array.from({ length: 36 }, (_, cell): CircuitTile => {
    const index = route.indexOf(cell);
    if (index === -1) return decoys[decoy++ % decoys.length];
    const ports = port(toward(cell, route[(index + 1) % route.length], 6))
      | port(toward(cell, route[(index + route.length - 1) % route.length], 6));
    if (cell === source) return { kind: 'source', ports, fixed: true };
    if (cell === reactor) return { kind: 'reactor', ports, fixed: true };
    if (cell === relay) return { kind: 'switch', ports, fixed: true };
    return ports === 5 || ports === 10
      ? { kind: 'straight', ports: 10, fixed: false }
      : { kind: 'elbow', ports: 6, fixed: false };
  });
  const angles = tiles.map(tile => tile.fixed ? 0 : random(4));
  // Keep a guaranteed break immediately beyond a source terminal.
  for (const direction of directions) {
    if (!(tiles[source].ports & port(direction))) continue;
    const next = neighbor(source, direction, 6);
    if (tiles[next].fixed) continue;
    while (rotatePorts(tiles[next].ports, angles[next]) & port(opposite(direction))) {
      angles[next] = (angles[next] + 1) % 4;
    }
    break;
  }
  return { tiles, angles, source, reactor, relay };
}

export function rotatePorts(ports: number, turns: number) {
  return ((ports << turns) | (ports >> (4 - turns))) & 15;
}

export function inspectCircuit(board: Circuit, angles: readonly number[]) {
  const masks = board.tiles.map((tile, index) => rotatePorts(tile.ports, tile.fixed ? 0 : angles[index] ?? 0));
  const live = new Set([board.source]);
  const gaps = new Set<number>();
  const connected: [number, Direction][] = [];
  let overload = false;
  for (const cell of live) {
    let connections = 0;
    for (const direction of directions) {
      if (!(masks[cell] & port(direction))) continue;
      const next = neighbor(cell, direction, 6);
      if (next < 0 || !(masks[next] & port(opposite(direction)))) {
        gaps.add(cell);
        continue;
      }
      live.add(next);
      connected.push([cell, direction]);
      connections++;
    }
    if (connections > 2) overload = true;
  }

  const short = overload || (!gaps.size && !live.has(board.reactor));
  const solved = !short && !gaps.size && live.has(board.reactor) && live.has(board.relay);
  return { live, gaps, connected, masks, short, solved };
}

/** Search both source terminals as a single simple loop through the load and relay. */
export function solveCircuit(board: Circuit): number[] | null {
  const angles = [...board.angles];
  const visited = new Set([board.source]);
  const departure = directions.find(direction => board.tiles[board.source].ports & port(direction))!;
  function search(cell: number, incoming: Direction): number[] | null {
    if (cell === board.source) return incoming !== departure && inspectCircuit(board, angles).solved ? [...angles] : null;
    const tile = board.tiles[cell];
    if (!tile || visited.has(cell)) return null;
    visited.add(cell);
    const choices = tile.fixed ? [0] : [0, 1, 2, 3];
    for (const angle of choices) {
      const mask = rotatePorts(tile.ports, angle);
      const ports = directions.filter(direction => mask & port(direction));
      if (ports.length !== 2 || !ports.includes(incoming)) continue;
      const outgoing = ports.find(direction => direction !== incoming)!;
      angles[cell] = angle;
      const solution = search(neighbor(cell, outgoing, 6), opposite(outgoing));
      if (solution) return solution;
    }
    visited.delete(cell);
    angles[cell] = board.angles[cell];
    return null;
  }
  return search(neighbor(board.source, departure, 6), opposite(departure));
}

export interface Recipe {
  total: number;
  ratio: number;
  difference: number;
  bound: number;
  mode: number;
  order: number[];
}

export function recipeClues(recipe: Recipe) {
  const [a, b, c, d] = recipe.order.map(index => essences[index]);
  return [
    `Prepare exactly ${recipe.total} mL.`,
    `${a} essence measures ${recipe.ratio} times as much as ${b}.`,
    `${c} essence measures ${recipe.difference} mL more than ${d}.`,
    recipe.mode === 0 ? `${c} and ${d} together measure ${recipe.bound} mL.`
      : recipe.mode === 1 ? `${d} measures ${recipe.bound} mL less than ${b}.`
      : `${d} measures ${recipe.bound} mL more than ${b}.`,
  ];
}

function makeRecipe(variant: number, random: ReturnType<typeof seededRandom>): Recipe {
  const ratio = 2 + (variant % 3);
  const mode = Math.floor(variant / 3) % 3;
  const b = 14 + random(10);
  const d = mode === 1 ? b - 3 - random(7) : b + 2 + random(7);
  const difference = 4 + random(14);
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { total: (ratio + 1) * b + 2 * d + difference, ratio, difference, mode, order,
    bound: mode === 0 ? 2 * d + difference : Math.abs(b - d) };
}

export function matchesRecipe(recipe: Recipe, quantities: readonly number[]) {
  if (quantities.length !== 4 || quantities.some(value => !Number.isInteger(value) || value < 0 || value > recipe.total)) return false;
  const [a, b, c, d] = recipe.order.map(index => quantities[index]);
  return a + b + c + d === recipe.total && a === recipe.ratio * b && c === d + recipe.difference
    && (recipe.mode === 0 ? c + d === recipe.bound : recipe.mode === 1 ? b - d === recipe.bound : d - b === recipe.bound);
}

export function solveRecipe(recipe: Recipe) {
  const solutions: number[][] = [];
  for (let b = 0; b <= recipe.total; b++) {
    const a = b * recipe.ratio;
    const d = (recipe.total - a - b - recipe.difference) / 2;
    const quantities: number[] = [];
    [a, b, d + recipe.difference, d].forEach((amount, i) => { quantities[recipe.order[i]] = amount; });
    if (matchesRecipe(recipe, quantities)) solutions.push(quantities);
  }
  return solutions;
}

interface Emitter { cell: number; direction: Direction; color: BeamColor }
interface Sensor { cell: number; color: BeamColor }
export interface OpticalMirror { cell: number; fixed: boolean; angle: number }
export interface Optics { emitters: Emitter[]; sensors: Sensor[]; mirrors: OpticalMirror[]; obstacles: number[]; angles: number[] }

const opticalRoutes = [
  [[11, 7, 21, 23, 16], [24, 38, 36, 29, 30], [1, 3, 17, 18, 39]],
  [[38, 31, 28, 42, 43], [9, 12, 40, 41, 48], [36, 8, 7, 0, 1]],
  [[10, 3, 2, 16, 19], [47, 44, 23, 25, 4], [0, 14, 15, 29, 33]],
  [[42, 46, 32, 29, 15], [37, 38, 24, 21, 0], [9, 13, 27, 26, 40]],
  [[23, 24, 17, 19, 47], [41, 38, 31, 34, 27], [15, 16, 2, 3, 10]],
  [[37, 36, 15, 14, 35], [11, 12, 19, 17, 38], [25, 32, 30, 2, 3]],
  [[42, 28, 30, 2, 1], [32, 33, 40, 41, 48], [19, 18, 11, 7, 0]],
  [[44, 23, 21, 42, 43], [36, 38, 31, 33, 26], [39, 41, 20, 18, 25]],
  [[6, 34, 31, 45, 42], [28, 29, 22, 21, 7], [11, 9, 37, 41, 48]],
  [[25, 18, 16, 37, 36], [44, 45, 31, 28, 42], [21, 22, 1, 2, 9]],
  [[21, 42, 44, 23, 27], [46, 32, 29, 1, 2], [10, 12, 40, 41, 34]],
  [[38, 17, 15, 36, 37], [27, 34, 30, 9, 8], [20, 18, 25, 21, 28]],
] as const;

const reflections: readonly Direction[][] = [[1, 0, 3, 2], [3, 2, 1, 0]];

function makeOptics(variant: number, random: ReturnType<typeof seededRandom>): Optics {
  const routes = opticalRoutes[variant];
  const shift = random(3);
  const color = (i: number) => beamColors[(i + shift) % 3];
  const emitters = routes.map(([cell, next], i) => ({ cell, direction: toward(cell, next, 7), color: color(i) }));
  const sensors = routes.map((route, i) => ({ cell: route[4], color: color(i) }));
  const fixed = random(9);
  const unchanged = (fixed + 1 + random(8)) % 9;
  const mirrors: OpticalMirror[] = routes.flatMap((route, lane) => route.slice(1, -1).map((cell, i) => {
    const incoming = toward(route[i], cell, 7);
    const outgoing = toward(cell, route[i + 2], 7);
    const solvedAngle = Number(reflections[0][incoming] !== outgoing);
    const id = lane * 3 + i;
    return { cell, fixed: id === fixed, angle: id === fixed || id === unchanged ? solvedAngle : 1 - solvedAngle };
  }));
  const used = new Set(routes.flatMap(route => expandPath(route, 7)));
  const free = Array.from({ length: 49 }, (_, cell) => cell).filter(cell => !used.has(cell));
  const takeCell = () => free.splice(random(free.length), 1)[0];
  for (let i = 0; i < 3; i++) mirrors.push({ cell: takeCell(), fixed: false, angle: random(2) });
  const obstacles = Array.from({ length: 5 }, takeCell);
  return { emitters, sensors, mirrors, obstacles, angles: mirrors.map(mirror => mirror.angle) };
}

export function traceOptics(board: Optics, angles: readonly number[]) {
  const mirrors = new Map(board.mirrors.map((mirror, i) => [mirror.cell, mirror.fixed ? mirror.angle : angles[i]]));
  const active = new Set<BeamColor>();
  const paths = board.emitters.map(emitter => {
    let cell = emitter.cell;
    let direction = emitter.direction;
    const points = [[cell % 7 + 0.5, Math.floor(cell / 7) + 0.5]];
    const seen = new Set<number>();
    let reason: 'boundary' | 'loop' | 'obstacle' | 'sensor' | 'wrong sensor';
    while (true) {
      const ray = cell * 4 + direction;
      if (seen.has(ray)) { reason = 'loop'; break; }
      seen.add(ray);
      const next = neighbor(cell, direction, 7);
      if (next === -1) {
        const [row, col] = steps[direction];
        points.push([points.at(-1)![0] + col * 0.5, points.at(-1)![1] + row * 0.5]);
        reason = 'boundary';
        break;
      }
      cell = next;
      points.push([cell % 7 + 0.5, Math.floor(cell / 7) + 0.5]);
      if (board.obstacles.includes(cell) || board.emitters.some(source => source.cell === cell)) {
        reason = 'obstacle'; break;
      }
      const sensor = board.sensors.find(target => target.cell === cell);
      if (sensor) {
        reason = sensor.color === emitter.color ? 'sensor' : 'wrong sensor';
        if (reason === 'sensor') active.add(sensor.color);
        break;
      }
      const mirror = mirrors.get(cell);
      if (mirror !== undefined) direction = reflections[mirror][direction];
    }
    return { color: emitter.color, points, reason };
  });
  return { paths, active, solved: active.size === beamColors.length };
}

export function solveOptics(board: Optics) {
  const movable = board.mirrors.flatMap((mirror, index) => mirror.fixed ? [] : [index]);
  let best: number[] | null = null;
  let minimum = Infinity;
  for (let bits = 0; bits < 2 ** movable.length; bits++) {
    const angles = [...board.angles];
    let flips = 0;
    movable.forEach((index, bit) => { if ((bits >> bit) & 1) { angles[index] ^= 1; flips++; } });
    if (flips < minimum && traceOptics(board, angles).solved) { minimum = flips; best = angles; }
  }
  return { angles: best, minimum };
}

export const LAB_VARIANTS = circuitLoops.length;

export function createLabBankEntry(circuit: number, chemistry: number, optics: number, seed: string) {
  return {
    circuit: makeCircuit(circuit, seededRandom(`circuit:${seed}`)),
    chemistry: makeRecipe(chemistry, seededRandom(`chemistry:${seed}`)),
    optics: makeOptics(optics, seededRandom(`optics:${seed}`)),
  };
}

export function createLabExperiment(seed: string) {
  const random = seededRandom(`laboratory:${seed}`);
  return createLabBankEntry(random(LAB_VARIANTS), random(LAB_VARIANTS), random(LAB_VARIANTS), seed);
}

export type LabExperiment = ReturnType<typeof createLabExperiment>;
export type LabEvent =
  | { type: 'hint' }
  | { type: 'circuit'; angles: number[] }
  | { type: 'chemistry'; quantities: number[] }
  | { type: 'optics'; angles: number[] };

export const labHints: Record<LabStage, readonly string[]> = {
  circuit: [
    'The source has two terminals. Follow one lead through the relay and the reactor, then return to the other terminal.',
    'Work outward from the fixed brass terminals. Keep every powered port paired. A junction that joins three live wires overloads the circuit.',
  ],
  chemistry: [
    'Pick the smaller amount in the ratio as your variable. Write the larger amount as a multiple of it.',
    'Use the last clue and the difference clue to replace the other two amounts. Then use the total to find the remaining variable.',
  ],
  optics: [
    'Follow one colour at a time. Trace backward from its sensor to see which approach directions avoid obstacles.',
    'A diagonal swaps horizontal travel for vertical travel. Two beams can share an empty square without affecting each other.',
  ],
};

export interface LabProgress {
  stage: number;
  mistakes: number;
  hints: number[];
  feedback: 'idle' | 'wrong' | 'solved' | 'hint';
}

export function replayLabExperiment(puzzle: LabExperiment, events: readonly LabEvent[]): LabProgress | null {
  const state: LabProgress = { stage: 0, mistakes: 0, hints: [0, 0, 0], feedback: 'idle' };
  if (events.length > LAB_EVENT_LIMIT) return null;
  for (const event of events) {
    const stage: LabStage | undefined = labStages[state.stage];
    if (!stage) return null;
    if (event.type === 'hint') {
      if (state.hints[state.stage] >= labHints[stage].length) return null;
      state.hints[state.stage]++;
      state.feedback = 'hint';
      continue;
    }
    if (event.type !== stage) return null;
    let solved = false;
    if (event.type === 'circuit') {
      if (!validAngles(event.angles, 36, 3) || puzzle.circuit.tiles.some((tile, index) => tile.fixed && event.angles[index] !== 0)) return null;
      solved = inspectCircuit(puzzle.circuit, event.angles).solved;
    } else if (event.type === 'chemistry') {
      if (event.quantities.length !== 4 || event.quantities.some(amount => !Number.isInteger(amount) || amount < 0 || amount > puzzle.chemistry.total)) return null;
      solved = matchesRecipe(puzzle.chemistry, event.quantities);
    } else {
      if (!validAngles(event.angles, puzzle.optics.mirrors.length, 1)
        || puzzle.optics.mirrors.some((mirror, index) => mirror.fixed && mirror.angle !== event.angles[index])) return null;
      solved = traceOptics(puzzle.optics, event.angles).solved;
    }
    if (solved) state.stage++;
    else state.mistakes++;
    state.feedback = solved ? 'solved' : 'wrong';
  }
  return state;
}

function validAngles(angles: readonly number[], count: number, max: number) {
  return angles.length === count && angles.every(angle => Number.isInteger(angle) && angle >= 0 && angle <= max);
}

export const labPenalties = (state: LabProgress) => 5 * (state.mistakes + state.hints.reduce((a, b) => a + b, 0));
export const labScore = (state: LabProgress) => Math.max(0, 100 - labPenalties(state));
