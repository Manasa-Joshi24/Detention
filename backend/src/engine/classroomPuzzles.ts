export interface GeneratedClassroomPuzzles {
  seed: string;
  quadratic: { id: number; equation: string; smallerRoot: number; greaterRoot: number; solution: string };
  cipher: { id: number; ciphertext: string; plaintext: string; numberWord: number; shift: number };
  clock: { id: number; hour: number; minute: number; smallerAngle: number; digit: number };
  sequence: { id: number; sequence: readonly number[]; missing: number; digit: number; pattern: string };
  clueOrder: readonly ('clock' | 'book' | 'register' | 'root')[];
  combination: string;
  instructions: readonly string[];
}

const QUADRATICS = [[3, 5], [2, 5], [2, 7], [3, 7], [3, 6], [3, 8], [3, 4], [2, 3], [4, 8], [2, 4]] as const;
const WORDS = [{ word: 'SIX', value: 6 }, { word: 'TWO', value: 2 }, { word: 'THREE', value: 3 }, { word: 'FIVE', value: 5 }, { word: 'SEVEN', value: 7 }, { word: 'EIGHT', value: 8 }, { word: 'NINE', value: 9 }, { word: 'ONE', value: 1 }, { word: 'FOUR', value: 4 }, { word: 'ZERO', value: 0 }] as const;
const CLOCKS = [[2, 30, 105, 7], [3, 0, 90, 6], [6, 30, 15, 1], [1, 0, 30, 2], [9, 0, 90, 6], [4, 0, 120, 8], [1, 30, 135, 9], [12, 0, 0, 0], [2, 0, 60, 4], [8, 30, 75, 5]] as const;
const SEQUENCES = [
  [[2, 6, 12, 20], 30, 'n(n+1): differences are 4,6,8,10...'],
  [[1, 4, 9, 16], 25, 'n²: perfect squares'],
  [[3, 6, 12, 24], 48, 'Double each term'],
  [[5, 10, 15, 20], 25, 'Multiples of 5'],
  [[1, 3, 7, 15], 31, '2^n - 1'],
  [[2, 5, 10, 17], 26, 'n² + 1'],
  [[1, 2, 4, 7], 11, 'Triangular: differences are 1,2,3,4...'],
  [[3, 9, 27, 81], 243, 'Powers of 3'],
  [[4, 8, 16, 32], 64, 'Powers of 2 (starting at 4)'],
  [[10, 20, 30, 40], 50, 'Multiples of 10'],
] as const;
export const LEGACY_CLASSROOM_CLUE_ORDER = ['clock', 'book', 'register', 'root'] as const;
const clueLabels = {
  book: 'Knowledge / Book',
  clock: 'Time / Clock',
  register: 'Attendance / Register',
  root: 'Mathematics / Greater Root',
};
const cluePositions = ['1st', '2nd', '3rd', '4th'];

export function classroomClueInstructions(order: GeneratedClassroomPuzzles['clueOrder']): string[] {
  return order.map((clue, index) => cluePositions[index] + ': ' + clueLabels[clue]);
}

function rngFor(seed: string) {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i += 1) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  state >>>= 0;
  if (!state) state = 1;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
}

function encrypt(word: string, shift: number): string {
  return word.replace(/[A-Z]/g, (letter) => String.fromCharCode(((letter.charCodeAt(0) - 65 + shift) % 26) + 65));
}

export const ORDERED_CLASSROOM_SEED_PREFIX = 'ordered-';

export function classroomClueOrder(seed: string, random: () => number): GeneratedClassroomPuzzles['clueOrder'] {
  if (seed.startsWith(ORDERED_CLASSROOM_SEED_PREFIX)) return ['book', 'clock', 'register', 'root'];

  const order: GeneratedClassroomPuzzles['clueOrder'][number][] = [...LEGACY_CLASSROOM_CLUE_ORDER];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function generateClassroomPuzzles(seed: string): GeneratedClassroomPuzzles {
  if (seed === 'legacy-fixed') return {
    seed,
    quadratic: { id: 0, equation: 'x² − 8x + 15 = 0', smallerRoot: 3, greaterRoot: 5, solution: '3 and 5' },
    cipher: { id: 5, ciphertext: 'VLA', plaintext: 'SIX', numberWord: 6, shift: 3 },
    clock: { id: 0, hour: 2, minute: 30, smallerAngle: 105, digit: 7 },
    sequence: { id: 0, sequence: [2, 6, 12, 20], missing: 30, digit: 3, pattern: 'n(n+1): differences are 4,6,8,10...' },
    clueOrder: LEGACY_CLASSROOM_CLUE_ORDER,
    combination: '7635',
    instructions: classroomClueInstructions(LEGACY_CLASSROOM_CLUE_ORDER),
  };
  const random = rngFor(seed);
  const quadraticId = Math.floor(random() * QUADRATICS.length);
  const [smallerRoot, greaterRoot] = QUADRATICS[quadraticId];
  const cipherId = Math.floor(random() * WORDS.length);
  const { word: plaintext, value: numberWord } = WORDS[cipherId];
  const clockId = Math.floor(random() * CLOCKS.length);
  const [hour, minute, smallerAngle, clockDigit] = CLOCKS[clockId];
  const sequenceId = Math.floor(random() * SEQUENCES.length);
  const [sequence, missing, pattern] = SEQUENCES[sequenceId];
  const order = classroomClueOrder(seed, random);
  const digits: Record<(typeof order)[number], number> = { clock: clockDigit, book: numberWord, register: Math.floor(missing / 10) % 10, root: greaterRoot };
  const rootSum = smallerRoot + greaterRoot;
  const rootProduct = smallerRoot * greaterRoot;
  return {
    seed,
    quadratic: { id: quadraticId, equation: `x² − ${rootSum}x + ${rootProduct} = 0`, smallerRoot, greaterRoot, solution: `${smallerRoot} and ${greaterRoot}` },
    cipher: { id: cipherId, ciphertext: encrypt(plaintext, smallerRoot), plaintext, numberWord, shift: smallerRoot },
    clock: { id: clockId, hour, minute, smallerAngle, digit: clockDigit },
    sequence: { id: sequenceId, sequence, missing, digit: digits.register, pattern },
    clueOrder: order,
    combination: order.map((key) => digits[key]).join(''),
    instructions: classroomClueInstructions(order),
  };
}
