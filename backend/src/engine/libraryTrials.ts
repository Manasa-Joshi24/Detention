export const LIBRARY_TRIALS_VERSION = '1.3.0-library';
export const bookIds = ['moon', 'star', 'owl', 'diamond', 'eye', 'flame', 'hourglass', 'crown'] as const;
export const artefactIds = ['moon', 'owl', 'hourglass', 'key'] as const;
export type BookId = typeof bookIds[number];
export type ArtefactId = typeof artefactIds[number];

type Category = 'Logic' | 'Lateral thinking' | 'Deduction';
type RiddleEntry = readonly [question: string, answer: string, alternatives: string[] | null, hint: string, explanation: string];
const banks: Record<Category, RiddleEntry[]> = {
  Logic: [
    ['A scribe numbers pages from 1 to 120. How many times does she write the digit 0?', '22|twenty two', null, 'Count zeros in the units and tens columns separately.', 'There are 12 multiples of ten and 10 pages from 100 through 109 with a zero in the tens place.'],
    ['A shelf has twice as many blue books as red books. After three blue books are moved away there are nine books left. How many are red?', '4|four', null, 'Add the removed books back first.', 'The original 12 books consist of four red and eight blue.'],
    ['A bell strikes six times in ten seconds, measured from the first strike to the last. How many seconds do eleven strikes take at the same pace?', '20|twenty', null, 'Count gaps between sounds.', 'Six strikes have five gaps of two seconds. Eleven strikes have ten gaps.'],
    ['Three identical wax candles fully burn in 12 minutes when lit together. How many minutes does one candle take to burn alone at the same rate?', '12|twelve', null, 'Consider whether one flame affects another.', 'The candles burn in parallel. Each candle takes 12 minutes.'],
    ['A locked case holds 5 black quills, 7 red quills and 4 silver quills. How many must you draw blindly to guarantee two matching colours?', '4|four', null, 'Imagine the worst possible first three draws.', 'The first three could all differ. The fourth must match one of them.'],
    ['A book and its clasp cost 110 coins together. The book costs 100 coins more than the clasp. How many coins does the clasp cost?', '5|five', null, 'Both objects contribute the price of one clasp.', 'Subtract 100 from the total, then divide the remaining 10 between the two equal parts.'],
    ['A creature doubles the number of pages it inks each night. On night one it inks one page. How many pages has it inked in total after night six?', '63|sixty three', null, 'Include every night, including night one.', 'The total is 1 + 2 + 4 + 8 + 16 + 32 = 63.'],
    ['Four readers each lend a different book to every other reader. How many books change hands in all?', '12|twelve', null, 'Each reader lends to three people.', 'Four lenders each hand over three books, for twelve transfers.'],
    ['A catalogue uses every two-digit number made from two different digits chosen from 2, 3, 5 and 7. How many numbers are possible?', '12|twelve', null, 'Count the available choices for each position.', 'There are four choices for the first digit and three remaining choices for the second.'],
    ['A winding staircase has 48 steps. Mira climbs from step 1 to step 48, landing on every third step after step 1 until she can go no further without overshooting. How many steps remain above her?', '2|two', null, 'Her landings are numbered 1, 4, 7 and so on.', 'Her last landing is 46, so two steps remain above her.'],
  ],
  'Lateral thinking': [
    ['A reader walks into a dark room with one match. There is an unlit candle, lamp and hearth. What must she light first?', 'the match|match|matchstick|the matchstick', null, 'Think about the tool she is holding.', 'The match provides the flame needed to light any of the others.'],
    ['A note reads “The third word in this sentence is false.” Which word is the note calling false?', 'word', null, 'Number the words in the quotation.', '“The”, “third”, “word”. The third word is “word”.'],
    ['A reader says: The day before yesterday I was 15, and next year I will be 18. She is telling the truth. What date is it today?', 'January 1|1 January|January 1st|1st January|Jan 1|1 Jan|New Years Day', null, 'Consider a birthday at the end of the previous year.', 'Her birthday is December 31. She turned 16 yesterday, turns 17 this December, and turns 18 next year.'],
    ['A librarian says every book in her collection has the same number of pages in front of its middle as behind it. What still cannot be inferred?', 'The number of pages in each book', ['Each book has a middle', 'There are pages on both sides for a book with more than two pages', 'The two sides of each book have equal counts'], 'Look for a claim comparing different books.', 'Equal halves within a book do not constrain its size relative to another book.'],
    ['A librarian can weigh a locked case once with a scale that displays only whole kilograms, rounding to the nearest kilogram with halves rounded up. The scale displays 9. Which conclusion must hold?', 'Its mass is at least 8.5 kg and less than 9.5 kg', ['Its mass is exactly 9 kg', 'Its mass is above 9 kg', 'Its mass is less than 8.5 kg'], 'Think about the two rounding boundaries, with halves rounded up.', 'Every value from 8.5 kg up to but below 9.5 kg rounds to 9 kg.'],
    ['A librarian has five bookmarks and gives one to each of five students. One bookmark remains in the box. Which action makes both statements possible?', 'Give the final student the box with its bookmark inside', ['Give the final student a spare loose bookmark', 'Give the same bookmark to all five at once', 'Keep one bookmark and give the fifth student an empty box'], 'The bookmark can stay inside something that changes hands.', 'The last student receives a bookmark inside the box.'],
    ['A runner passes the person in second place and nobody else passes anyone. What is the runner’s new position?', 'second|second place|2nd|2nd place|2|position 2', null, 'The leader remains ahead.', 'Passing second place moves you into second place.'],
    ['An attendant counts seven pairs of gloves. Six pairs are placed in one drawer. How many individual gloves are left outside that drawer?', '2|two', null, 'The attendant counted pairs.', 'One pair remains, which contains two gloves.'],
    ['In an ordinary printed book, page 12 is on the back of page 11. A reader wants to slip a loose note between pages 11 and 12 without damaging either. What stops her?', 'The two pages are sides of the same sheet', ['The even-numbered page has no back', 'There is no space between consecutive page numbers anywhere', 'The note can only be placed between even page numbers'], 'Think about how pages are printed on paper.', 'There is no physical gap between the front and back of a sheet.'],
    ['The library sign says the reading room is open every night except Wednesdays. At 2 a.m. on Thursday, is the sign alone enough to tell if the room is open?', 'No, the sign gives no opening or closing times', ['Yes, every Thursday hour must be open', 'Yes, 2 a.m. must belong to Wednesday', 'No, Thursday is listed as an exception'], 'A schedule can name nights without defining their hours.', 'The sign does not say how the library treats the early-morning hours.'],
  ],
  Deduction: [
    ['Ari, Bela and Chi each hold a different token: amber, jade or pearl. Ari holds neither amber nor pearl. Bela does not hold pearl. Who holds amber?', 'Bela', null, 'Assign the token that Ari must hold.', 'Ari has jade, leaving amber for Bela and pearl for Chi.'],
    ['Of cabinets A, B and C, exactly one holds ink. Label A says “The ink is not here.” Label B says “The ink is in A.” Label C says “The ink is in B.” Exactly two labels are true. Where is the ink?', 'B|cabinet b', null, 'The claims on A and B are opposites.', 'Exactly one of A and B must be true, so C must also be true. The ink is in B.'],
    ['Three closed boxes contain only red beads, only blue beads, or both. Their labels are all wrong. Which label identifies the box from which one draw can identify all three?', 'Mixed', ['Red only', 'Blue only', 'Any of the three labels'], 'Find a box that is guaranteed to have all its beads the same colour.', 'The box labelled Mixed is pure. One bead identifies its colour, and the two other incorrect labels force the remaining assignments.'],
    ['Nila is taller than Dev. Uma is shorter than Dev. Leo is taller than Nila. Who is second shortest?', 'Dev', null, 'Build a chain from shortest to tallest.', 'The order is Uma, Dev, Nila, Leo.'],
    ['No poets are asleep. Some night guards are poets. Which conclusion must be true?', 'Some night guards are awake', ['All night guards are awake', 'Some asleep people are poets', 'All awake people are night guards'], 'Follow the guards who belong to both groups.', 'The guards who are poets cannot be asleep.'],
    ['Four keys are stamped 2, 3, 5 and 7. Exactly one opens a lock. The key’s number is odd and divides 35 but does not divide 10. Which key opens it?', '7|key 7|seven', null, 'Determine which candidates divide 35.', 'Five and seven divide 35, but five also divides 10.'],
    ['Sam, Tess and Vik enter in different positions. Sam comes before Vik and Tess comes after Vik. Who enters second?', 'Vik', null, 'Place Vik relative to the other two.', 'Sam enters first, Vik second and Tess third.'],
    ['A thief used exactly one of tunnels A, B and C. If A was used, a bell rang. If B was used, a lamp lit. Neither the bell nor the lamp activated. Which tunnel was used?', 'C|tunnel c', null, 'Eliminate each tunnel whose required consequence did not happen.', 'A and B are ruled out, leaving C.'],
    ['Two doors are guarded by a truth-teller and a liar. You can ask one guard one question to identify the safe door. Which strategy works?', 'Ask what door the other guard would call safe, then take the opposite door', ['Ask which door is safe, then take the named door', 'Ask if the other guard lies, then take the left door when the answer is yes', 'Ask which door the other guard would call safe, then take the named door'], 'Make the answer pass through both guards’ rules.', 'Either guard points to the unsafe door when asked to report what the other guard would say.'],
    ['Four envelopes are numbered 1 to 4. An exact pair of consecutive envelopes is empty. Envelope 2 is full and envelope 4 is empty. Which other envelope is empty?', '3|three|envelope 3|envelope three', null, 'List the neighbours of envelope 4.', 'The only consecutive pair including envelope 4 is 3 and 4.'],
  ],
};

