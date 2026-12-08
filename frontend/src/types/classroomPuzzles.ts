export interface QuadraticPuzzle {
  id: number;
  equation: string;
  smallerRoot: number;
  greaterRoot: number;
  solution: string;
}

export interface CaesarPuzzle {
  id: number;
  ciphertext: string;
  plaintext: string;
  numberWord: number;
  shift: number;
}

export interface ClockPuzzle {
  id: number;
  hour: number;
  minute: number;
  smallerAngle: number;
  digit: number;
}

export interface SequencePuzzle {
  id: number;
  sequence: readonly number[];
  missing: number;
  digit: number;
  pattern: string;
}

export interface GeneratedClassroomPuzzles {
  seed: string;
  quadratic: QuadraticPuzzle;
  cipher: CaesarPuzzle;
  clock: ClockPuzzle;
  sequence: SequencePuzzle;
  clueOrder: readonly ('clock' | 'book' | 'register' | 'root')[];
  combination: string;
  instructions: readonly string[];
}
