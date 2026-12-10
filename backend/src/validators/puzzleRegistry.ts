import { z } from 'zod';
import type { LevelId } from '../types';
import { CORRIDOR_HUNT_VERSION, huntCommands, HUNT_MAX_RUNS, HUNT_MAX_TICKS } from '../engine/corridorHunt';
import { artefactIds, bookIds, LIBRARY_TRIALS_VERSION } from '../engine/libraryTrials';
import { LAB_EVENT_LIMIT, LAB_EXPERIMENT_VERSION } from '../engine/laboratoryExperiment';
import {
  CLASSROOM_SECRET_GAME_VERSION,
  CLASSROOM_DYNAMIC_GAME_VERSION,
  DEFAULT_GAME_VERSION,
  MVP_GAME_VERSION,
} from './common';

export interface PuzzleValidatorSet {
  version: string;
  classroom: z.ZodTypeAny;
  library: z.ZodTypeAny;
  corridor: z.ZodTypeAny;
  laboratory: z.ZodTypeAny;
  byLevel: Record<LevelId, z.ZodTypeAny>;
}

const classroomMvpPayloadSchema = z.object({
  answers: z.object({
    blackboard: z.string().trim().min(1).max(100),
    notebook: z.string().trim().min(1).max(100),
    textbook: z.string().trim().min(1).max(100),
  }),
  wrongAnswers: z.number().int().min(0).max(500).optional(),
  hintsUsed: z
    .union([
      z.number().int().min(0).max(3),
      z.array(z.enum(['blackboard', 'notebook', 'textbook'])).max(3),
    ])
    .optional(),
  drawerOpened: z.boolean(),
  keyCollected: z.boolean(),
  doorUnlocked: z.boolean(),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
});

const librarySymbolSchema = z.enum([
  'star',
  'moon',
  'diamond',
  'clover',
  'triangle',
  'circle',
]);

const libraryMvpPayloadSchema = z.object({
  rounds: z
    .array(
      z.object({
        round: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        seed: z.string().trim().min(1).max(128).optional(),
        targetSequence: z.array(librarySymbolSchema).min(3).max(5).optional(),
        submittedSequence: z.array(librarySymbolSchema).min(3).max(5),
      }),
    )
    .length(3),
  incorrectAttempts: z.number().int().min(0).max(500).optional(),
  timeoutCount: z.number().int().min(0).max(500).optional(),
  doorExited: z.boolean().optional(),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
});

const corridorMvpPayloadSchema = z.object({
  moves: z.array(z.enum(['up', 'down', 'left', 'right'])).min(1).max(200),
  failedAttempts: z.number().int().min(0).max(500).optional(),
  includeChangingWall: z.boolean().optional(),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
});

const laboratoryMvpPayloadSchema = z.object({
  rotations: z
    .array(
      z.object({
        row: z.number().int().min(0).max(4),
        col: z.number().int().min(0).max(4),
      }),
    )
    .max(8)
    .optional(),
  mirrorStates: z.record(z.string(), z.enum(['/', '\\'])).optional(),
  rotationsUsed: z.number().int().min(0).max(8).optional(),
  failedAttempts: z.number().int().min(0).max(500).optional(),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
});

const classroomSecretHintSchema = z.enum([
  'blackboard',
  'notebook',
  'bookshelf',
  'clock',
  'register',
  'fragments',
  'lock',
]);

const classroomSecretPayloadSchema = z.object({
  puzzleVersion: z.literal('secret'),
  roots: z.object({
    smaller: z.number().int().nullable(),
    greater: z.number().int().nullable(),
  }),
  decodedMessage: z.string().trim().min(1).max(32).nullable(),
  bookValue: z.number().int().nullable(),
  clockDigit: z.number().int().nullable(),
  registerMissingNumber: z.number().int(),
  registerDigit: z.number().int().nullable(),
  fragmentsAssembled: z.boolean(),
  combination: z.string().trim().min(4).max(8),
  discoveredIds: z.array(z.string().trim().max(32)).max(20).optional(),
  solvedIds: z.array(z.string().trim().max(32)).max(12).optional(),
  hintedIds: z
    .union([
      z.number().int().min(0).max(7),
      z.array(classroomSecretHintSchema).max(7),
    ])
    .optional(),
  wrongAnswers: z.number().int().min(0).max(500).optional(),
  drawerOpened: z.boolean(),
  keyCollected: z.boolean(),
  doorUnlocked: z.boolean(),
  durationSeconds: z.number().int().min(0).max(86400).optional(),
});
const classroomDynamicPayloadSchema = classroomSecretPayloadSchema.extend({
  puzzleVersion: z.literal('dynamic'),
  puzzleSeed: z.string().trim().min(1).max(128),
});