export function normalizeLibraryAnswer(value: string): string {
  const signed = value.trim().replace(/^\u2212/, '-');
  if (/^-\s*\d/.test(signed)) return signed.toLowerCase();
  return signed.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[\u2019']/g, '').replace(/[^a-z0-9\s]/g, ' ').trim().replace(/\s+/g, ' ')
    .replace(/^the /, '').replace(/ (coins?|seconds?|pages?)$/, '');
}

export const riddles = (Object.entries(banks) as [Category, RiddleEntry[]][]).flatMap(
  ([category, entries]) => entries.map(([question, answer, alternatives, hint, explanation], index) => ({
    id: `${category}-${index + 1}`, category, question, answer: answer.split('|')[0],
    aliases: answer.split('|'), alternatives, hint, explanation,
  })),
);

function permutations<T>(items: readonly T[]): T[][] {
  if (!items.length) return [[]];
  return items.flatMap((item, index) =>
    permutations(items.filter((_, i) => i !== index)).map((tail) => [item, ...tail]),
  );
}

const allArrangements = permutations(artefactIds);
const title = (id: string) => id[0].toUpperCase() + id.slice(1);

export const arrangementPuzzles = allArrangements.map(([a, b, c, d], index) => {
  const position = (order: readonly ArtefactId[], item: ArtefactId) => order.indexOf(item);
  const before = (order: readonly ArtefactId[], first: ArtefactId, second: ArtefactId) =>
    position(order, first) < position(order, second);
  const directlyBefore = (order: readonly ArtefactId[], first: ArtefactId, second: ArtefactId) =>
    position(order, first) + 1 === position(order, second);
  const notAdjacent = (order: readonly ArtefactId[], first: ArtefactId, second: ArtefactId) =>
    Math.abs(position(order, first) - position(order, second)) > 1;

  const variants = [
    {
      clues: [
        `${title(c)} is immediately before ${title(d)}.`,
        `${title(a)} appears somewhere before ${title(c)}.`,
        `${title(b)} is neither first nor last.`,
        `${title(d)} is the final artefact.`,
      ],
      matches: (order: readonly ArtefactId[]) => directlyBefore(order, c, d) && before(order, a, c)
        && position(order, b) > 0 && position(order, b) < 3 && order[3] === d,
      hint: 'Anchor the last slot. Then look for two neighbouring artefacts.',
    },
    {
      clues: [
        `${title(b)} is immediately before ${title(c)}.`,
        `${title(a)} appears somewhere before ${title(d)}.`,
        `${title(d)} is next to neither side of ${title(b)}.`,
        `${title(a)} is not in the third slot.`,
      ],
      matches: (order: readonly ArtefactId[]) => directlyBefore(order, b, c) && before(order, a, d)
        && notAdjacent(order, d, b) && position(order, a) !== 2,
      hint: 'Treat the neighbouring pair as one block. Try shifting that block across the four slots.',
    },
    {
      clues: [
        `${title(a)} appears somewhere before ${title(b)}.`,
        `${title(c)} appears somewhere after ${title(b)}.`,
        `${title(d)} appears somewhere after ${title(a)}.`,
        `${title(d)} is not adjacent to ${title(b)}.`,
      ],
      matches: (order: readonly ArtefactId[]) => before(order, a, b) && before(order, b, c)
        && before(order, a, d) && notAdjacent(order, d, b),
      hint: 'Work out the order of the three linked artefacts before fitting the fourth around them.',
    },
  ];
  const { clues, matches, hint } = variants[index % variants.length];
  const solutions = allArrangements.filter(matches);
  if (solutions.length !== 1) throw new Error('Library arrangement must have exactly one solution.');
  return { clues, solutions, hint };
});

function seededShuffle<T>(items: readonly T[], seed: string, moveEveryItem = false): T[] {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  if (!state) state = 1;
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const j = (state >>> 0) % (moveEveryItem ? i : i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function pickIndex(length: number, seed: string): number {
  return seededShuffle(Array.from({ length }, (_, index) => index), seed)[0];
}

export function createLibraryTrials(seed: string) {
  const bookOrder = seededShuffle(bookIds, seed + ':books');
  return {
    memory: seededShuffle(bookIds, seed + ':memory').slice(0, 6),
    bookOrder,
    shuffledBooks: seededShuffle(bookOrder, seed + ':positions', true),
    riddles: Object.keys(banks).map((category) => {
      const pool = riddles.filter((riddle) => riddle.category === category);
      const riddle = pool[pickIndex(pool.length, seed + ':' + category)];
      return { ...riddle, choices: riddle.alternatives
        ? seededShuffle([riddle.answer, ...riddle.alternatives], seed + ':' + riddle.id)
        : null };
    }),
    arrangement: arrangementPuzzles[pickIndex(arrangementPuzzles.length, seed + ':arrangement')],
    artefacts: seededShuffle(artefactIds, seed + ':artefacts'),
  };
}

export type Trials = ReturnType<typeof createLibraryTrials>;
export type TrialEvent =
  | { type: 'observe' | 'next-riddle' | 'hint' | 'collect' | 'exit' }
  | { type: 'memory'; order: BookId[] }
  | { type: 'answer'; value: string }
  | { type: 'arrange'; order: ArtefactId[] };

export interface TrialProgress {
  stage: 'memory' | 'riddles' | 'arrangement' | 'key' | 'exit' | 'escaped';
  observed: boolean;
  riddle: number;
  answered: boolean;
  hints: string[];
  wrong: number;
}

export const initialTrialProgress: TrialProgress = {
  stage: 'memory', observed: false, riddle: 0, answered: false, hints: [], wrong: 0,
};

export function libraryTrialScore(progress: TrialProgress): number {
  return Math.max(0, 100 - 5 * (progress.wrong + progress.hints.length));
}

function sameOrder<T>(left: readonly T[], right: readonly T[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

export function applyTrialEvent(trials: Trials, progress: TrialProgress, event: TrialEvent): TrialProgress | null {
  const wrong = () => ({ ...progress, wrong: progress.wrong + 1 });
  const riddle = trials.riddles[progress.riddle];
  switch (event.type) {
    case 'observe':
      return progress.stage === 'memory' && !progress.observed ? { ...progress, observed: true } : null;
    case 'memory':
      if (progress.stage !== 'memory' || !progress.observed || event.order.length !== 6
        || new Set(event.order).size !== 6 || !event.order.every((id) => bookIds.includes(id))) return null;
      return sameOrder(event.order, trials.memory) ? { ...progress, stage: 'riddles' } : wrong();
    case 'answer': {
      if (progress.stage !== 'riddles' || progress.answered || !event.value.trim() || event.value.length > 240) return null;
      const answer = normalizeLibraryAnswer(event.value);
      if (riddle.choices && !riddle.choices.includes(event.value)) return null;
      return riddle.aliases.some((alias) => normalizeLibraryAnswer(alias) === answer)
        ? { ...progress, answered: true } : wrong();
    }
    case 'next-riddle':
      if (progress.stage !== 'riddles' || !progress.answered) return null;
      return progress.riddle === 2 ? { ...progress, stage: 'arrangement' }
        : { ...progress, riddle: progress.riddle + 1, answered: false };
    case 'hint': {
      const id = progress.stage === 'riddles' && !progress.answered ? riddle.id
        : progress.stage === 'arrangement' ? 'arrangement' : null;
      return id && !progress.hints.includes(id) ? { ...progress, hints: [...progress.hints, id] } : null;
    }
    case 'arrange':
      if (progress.stage !== 'arrangement' || event.order.length !== 4
        || new Set(event.order).size !== 4 || !event.order.every((id) => artefactIds.includes(id))) return null;
      return sameOrder(event.order, trials.arrangement.solutions[0]) ? { ...progress, stage: 'key' } : wrong();
    case 'collect':
      return progress.stage === 'key' ? { ...progress, stage: 'exit' } : null;
    case 'exit':
      return progress.stage === 'exit' ? { ...progress, stage: 'escaped' } : null;
  }
}

export function replayLibraryTrials(trials: Trials, events: readonly TrialEvent[]): TrialProgress | null {
  let progress = initialTrialProgress;
  for (const event of events) {
    const next = applyTrialEvent(trials, progress, event);
    if (!next) return null;
    progress = next;
  }
  return progress;
}
