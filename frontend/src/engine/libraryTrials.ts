// The same deterministic rules are bundled by Next.js and compiled by Express.
export * from '../../../backend/src/engine/libraryTrials';
import type { ArtefactId, BookId, TrialEvent } from '../../../backend/src/engine/libraryTrials';

export interface LibraryTrialDraft {
  startedAt: number | null;
  revealAt: number | null;
  memoryInput: BookId[];
  riddleInput: string;
  slots: (ArtefactId | null)[];
}

export interface LibraryTrialState extends LibraryTrialDraft {
  escapedAt: number | null;
  events: TrialEvent[];
}

export const initialLibraryTrialState: LibraryTrialState = {
  startedAt: null, revealAt: null, escapedAt: null, events: [],
  memoryInput: [], riddleInput: '', slots: [null, null, null, null],
};
