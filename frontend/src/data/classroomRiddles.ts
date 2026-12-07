import type { ClassroomRiddleDefinition, ClassroomRiddleId } from '@/types';

export const CLASSROOM_MAX_SCORE = 100;
export const CLASSROOM_WRONG_ANSWER_PENALTY = 5;
export const CLASSROOM_HINT_PENALTY = 5;
export const CLASSROOM_MAX_ANSWER_LENGTH = 100;

export const CLASSROOM_RIDDLES: readonly ClassroomRiddleDefinition[] = [
  {
    id: 'blackboard',
    objectName: 'Blackboard',
    badgeLabel: 'Blackboard Clue',
    question: 'What has hands but cannot clap?',
    hint: 'Look up toward the silent midnight timepiece mounted above the board.',
    acceptedAnswers: ['clock', 'a clock'],
    canonicalAnswer: 'Clock',
    discoveryFlavor:
      'Chalk dust drifts across the slate board, revealing a glowing handwritten riddle.',
  },
  {
    id: 'notebook',
    objectName: 'Student Notebook',
    badgeLabel: 'Notebook Clue',
    question: 'What has many keys but cannot open a door?',
    hint: 'Think of a musical instrument from the auditorium with black and white keys.',
    acceptedAnswers: ['piano', 'a piano'],
    canonicalAnswer: 'Piano',
    discoveryFlavor:
      'An open spiral notebook on the front desk carries an urgent inked riddle.',
  },
  {
    id: 'textbook',
    objectName: 'School Textbook',
    badgeLabel: 'Textbook Clue',
    question: 'What gets wetter as it dries?',
    hint: 'Used in the locker room after rain or swimming to dry yourself off.',
    acceptedAnswers: ['towel', 'a towel'],
    canonicalAnswer: 'Towel',
    discoveryFlavor:
      'A heavy textbook lies open by the window, its margin circled in faint violet ink.',
  },
];

export const CLASSROOM_RIDDLE_BY_ID: Record<
  ClassroomRiddleId,
  ClassroomRiddleDefinition
> = {
  blackboard: CLASSROOM_RIDDLES[0],
  notebook: CLASSROOM_RIDDLES[1],
  textbook: CLASSROOM_RIDDLES[2],
};

export const MISSING_CLASSROOM_IMAGE_ASSETS = [
  '/images/level1-classroom.webp',
] as const;
