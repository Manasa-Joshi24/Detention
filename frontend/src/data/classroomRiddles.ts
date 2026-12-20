import type {
  ClassroomBookDefinition,
  ClassroomHintDefinition,
  ClassroomHintId,
  ClassroomJournalKey,
  ClassroomRiddleDefinition,
} from '@/types';

export const CLASSROOM_MAX_SCORE = 100;
export const CLASSROOM_WRONG_ANSWER_PENALTY = 5;
export const CLASSROOM_HINT_PENALTY = 5;
export const CLASSROOM_MAX_ANSWER_LENGTH = 100;
export const CLASSROOM_INVESTIGATION_STAGES = 6;

export const CLASSROOM_SMALLER_ROOT = 3;
export const CLASSROOM_GREATER_ROOT = 5;
export const CLASSROOM_CIPHER_BOOK = 5;
export const CLASSROOM_CIPHERTEXT = 'VLA';
export const CLASSROOM_PLAINTEXT = 'SIX';
export const CLASSROOM_BOOK_VALUE = 6;
export const CLASSROOM_CLOCK_HOUR = 2;
export const CLASSROOM_CLOCK_MINUTE = 30;
export const CLASSROOM_CLOCK_DIGIT = 7;
export const CLASSROOM_REGISTER_MISSING = 30;
export const CLASSROOM_REGISTER_DIGIT = 3;
export const CLASSROOM_COMBINATION = '7635';

export const CLASSROOM_INTRO_CHALK =
  'Knowledge is your only escape. Find what I have hidden. Trust nothing until the pieces fit together.';

export const CLASSROOM_EQUATION = 'x² − 8x + 15 = 0';

export const CLASSROOM_NOTEBOOK_INSTRUCTION =
  'The greater root reveals the book in the self. The smaller root reveals its cipher language.';

export const CLASSROOM_BOOK_INSTRUCTION = 'Move backwards by the smaller root.';

export const CLASSROOM_CLOCK_INSTRUCTION =
  'Find the smaller angle between the hands. Divide it by 15 to reveal the digit.';

export const CLASSROOM_REGISTER_SEQUENCE = [2, 6, 12, 20] as const;

export const CLASSROOM_REGISTER_INSTRUCTION =
  'Complete the sequence. The tens digit of the missing number is what you seek.';

export const CLASSROOM_ASSEMBLED_INSTRUCTIONS = [
  'Time comes first.',
  'Knowledge follows.',
  'Attendance comes next.',
  'Mathematics closes the seal.',
] as const;

export const CLASSROOM_OBJECTIVE =
  "Discover interconnected clues, decode a four-digit combination, unlock the teacher's drawer, collect the key, and escape.";

export const CLASSROOM_HINTS: readonly ClassroomHintDefinition[] = [
  {
    id: 'blackboard',
    text: 'A quadratic of this shape factors into two parentheses. Find two numbers that multiply to the constant term and add to the middle coefficient.',
  },
  {
    id: 'notebook',
    text: 'The note talks about a numbered volume and a writing system that slides letters along the alphabet.',
  },
  {
    id: 'bookshelf',
    text: 'Only one spine matches the greater root. “Backwards” means walking toward A, not toward Z.',
  },
  {
    id: 'clock',
    text: 'The hour hand does not sit exactly on the hour — minutes pull it partway toward the next number. Compare both hands, then scale the smaller gap.',
  },
  {
    id: 'register',
    text: 'Look at how much each term grows. The jumps themselves form a simple even pattern.',
  },
  {
    id: 'fragments',
    text: 'The joined note lists four sources in a story order. It names kinds of clues, not the finished code.',
  },
  {
    id: 'lock',
    text: 'Each line of the torn note points to one digit you already earned. Enter them in the order the sentences appear.',
  },
];

export const CLASSROOM_HINT_BY_ID: Record<
  ClassroomHintId,
  ClassroomHintDefinition
> = Object.fromEntries(CLASSROOM_HINTS.map((hint) => [hint.id, hint])) as Record<
  ClassroomHintId,
  ClassroomHintDefinition
>;

export const CLASSROOM_BOOKS: readonly ClassroomBookDefinition[] = [
  {
    number: 1,
    title: 'Latin Primer',
    flavor: 'Dusty declensions. Nothing here but forgotten homework.',
    isCipherBook: false,
  },
  {
    number: 2,
    title: 'Eastervale Academy Annals',
    flavor: 'A history of the school. The last page is torn out.',
    isCipherBook: false,
  },
  {
    number: 3,
    title: 'Introductory Chemistry',
    flavor: 'H₂O is water. Unhelpful at midnight.',
    isCipherBook: false,
  },
  {
    number: 4,
    title: 'Pressed Violet Verse',
    flavor: 'A dried flower falls from a poem about waiting.',
    isCipherBook: false,
  },
  {
    number: 5,
    title: 'Hidden Languages',
    flavor: 'A ciphered scrap is tucked between the endpapers.',
    isCipherBook: true,
  },
  {
    number: 6,
    title: 'Blank Ledger',
    flavor: 'Someone counted to ninety-nine and stopped.',
    isCipherBook: false,
  },
  {
    number: 7,
    title: 'Corridor Ghost Stories',
    flavor: 'You shut it quickly. The illustrations stare back.',
    isCipherBook: false,
  },
  {
    number: 8,
    title: 'Attendance 1987',
    flavor: 'Faded names. None of them are yours.',
    isCipherBook: false,
  },
];

