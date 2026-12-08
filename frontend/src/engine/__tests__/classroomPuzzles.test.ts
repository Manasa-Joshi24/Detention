import { describe, expect, it } from 'vitest';
import { generateClassroomPuzzles, validateGeneratedClassroomPuzzles } from '../classroomPuzzles';

describe('seeded classroom puzzle configuration', () => {
  it('is stable for a session seed and changes for a fresh session seed', () => {
    expect(generateClassroomPuzzles('session-alpha')).toEqual(generateClassroomPuzzles('session-alpha'));
    expect(generateClassroomPuzzles('session-alpha')).not.toEqual(generateClassroomPuzzles('session-beta'));
  });

  it('produces solvable, mathematically valid configurations for 1,000 seeds', () => {
    for (let i = 0; i < 1_000; i += 1) {
      const puzzle = generateClassroomPuzzles(`classroom-seed-${i}`);
      const decoded = puzzle.cipher.ciphertext.replace(/[A-Z]/g, (letter) =>
        String.fromCharCode(((letter.charCodeAt(0) - 65 - puzzle.quadratic.smallerRoot + 26) % 26) + 65),
      );
      expect(validateGeneratedClassroomPuzzles(puzzle)).toBe(true);
      expect(decoded).toBe(puzzle.cipher.plaintext);
      expect(puzzle.clueOrder).toHaveLength(4);
      expect(puzzle.combination).toMatch(/^\d{4}$/);
    }
  });

  it('covers all ten puzzle variations in each generated category', () => {
    const sets = Array.from({ length: 3_000 }, (_, i) => generateClassroomPuzzles(`coverage-${i}`));
    expect(new Set(sets.map((p) => p.quadratic.id)).size).toBe(10);
    expect(new Set(sets.map((p) => p.cipher.id)).size).toBe(10);
    expect(new Set(sets.map((p) => p.clock.id)).size).toBe(10);
    expect(new Set(sets.map((p) => p.sequence.id)).size).toBe(10);
  });
});
