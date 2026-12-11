import { describe, expect, it } from 'vitest';
import { generateClassroomPuzzles, ORDERED_CLASSROOM_SEED_PREFIX } from '../src/engine/classroomPuzzles';
import { evaluateClassroomDynamic } from '../src/engine/classroom';
import { generateClassroomPuzzles as generateFrontendClassroomPuzzles } from '../../frontend/src/engine/classroomPuzzles';

function solvedPayload(seed: string) {
  const puzzle = generateClassroomPuzzles(seed);
  return {
    puzzleVersion: 'dynamic' as const,
    puzzleSeed: seed,
    roots: { smaller: puzzle.quadratic.smallerRoot, greater: puzzle.quadratic.greaterRoot },
    decodedMessage: puzzle.cipher.plaintext,
    bookValue: puzzle.cipher.numberWord,
    clockDigit: puzzle.clock.digit,
    registerMissingNumber: puzzle.sequence.missing,
    registerDigit: puzzle.sequence.digit,
    fragmentsAssembled: true,
    combination: puzzle.combination,
    solvedIds: ['blackboard', 'bookshelf', 'clock', 'register', 'fragments', 'lock'],
    hintedIds: [],
    wrongAnswers: 0,
    drawerOpened: true,
    keyCollected: true,
    doorUnlocked: true,
  };
}

describe('dynamic classroom server validation', () => {
  it('matches the frontend puzzle configuration for identical server seeds', () => {
    for (let index = 0; index < 100; index += 1) {
      const seed = `parity-${index}`;
      const frontend = generateFrontendClassroomPuzzles(seed);
      const backend = generateClassroomPuzzles(seed);
      expect(backend).toEqual(frontend);
    }
  });

  it('uses the journal order for new sessions while keeping historical combinations valid', () => {
    const seed = ORDERED_CLASSROOM_SEED_PREFIX + 'new-session';
    const puzzle = generateFrontendClassroomPuzzles(seed);
    expect(puzzle).toEqual(generateClassroomPuzzles(seed));
    expect(puzzle.clueOrder).toEqual(['book', 'clock', 'register', 'root']);
    expect(puzzle.instructions).toEqual([
      '1st: Knowledge / Book', '2nd: Time / Clock',
      '3rd: Attendance / Register', '4th: Mathematics / Greater Root',
    ]);
    expect(puzzle.combination).toBe([
      puzzle.cipher.numberWord, puzzle.clock.digit, puzzle.sequence.digit, puzzle.quadratic.greaterRoot,
    ].join(''));
    expect(evaluateClassroomDynamic(solvedPayload(seed), seed).ok).toBe(true);
    expect(generateFrontendClassroomPuzzles('legacy-fixed').combination).toBe('7635');
  });

  it('validates the generated answer and calculates the room score on the server', () => {
    const result = evaluateClassroomDynamic(solvedPayload('trusted-seed'), 'trusted-seed');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.result.score).toBe(100);
  });

  it('rejects a client supplied seed, forged combination, or missing dependency', () => {
    const payload = solvedPayload('trusted-seed');
    expect(evaluateClassroomDynamic({ ...payload, puzzleSeed: 'other-seed' }, 'trusted-seed').ok).toBe(false);
    expect(evaluateClassroomDynamic({ ...payload, combination: '0000' }, 'trusted-seed').ok).toBe(false);
    expect(evaluateClassroomDynamic({ ...payload, fragmentsAssembled: false }, 'trusted-seed').ok).toBe(false);
  });

  it('deducts five points for each wrong answer and revealed hint', () => {
    const payload = solvedPayload('trusted-seed');
    const result = evaluateClassroomDynamic({ ...payload, wrongAnswers: 2, hintedIds: ['clock', 'register'] }, 'trusted-seed');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.result.score).toBe(80);
  });
});
