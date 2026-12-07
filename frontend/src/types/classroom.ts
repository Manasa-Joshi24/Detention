export type ClassroomRiddleId = 'blackboard' | 'notebook' | 'textbook';

export type ClassroomHotspotId =
  | ClassroomRiddleId
  | 'drawer'
  | 'key'
  | 'door';

export type ClassroomActionType =
  | 'enter_classroom'
  | 'inspect_clue'
  | 'submit_answer_correct'
  | 'submit_answer_wrong'
  | 'reveal_hint'
  | 'open_drawer'
  | 'collect_key'
  | 'unlock_door';

export interface ClassroomActionLogEntry {
  type: ClassroomActionType;
  targetId: ClassroomHotspotId | 'classroom';
  timestamp: number;
  detail: string;
  penalty?: number;
}

export interface ClassroomRiddleDefinition {
  id: ClassroomRiddleId;
  objectName: string;
  badgeLabel: string;
  question: string;
  hint: string;
  acceptedAnswers: readonly string[];
  canonicalAnswer: string;
  discoveryFlavor: string;
}

export interface ClassroomState {
  startedAt: number | null;
  completedAt: number | null;
  activeHotspot: ClassroomHotspotId | null;
  discoveredIds: ClassroomRiddleId[];
  solvedIds: ClassroomRiddleId[];
  hintedIds: ClassroomRiddleId[];
  wrongAnswers: number;
  drawerUnlocked: boolean;
  drawerOpened: boolean;
  keyCollected: boolean;
  doorUnlocked: boolean;
  completed: boolean;
  submittedAnswers?: Partial<Record<ClassroomRiddleId, string>>;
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