export const JOURNAL_LABELS: Record<ClassroomJournalKey, string> = {
  intro: 'Chalk warning on the blackboard',
  blackboard: `Equation: ${CLASSROOM_EQUATION}`,
  notebook: CLASSROOM_NOTEBOOK_INSTRUCTION,
  bookDecoded: 'Decoded book fragment: a three-letter word became a number-word.',
  clock: CLASSROOM_CLOCK_INSTRUCTION,
  register: `Sequence 2, 6, 12, 20, ? — ${CLASSROOM_REGISTER_INSTRUCTION}`,
  fragments: CLASSROOM_ASSEMBLED_INSTRUCTIONS.join(' '),
};

export const MISSING_CLASSROOM_IMAGE_ASSETS = [
  {
    path: '/images/classroom/classroom-interior-1440x900.webp',
    width: 1440,
    height: 900,
    purpose: 'First-person haunted classroom plate',
  },
  {
    path: '/images/classroom/blackboard-960x540.webp',
    width: 960,
    height: 540,
    purpose: 'Close-up slate with chalk equation',
  },
  {
    path: '/images/classroom/notebook-800x560.webp',
    width: 800,
    height: 560,
    purpose: 'Open student notebook pages',
  },
  {
    path: '/images/classroom/bookshelf-720x960.webp',
    width: 720,
    height: 960,
    purpose: 'Eight individually illustrated book spines',
  },
  {
    path: '/images/classroom/clock-512x512.webp',
    width: 512,
    height: 512,
    purpose: 'Antique analogue clock stopped at 2:30',
  },
  {
    path: '/images/classroom/register-900x640.webp',
    width: 900,
    height: 640,
    purpose: 'Attendance register with turning pages',
  },
  {
    path: '/images/classroom/lock-640x420.webp',
    width: 640,
    height: 420,
    purpose: 'Antique four-digit drawer lock',
  },
  {
    path: '/images/classroom/key-256x256.webp',
    width: 256,
    height: 256,
    purpose: 'Glowing classroom key',
  },
  {
    path: '/images/classroom/fragment-a-400x280.webp',
    width: 400,
    height: 280,
    purpose: 'Torn instruction fragment A',
  },
  {
    path: '/images/classroom/fragment-b-400x280.webp',
    width: 400,
    height: 280,
    purpose: 'Torn instruction fragment B',
  },
] as const;

export const MISSING_CLASSROOM_AUDIO_ASSETS = [
  { path: '/audio/classroom-ambience.mp3', purpose: 'Looping haunted classroom bed' },
  { path: '/audio/sfx-chalk.mp3', purpose: 'Chalk scratching' },
  { path: '/audio/sfx-page.mp3', purpose: 'Page turning' },
  { path: '/audio/sfx-clock-tick.mp3', purpose: 'Mechanical ticking' },
  { path: '/audio/sfx-book.mp3', purpose: 'Book sliding and opening' },
  { path: '/audio/sfx-lock-click.mp3', purpose: 'Combination wheel click' },
] as const;

export const CLASSROOM_RIDDLES: readonly ClassroomRiddleDefinition[] = [
  {
    id: 'blackboard',
    hintId: 'blackboard',
    badgeLabel: 'Blackboard Riddle',
    objectName: 'The Blackboard',
    discoveryFlavor:
      'A quadratic equation is chalked in white against the slate — someone left it unsolved.',
    question: `Solve ${CLASSROOM_EQUATION}. What are the two roots?`,
    hint: CLASSROOM_HINTS.find((h) => h.id === 'blackboard')!.text,
    canonicalAnswer: `${CLASSROOM_SMALLER_ROOT} and ${CLASSROOM_GREATER_ROOT}`,
  },
  {
    id: 'notebook',
    hintId: 'notebook',
    badgeLabel: 'Notebook Riddle',
    objectName: 'The Student Notebook',
    discoveryFlavor:
      'A torn note directs you to a numbered volume and a cipher that walks backwards through the alphabet.',
    question: CLASSROOM_NOTEBOOK_INSTRUCTION,
    hint: CLASSROOM_HINTS.find((h) => h.id === 'notebook')!.text,
    canonicalAnswer: CLASSROOM_PLAINTEXT,
  },
  {
    id: 'textbook',
    hintId: 'bookshelf',
    badgeLabel: 'Textbook Riddle',
    objectName: 'The Textbook',
    discoveryFlavor:
      'A ciphered scrap is tucked between the endpapers of book five.',
    question: `The ciphertext reads "${CLASSROOM_CIPHERTEXT}". Move each letter backwards by ${CLASSROOM_SMALLER_ROOT} positions. What word appears?`,
    hint: CLASSROOM_HINTS.find((h) => h.id === 'bookshelf')!.text,
    canonicalAnswer: CLASSROOM_PLAINTEXT,
  },
];

export const CLASSROOM_RIDDLE_BY_ID: Record<
  'blackboard' | 'notebook' | 'textbook',
  ClassroomRiddleDefinition
> = Object.fromEntries(
  CLASSROOM_RIDDLES.map((r) => [r.id, r]),
) as Record<'blackboard' | 'notebook' | 'textbook', ClassroomRiddleDefinition>;
