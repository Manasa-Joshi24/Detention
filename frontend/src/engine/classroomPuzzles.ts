import type { GeneratedClassroomPuzzles } from '../types';
import { CAESAR_BANK, CLOCK_BANK, QUADRATIC_BANK, SEQUENCE_BANK } from '../data/puzzleBank';
const CLUE_LINES = { clock: 'Time comes first.', book: 'Knowledge follows.', register: 'Attendance comes next.', root: 'Mathematics closes the seal.' } as const;

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
  return hash >>> 0 || 1;
}

function rngFor(seed: string) {
  let state = hashSeed(seed);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function encrypt(word: string, shift: number): string {
  return word.replace(/[A-Z]/g, (letter) => String.fromCharCode(((letter.charCodeAt(0) - 65 + shift) % 26) + 65));
}

export function generateClassroomPuzzles(seed: string): GeneratedClassroomPuzzles {
  if (seed === 'legacy-fixed') {
    return {
      seed,
      quadratic: { id: 0, equation: 'x² − 8x + 15 = 0', smallerRoot: 3, greaterRoot: 5, solution: '3 and 5' },
      cipher: { id: 5, ciphertext: 'VLA', plaintext: 'SIX', numberWord: 6, shift: 3 },
      clock: { id: 0, hour: 2, minute: 30, smallerAngle: 105, digit: 7 },
      sequence: { id: 0, sequence: [2, 6, 12, 20], missing: 30, digit: 3, pattern: 'n(n+1), with even differences' },
      clueOrder: ['clock', 'book', 'register', 'root'],
      combination: '7635',
      instructions: ['Time comes first.', 'Knowledge follows.', 'Attendance comes next.', 'Mathematics closes the seal.'],
    };
  }
  const random = rngFor(seed);
  const quadratic = QUADRATIC_BANK[Math.floor(random() * QUADRATIC_BANK.length)];
  const caesar = CAESAR_BANK[Math.floor(random() * CAESAR_BANK.length)];
  const clock = CLOCK_BANK[Math.floor(random() * CLOCK_BANK.length)];
  const sequencePuzzle = SEQUENCE_BANK[Math.floor(random() * SEQUENCE_BANK.length)];
  const { smallerRoot, greaterRoot } = quadratic;
  const { plaintext, numberWord } = caesar;
  const order: ('clock' | 'book' | 'register' | 'root')[] = ['clock', 'book', 'register', 'root'];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const digits: Record<(typeof order)[number], number> = { clock: clock.digit, book: numberWord, register: Math.floor(sequencePuzzle.missing / 10) % 10, root: greaterRoot };
  return {
    seed,
    quadratic: { ...quadratic },
    cipher: { id: caesar.id, ciphertext: encrypt(plaintext, smallerRoot), plaintext, numberWord, shift: smallerRoot },
    clock: { ...clock },
    sequence: { ...sequencePuzzle, digit: digits.register },
    clueOrder: order,
    combination: order.map((key) => digits[key]).join(''),
    instructions: order.map((key) => CLUE_LINES[key]),
  };
}

export function validateGeneratedClassroomPuzzles(puzzles: GeneratedClassroomPuzzles): boolean {
  const { quadratic, cipher, clock, sequence } = puzzles;
  const expectedAngle = Math.min(Math.abs(30 * (clock.hour % 12) - 5.5 * clock.minute), 360 - Math.abs(30 * (clock.hour % 12) - 5.5 * clock.minute));
  const decoded = caesarShiftBack(cipher.ciphertext, cipher.shift);
  const clueDigits = { clock: clock.digit, book: cipher.numberWord, register: sequence.digit, root: quadratic.greaterRoot };
  const expectedCombination = puzzles.clueOrder.map((clue) => clueDigits[clue]).join('');
  const uniqueClues = new Set(puzzles.clueOrder);
  const equation = quadratic.equation.match(/x² − (\d+)x \+ (\d+) = 0/);
  return quadratic.smallerRoot > 0 && quadratic.smallerRoot < quadratic.greaterRoot && quadratic.greaterRoot <= 8 && equation?.[1] === String(quadratic.smallerRoot + quadratic.greaterRoot) && equation[2] === String(quadratic.smallerRoot * quadratic.greaterRoot) && cipher.shift === quadratic.smallerRoot && decoded === cipher.plaintext && expectedAngle === clock.smallerAngle && clock.smallerAngle / 15 === clock.digit && clock.digit >= 0 && clock.digit <= 9 && sequence.sequence.length === 4 && sequence.digit === Math.floor(sequence.missing / 10) % 10 && puzzles.clueOrder.length === 4 && uniqueClues.size === 4 && puzzles.combination === expectedCombination && puzzles.combination.length === 4;
}

function caesarShiftBack(text: string, shift: number): string {
  return text.replace(/[A-Z]/g, (letter) => String.fromCharCode(((letter.charCodeAt(0) - 65 - shift + 26) % 26) + 65));
}
