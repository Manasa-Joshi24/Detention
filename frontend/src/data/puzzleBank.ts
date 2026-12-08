import type {
  CaesarPuzzle,
  ClockPuzzle,
  QuadraticPuzzle,
  SequencePuzzle,
} from '../types';

/**
 * 10 validated quadratic equation puzzles.
 * Requirements:
 * - Distinct positive integer roots
 * - Greater root between 1-8 (for bookshelf selection)
 * - Smaller root between 1-7 (for Caesar shift)
 */
export const QUADRATIC_BANK: readonly QuadraticPuzzle[] = [
  {
    id: 0,
    equation: 'x² − 8x + 15 = 0',
    smallerRoot: 3,
    greaterRoot: 5,
    solution: '3 and 5',
  },
  {
    id: 1,
    equation: 'x² − 7x + 10 = 0',
    smallerRoot: 2,
    greaterRoot: 5,
    solution: '2 and 5',
  },
  {
    id: 2,
    equation: 'x² − 9x + 14 = 0',
    smallerRoot: 2,
    greaterRoot: 7,
    solution: '2 and 7',
  },
  {
    id: 3,
    equation: 'x² − 10x + 21 = 0',
    smallerRoot: 3,
    greaterRoot: 7,
    solution: '3 and 7',
  },
  {
    id: 4,
    equation: 'x² − 9x + 18 = 0',
    smallerRoot: 3,
    greaterRoot: 6,
    solution: '3 and 6',
  },
  {
    id: 5,
    equation: 'x² − 11x + 24 = 0',
    smallerRoot: 3,
    greaterRoot: 8,
    solution: '3 and 8',
  },
  {
    id: 6,
    equation: 'x² − 7x + 12 = 0',
    smallerRoot: 3,
    greaterRoot: 4,
    solution: '3 and 4',
  },
  {
    id: 7,
    equation: 'x² − 5x + 6 = 0',
    smallerRoot: 2,
    greaterRoot: 3,
    solution: '2 and 3',
  },
  {
    id: 8,
    equation: 'x² − 12x + 32 = 0',
    smallerRoot: 4,
    greaterRoot: 8,
    solution: '4 and 8',
  },
  {
    id: 9,
    equation: 'x² − 6x + 8 = 0',
    smallerRoot: 2,
    greaterRoot: 4,
    solution: '2 and 4',
  },
];

/**
 * 10 Caesar cipher puzzles (number words).
 * The shift will be dynamically set from quadratic smallerRoot.
 * Each entry provides ciphertext and plaintext for a specific shift.
 */
export const CAESAR_BANK: readonly Omit<CaesarPuzzle, 'shift'>[] = [
  {
    id: 0,
    ciphertext: 'VLA', // shift 3
    plaintext: 'SIX',
    numberWord: 6,
  },
  {
    id: 1,
    ciphertext: 'VYQ', // shift 2
    plaintext: 'TWO',
    numberWord: 2,
  },
  {
    id: 2,
    ciphertext: 'WKUHH', // shift 3
    plaintext: 'THREE',
    numberWord: 3,
  },
  {
    id: 3,
    ciphertext: 'ILYH', // shift 3
    plaintext: 'FIVE',
    numberWord: 5,
  },
  {
    id: 4,
    ciphertext: 'VHYHQ', // shift 3
    plaintext: 'SEVEN',
    numberWord: 7,
  },
  {
    id: 5,
    ciphertext: 'HLJKW', // shift 3
    plaintext: 'EIGHT',
    numberWord: 8,
  },
  {
    id: 6,
    ciphertext: 'QLQH', // shift 3
    plaintext: 'NINE',
    numberWord: 9,
  },
  {
    id: 7,
    ciphertext: 'QPG', // shift 2
    plaintext: 'ONE',
    numberWord: 1,
  },
  {
    id: 8,
    ciphertext: 'JSYV', // shift 4
    plaintext: 'FOUR',
    numberWord: 4,
  },
  {
    id: 9,
    ciphertext: 'BGTQ', // shift 2
    plaintext: 'ZERO',
    numberWord: 0,
  },
];

/**
 * 10 clock-angle puzzles.
 * Requirements:
 * - Smaller angle between hands
 * - Angle divisible by 15 → digit 0-9
 */
export const CLOCK_BANK: readonly ClockPuzzle[] = [
  {
    id: 0,
    hour: 2,
    minute: 30,
    smallerAngle: 105,
    digit: 7, // 105 / 15
  },
  {
    id: 1,
    hour: 3,
    minute: 0,
    smallerAngle: 90,
    digit: 6,
  },
  {
    id: 2,
    hour: 6,
    minute: 30,
    smallerAngle: 15,
    digit: 1,
  },
  {
    id: 3,
    hour: 1,
    minute: 0,
    smallerAngle: 30,
    digit: 2,
  },
  {
    id: 4,
    hour: 9,
    minute: 0,
    smallerAngle: 90,
    digit: 6,
  },
  {
    id: 5,
    hour: 4,
    minute: 0,
    smallerAngle: 120,
    digit: 8,
  },
  {
    id: 6,
    hour: 1,
    minute: 30,
    smallerAngle: 135,
    digit: 9,
  },
  {
    id: 7,
    hour: 12,
    minute: 0,
    smallerAngle: 0,
    digit: 0,
  },
  {
    id: 8,
    hour: 2,
    minute: 0,
    smallerAngle: 60,
    digit: 4,
  },
  {
    id: 9,
    hour: 8,
    minute: 30,
    smallerAngle: 75,
    digit: 5,
  },
];

/**
 * 10 numerical sequence puzzles.
 * Requirements:
 * - Extractable pattern
 * - Missing number has extractable tens digit 0-9
 */
export const SEQUENCE_BANK: readonly SequencePuzzle[] = [
  {
    id: 0,
    sequence: [2, 6, 12, 20],
    missing: 30,
    digit: 3,
    pattern: 'n(n+1): differences are 4,6,8,10...',
  },
  {
    id: 1,
    sequence: [1, 4, 9, 16],
    missing: 25,
    digit: 2,
    pattern: 'n²: perfect squares',
  },
  {
    id: 2,
    sequence: [3, 6, 12, 24],
    missing: 48,
    digit: 4,
    pattern: 'Double each term',
  },
  {
    id: 3,
    sequence: [5, 10, 15, 20],
    missing: 25,
    digit: 2,
    pattern: 'Multiples of 5',
  },
  {
    id: 4,
    sequence: [1, 3, 7, 15],
    missing: 31,
    digit: 3,
    pattern: '2^n - 1',
  },
  {
    id: 5,
    sequence: [2, 5, 10, 17],
    missing: 26,
    digit: 2,
    pattern: 'n² + 1',
  },
  {
    id: 6,
    sequence: [1, 2, 4, 7],
    missing: 11,
    digit: 1,
    pattern: 'Triangular: differences are 1,2,3,4...',
  },
  {
    id: 7,
    sequence: [3, 9, 27, 81],
    missing: 243,
    digit: 24 % 10, // 4 — but 243 is 3-digit, tens = 4
    pattern: 'Powers of 3',
  },
  {
    id: 8,
    sequence: [4, 8, 16, 32],
    missing: 64,
    digit: 6,
    pattern: 'Powers of 2 (starting at 4)',
  },
  {
    id: 9,
    sequence: [10, 20, 30, 40],
    missing: 50,
    digit: 5,
    pattern: 'Multiples of 10',
  },
];
