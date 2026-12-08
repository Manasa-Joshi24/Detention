export const CLASSROOM_PUZZLE_VERSION_SECRET = 'secret';

export type ClassroomPuzzleVersion = 'mvp' | 'secret' | 'dynamic';

export type ClassroomPuzzleId =
  | 'notebook'
  | 'textbook'
  | 'blackboard'
  | 'bookshelf'
  | 'clock'
  | 'register'
  | 'fragments'
  | 'lock';

export type ClassroomHintId =
  | 'blackboard'
  | 'notebook'
  | 'bookshelf'
  | 'clock'
  | 'register'
  | 'fragments'
  | 'lock';

export type ClassroomHotspotId =
  | 'blackboard'
  | 'notebook'
  | 'textbook'
  | 'bookshelf'
  | 'clock'
  | 'register'
  | 'drawer'
  | 'key'
  | 'door'
  | 'window'
  | 'desks';

/** Legacy MVP riddle ids — still accepted when hydrating old saves. */
export type ClassroomRiddleId =
  | 'blackboard'
  | 'notebook'
  | 'textbook'
  | ClassroomPuzzleId
  | ClassroomHintId;

export type ClassroomFragmentId = 'book' | 'register';

export type ClassroomJournalKey =
  | 'intro'
  | 'blackboard'
  | 'notebook'
  | 'bookDecoded'
  | 'clock'
  | 'register'
  | 'fragments';

export type ClassroomActionType =
  | 'enter_classroom'
  | 'intro_complete'
  | 'inspect_clue'
  | 'submit_answer_correct'
  | 'submit_answer_wrong'
  | 'reveal_hint'
  | 'select_book'
  | 'decode_book'
  | 'collect_fragment'
  | 'assemble_fragments'
  | 'rotate_lock'
  | 'submit_lock_wrong'
  | 'submit_lock_correct'
  | 'open_drawer'
  | 'collect_key'
  | 'unlock_door';

export interface ClassroomActionLogEntry {
  type: ClassroomActionType;
  targetId: ClassroomHotspotId | 'classroom' | 'lock' | 'fragments';
  timestamp: number;
  detail: string;
  penalty?: number;
}

export interface ClassroomEvidence {
  smallerRoot: number | null;
  greaterRoot: number | null;
  bookValue: number | null;
  clockDigit: number | null;
  registerDigit: number | null;
  decodedMessage: string | null;
}

export interface ClassroomState {
  puzzleVersion: ClassroomPuzzleVersion;
  /** Session seed fixes this room's generated puzzles across refreshes and retries. */
  puzzleSeed: string;
  startedAt: number | null;
  completedAt: number | null;
  activeHotspot: ClassroomHotspotId | null;
  introComplete: boolean;
  discoveredIds: ClassroomHotspotId[];
  solvedIds: ClassroomPuzzleId[];
  hintedIds: ClassroomHintId[];
  journalKeys: ClassroomJournalKey[];
  fragmentsCollected: ClassroomFragmentId[];
  fragmentsAssembled: boolean;
  selectedBook: number | null;
  decoderShift: number;
  lockDigits: [number, number, number, number];
  evidence: ClassroomEvidence;
  wrongAnswers: number;
  drawerUnlocked: boolean;
  drawerOpened: boolean;
  keyCollected: boolean;
  doorUnlocked: boolean;
  completed: boolean;
  submittedAnswers?: Record<string, string>;
  actionHistory: ClassroomActionLogEntry[];
}

export type ClassroomFeedbackKind = 'success' | 'error' | 'warning' | 'info';

export interface ClassroomActionResult {
  ok: boolean;
  state: ClassroomState;
  message: string;
  feedbackKind: ClassroomFeedbackKind;
  penaltyApplied: number;
  alreadySolved?: boolean;
  newlyCompleted?: boolean;
  finalScore?: number;
}

export interface ClassroomHintDefinition {
  id: ClassroomHintId;
  text: string;
}

export interface ClassroomBookDefinition {
  number: number;
  title: string;
  flavor: string;
  isCipherBook: boolean;
}

export interface ClassroomRiddleDefinition {
  id: 'blackboard' | 'notebook' | 'textbook';
  hintId: ClassroomHintId;
  badgeLabel: string;
  objectName: string;
  discoveryFlavor: string;
  question: string;
  hint: string;
  canonicalAnswer: string;
}
