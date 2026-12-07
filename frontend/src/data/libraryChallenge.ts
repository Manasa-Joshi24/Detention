import type {
  LibraryRoundConfig,
  LibraryRoundNumber,
  LibrarySymbolDefinition,
  LibrarySymbolId,
} from '@/types';

export const LIBRARY_MAX_SCORE = 100;
export const LIBRARY_PENALTY_POINTS = 10;
export const LIBRARY_READY_SECONDS = 3;
export const LIBRARY_TOTAL_ROUNDS = 3;

export const LIBRARY_ROUND_CONFIGS: readonly LibraryRoundConfig[] = [
  {
    round: 1,
    sequenceLength: 3,
    memoriseSeconds: 3,
    answerSeconds: 20,
    label: 'Round 1 of 3 • 3 Symbols',
  },
  {
    round: 2,
    sequenceLength: 4,
    memoriseSeconds: 4,
    answerSeconds: 20,
    label: 'Round 2 of 3 • 4 Symbols',
  },
  {
    round: 3,
    sequenceLength: 5,
    memoriseSeconds: 5,
    answerSeconds: 25,
    label: 'Round 3 of 3 • 5 Symbols',
  },
];

export const LIBRARY_ROUND_BY_NUMBER: Record<
  LibraryRoundNumber,
  LibraryRoundConfig
> = {
  1: LIBRARY_ROUND_CONFIGS[0],
  2: LIBRARY_ROUND_CONFIGS[1],
  3: LIBRARY_ROUND_CONFIGS[2],
};

export const LIBRARY_SYMBOLS: readonly LibrarySymbolDefinition[] = [
  {
    id: 'star',
    name: 'Star',
    colorToken: 'gold',
    borderClass: 'border-gold/60 hover:border-gold',
    textClass: 'text-gold',
    glowClass: 'shadow-[0_0_18px_rgba(251,191,36,0.22)]',
    activeBgClass: 'bg-gold-container/50 border-gold',
  },
  {
    id: 'moon',
    name: 'Moon',
    colorToken: 'primary',
    borderClass: 'border-primary/60 hover:border-primary',
    textClass: 'text-on-primary-container',
    glowClass: 'shadow-[0_0_18px_rgba(168,85,247,0.25)]',
    activeBgClass: 'bg-primary-container/60 border-primary',
  },
  {
    id: 'diamond',
    name: 'Diamond',
    colorToken: 'secondary',
    borderClass: 'border-secondary/60 hover:border-secondary',
    textClass: 'text-on-secondary-container',
    glowClass: 'shadow-[0_0_18px_rgba(99,102,241,0.22)]',
    activeBgClass: 'bg-secondary-container/60 border-secondary',
  },
  {
    id: 'triangle',
    name: 'Triangle',
    colorToken: 'warning',
    borderClass: 'border-warning/60 hover:border-warning',
    textClass: 'text-on-warning-container',
    glowClass: 'shadow-[0_0_18px_rgba(245,158,11,0.22)]',
    activeBgClass: 'bg-warning-container/60 border-warning',
  },
  {
    id: 'clover',
    name: 'Clover',
    colorToken: 'success',
    borderClass: 'border-success/60 hover:border-success',
    textClass: 'text-on-success-container',
    glowClass: 'shadow-[0_0_18px_rgba(34,197,94,0.22)]',
    activeBgClass: 'bg-success-container/60 border-success',
  },
  {
    id: 'circle',
    name: 'Circle',
    colorToken: 'danger',
    borderClass: 'border-danger/60 hover:border-danger',
    textClass: 'text-on-danger-container',
    glowClass: 'shadow-[0_0_18px_rgba(239,68,68,0.22)]',
    activeBgClass: 'bg-danger-container/60 border-danger',
  },
];

export const LIBRARY_SYMBOL_IDS: readonly LibrarySymbolId[] =
  LIBRARY_SYMBOLS.map((s) => s.id);

export const LIBRARY_SYMBOL_BY_ID: Record<
  LibrarySymbolId,
  LibrarySymbolDefinition
> = {
  star: LIBRARY_SYMBOLS[0],
  moon: LIBRARY_SYMBOLS[1],
  diamond: LIBRARY_SYMBOLS[2],
  triangle: LIBRARY_SYMBOLS[3],
  clover: LIBRARY_SYMBOLS[4],
  circle: LIBRARY_SYMBOLS[5],
};

export const LIBRARY_NARRATIVE = {
  storyline:
    'You escaped the classroom, but the library door suddenly slammed shut behind you. A mysterious ghost appears between the whispering bookshelves.',
  ghostDialogue:
    'To continue your journey, you must remember what the forgotten books reveal. Prove your memory across three trials, and I shall let you pass.',
  roundSuccessDialogue: {
    1: 'Impressive recall, student. The pages stir—prepare for a four-symbol enchantment.',
    2: 'Your memory cuts through the midnight mist. One final five-symbol trial remains.',
    3: 'Every forgotten seal resonates! Take the Library Pass—the corridor door is now unbarred.',
  },
  failureDialogue:
    'The spectral glyphs scatter into darkness (-10 pts). Focus and watch the next sequence carefully.',
  timeoutDialogue:
    'The hourglass ran out before you finished (-10 pts). Gather your focus and try a fresh sequence.',
} as const;

export const MISSING_LIBRARY_IMAGE_ASSETS = [
  '/images/level2-library.webp',
] as const;