const mvpValidatorSet: PuzzleValidatorSet = {
  version: MVP_GAME_VERSION,
  classroom: classroomMvpPayloadSchema,
  library: libraryMvpPayloadSchema,
  corridor: corridorMvpPayloadSchema,
  laboratory: laboratoryMvpPayloadSchema,
  byLevel: {
    1: classroomMvpPayloadSchema,
    2: libraryMvpPayloadSchema,
    3: corridorMvpPayloadSchema,
    4: laboratoryMvpPayloadSchema,
  },
};

const secretValidatorSet: PuzzleValidatorSet = {
  version: CLASSROOM_SECRET_GAME_VERSION,
  classroom: classroomSecretPayloadSchema,
  library: libraryMvpPayloadSchema,
  corridor: corridorMvpPayloadSchema,
  laboratory: laboratoryMvpPayloadSchema,
  byLevel: {
    1: classroomSecretPayloadSchema,
    2: libraryMvpPayloadSchema,
    3: corridorMvpPayloadSchema,
    4: laboratoryMvpPayloadSchema,
  },
};

const dynamicValidatorSet: PuzzleValidatorSet = {
  version: CLASSROOM_DYNAMIC_GAME_VERSION,
  classroom: classroomDynamicPayloadSchema,
  library: libraryMvpPayloadSchema,
  corridor: corridorMvpPayloadSchema,
  laboratory: laboratoryMvpPayloadSchema,
  byLevel: {
    1: classroomDynamicPayloadSchema,
    2: libraryMvpPayloadSchema,
    3: corridorMvpPayloadSchema,
    4: laboratoryMvpPayloadSchema,
  },
};

const libraryTrialsSchema = z.object({
  events: z.array(z.discriminatedUnion('type', [
    z.object({ type: z.literal('observe') }),
    z.object({ type: z.literal('memory'), order: z.array(z.enum(bookIds)).length(6) }),
    z.object({ type: z.literal('answer'), value: z.string().trim().min(1).max(240) }),
    z.object({ type: z.literal('next-riddle') }),
    z.object({ type: z.literal('hint') }),
    z.object({ type: z.literal('arrange'), order: z.array(z.enum(artefactIds)).length(4) }),
    z.object({ type: z.literal('collect') }),
    z.object({ type: z.literal('exit') }),
  ])).max(1000),
});

const huntPayloadSchema = z.object({
  runs: z.array(z.tuple([
    z.number().int().min(1).max(HUNT_MAX_TICKS), z.number().int().min(0).max(huntCommands.length - 1),
  ])).min(1).max(HUNT_MAX_RUNS),
});

const laboratoryExperimentSchema = z.object({
  events: z.array(z.discriminatedUnion('type', [
    z.object({ type: z.literal('hint') }),
    z.object({ type: z.literal('circuit'), angles: z.array(z.number().int().min(0).max(3)).length(36) }),
    z.object({ type: z.literal('chemistry'), quantities: z.array(z.number().int().nonnegative()).length(4) }),
    z.object({ type: z.literal('optics'), angles: z.array(z.number().int().min(0).max(1)).max(64) }),
  ])).min(1).max(LAB_EVENT_LIMIT),
});

const libraryValidatorSet: PuzzleValidatorSet = {
  ...dynamicValidatorSet,
  version: LIBRARY_TRIALS_VERSION,
  library: libraryTrialsSchema,
  byLevel: { ...dynamicValidatorSet.byLevel, 2: libraryTrialsSchema },
};

const corridorValidatorSet: PuzzleValidatorSet = {
  ...libraryValidatorSet,
  version: CORRIDOR_HUNT_VERSION,
  corridor: huntPayloadSchema,
  byLevel: { ...libraryValidatorSet.byLevel, 3: huntPayloadSchema },
};

export const PUZZLE_VALIDATOR_REGISTRY: Record<string, PuzzleValidatorSet> = {
  [MVP_GAME_VERSION]: mvpValidatorSet,
  [CLASSROOM_SECRET_GAME_VERSION]: secretValidatorSet,
  [CLASSROOM_DYNAMIC_GAME_VERSION]: dynamicValidatorSet,
  [LIBRARY_TRIALS_VERSION]: libraryValidatorSet,
  [CORRIDOR_HUNT_VERSION]: corridorValidatorSet,
  [LAB_EXPERIMENT_VERSION]: {
    ...corridorValidatorSet,
    version: LAB_EXPERIMENT_VERSION,
    laboratory: laboratoryExperimentSchema,
    byLevel: { ...corridorValidatorSet.byLevel, 4: laboratoryExperimentSchema },
  },
};

export function hasPuzzleVersion(version: string): boolean {
  return Object.prototype.hasOwnProperty.call(
    PUZZLE_VALIDATOR_REGISTRY,
    version
  );
}

export function getPuzzleValidators(
  version: string = DEFAULT_GAME_VERSION
): PuzzleValidatorSet {
  const validatorSet = PUZZLE_VALIDATOR_REGISTRY[version];
  if (!validatorSet) {
    throw new Error(`Unsupported puzzle version: ${version}`);
  }
  return validatorSet;
}
