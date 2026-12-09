import { describe, expect, it } from 'vitest';
import { evaluateLevelSubmission, generateLibrarySequence } from '../src/engine';
import {
  applyTrialEvent, arrangementPuzzles, bookIds, createLibraryTrials, initialTrialProgress,
  libraryTrialScore, LIBRARY_TRIALS_VERSION, normalizeLibraryAnswer, replayLibraryTrials, riddles,
  type TrialEvent,
} from '../src/engine/libraryTrials';

describe('Library of Forgotten Souls rules', () => {
  const seed = 'library-test-seed';
  const trials = createLibraryTrials(seed);
  const solution: TrialEvent[] = [
    { type: 'observe' }, { type: 'memory', order: trials.memory },
    ...trials.riddles.flatMap<TrialEvent>(riddle => [{ type: 'answer', value: riddle.answer }, { type: 'next-riddle' }]),
    { type: 'arrange', order: trials.arrangement.solutions[0] }, { type: 'collect' }, { type: 'exit' },
  ];

  it('has ten valid riddles in each category and unambiguous answer choices', () => {
    for (const category of ['Logic', 'Lateral thinking', 'Deduction']) {
      expect(riddles.filter(riddle => riddle.category === category)).toHaveLength(10);
    }
    expect(new Set(riddles.map(riddle => riddle.id)).size).toBe(30);
    for (const riddle of riddles) {
      const aliases = riddle.aliases.map(normalizeLibraryAnswer);
      expect(aliases).toContain(normalizeLibraryAnswer(riddle.answer));
      expect(aliases).not.toContain('');
      expect(riddle.hint.length).toBeGreaterThan(0);
      expect(riddle.explanation.length).toBeGreaterThan(0);
      if (riddle.alternatives) {
        expect(new Set(riddle.alternatives.map(normalizeLibraryAnswer)).size).toBe(3);
        expect(riddle.alternatives.map(normalizeLibraryAnswer).some(item => aliases.includes(item))).toBe(false);
      }
    }
  });

  it('obtains exactly one distinct solution per arrangement across all 24 permutations', () => {
    expect(arrangementPuzzles).toHaveLength(24);
    expect(arrangementPuzzles.every(puzzle => puzzle.solutions.length === 1)).toBe(true);
    expect(new Set(arrangementPuzzles.map(puzzle => puzzle.solutions[0].join(','))).size).toBe(24);
  });

  it('generates reproducible configurations with six distinct books and shuffled positions', () => {
    expect(createLibraryTrials(seed)).toEqual(trials);
    expect(createLibraryTrials(seed + '-new')).not.toEqual(trials);
    expect(new Set(trials.memory).size).toBe(6);
    expect(new Set(trials.bookOrder)).toEqual(new Set(bookIds));
    expect(new Set(trials.shuffledBooks)).toEqual(new Set(bookIds));
    expect(trials.bookOrder.every((book, index) => book !== trials.shuffledBooks[index])).toBe(true);
    expect(trials.riddles.map(riddle => riddle.category)).toEqual(['Logic', 'Lateral thinking', 'Deduction']);
  });

  it('refuses missing prerequisites, a foreign seed or a repeated penalty hint', () => {
    for (const event of solution.slice(1)) expect(applyTrialEvent(trials, initialTrialProgress, event)).toBeNull();
    expect(evaluateLevelSubmission(LIBRARY_TRIALS_VERSION, 2, { events: solution.slice(0, -1) }, seed).ok).toBe(false);
    expect(evaluateLevelSubmission(LIBRARY_TRIALS_VERSION, 2, { events: solution }, seed + '-different').ok).toBe(false);
    const memoryCleared = replayLibraryTrials(trials, solution.slice(0, 2))!;
    const hinted = applyTrialEvent(trials, memoryCleared, { type: 'hint' })!;
    expect(applyTrialEvent(trials, hinted, { type: 'hint' })).toBeNull();
  });

  it('charges five per failed submitted trial or unique hint, then clamps the score', () => {
    const badMemory: TrialEvent = { type: 'memory', order: [...trials.memory].reverse() };
    const badArrangement: TrialEvent = { type: 'arrange', order: [...trials.arrangement.solutions[0]].reverse() };
    const badRiddle = trials.riddles[0].choices?.find(choice => choice !== trials.riddles[0].answer) ?? 'incorrect';
    const events: TrialEvent[] = [
      solution[0], badMemory, solution[1], { type: 'answer', value: badRiddle }, { type: 'hint' },
      ...solution.slice(2, 8), badArrangement, ...solution.slice(8),
    ];
    const evaluation = evaluateLevelSubmission(LIBRARY_TRIALS_VERSION, 2, { events }, seed);
    expect(evaluation).toMatchObject({ ok: true, result: { score: 80, penalties: 20 } });
    const overTwenty = [solution[0], ...Array<TrialEvent>(21).fill(badMemory), ...solution.slice(1)];
    expect(libraryTrialScore(replayLibraryTrials(trials, overTwenty)!)).toBe(0);
  });

  it('accepts the historical timed-round payload only on a historical version', () => {
    const rounds = ([1, 2, 3] as const).map(round => ({
      round, seed, submittedSequence: generateLibrarySequence(round + 2, seed),
    }));
    expect(evaluateLevelSubmission('1.2.0-classroom', 2, { rounds, doorExited: true }).ok).toBe(true);
    expect(evaluateLevelSubmission(LIBRARY_TRIALS_VERSION, 2, { rounds, doorExited: true }, seed).ok).toBe(false);
  });
});
