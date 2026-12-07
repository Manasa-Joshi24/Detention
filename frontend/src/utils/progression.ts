import type { GameState, LevelId, RoomVisualState } from '@/types';

export function getRoomVisualState(
  levelId: LevelId,
  currentLevel: LevelId,
  unlockedLevels: readonly LevelId[],
  completedLevels: readonly LevelId[],
): RoomVisualState {
  if (completedLevels.includes(levelId)) {
    return 'completed';
  }
  if (!unlockedLevels.includes(levelId)) {
    return 'locked';
  }
  if (levelId === currentLevel) {
    return 'active';
  }
  return 'unlocked';
}

export function getCompletionPercentage(
  completedLevels: readonly LevelId[],
  totalRooms = 4,
): number {
  if (totalRooms <= 0) return 0;
  const clamped = Math.max(0, Math.min(completedLevels.length, totalRooms));
  return Math.round((clamped / totalRooms) * 100);
}

export function hasRegisteredSession(
  state: Pick<GameState, 'sessionId' | 'playerName' | 'gameStatus'>,
): boolean {
  return Boolean(
    state.sessionId &&
      state.playerName.trim().length >= 2 &&
      (state.gameStatus === 'in_progress' || state.gameStatus === 'completed'),
  );
}

export function hasActiveUnfinishedSession(
  state: Pick<GameState, 'sessionId' | 'playerName' | 'gameStatus'>,
): boolean {
  return Boolean(
    state.sessionId &&
      state.playerName.trim().length >= 2 &&
      state.gameStatus === 'in_progress',
  );
}

export function getResumeRoute(
  state: Pick<
    GameState,
    'sessionId' | 'playerName' | 'gameStatus' | 'introCompleted'
  > &
    Partial<Pick<GameState, 'mainGateUnlocked' | 'finalResult'>>,
): '/register' | '/introduction' | '/map' | '/escape' | '/results' {
  if (!hasRegisteredSession(state)) {
    return '/register';
  }
  if (state.gameStatus === 'completed' || state.finalResult) {
    return '/results';
  }
  if (state.mainGateUnlocked) {
    return '/escape';
  }
  return state.introCompleted ? '/map' : '/introduction';
}

export function createLocalPlayerId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `player_${globalThis.crypto.randomUUID()}`;
  }
  const timestamp = Date.now().toString(36);
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return `player_${timestamp}_${randomSuffix}`;
}

export function createLocalSessionId(): string {
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return `detention_${globalThis.crypto.randomUUID()}`;
  }
  const timestamp = Date.now().toString(36);
  const randomSuffix = Math.random().toString(36).slice(2, 10);
  return `detention_${timestamp}_${randomSuffix}`;
}
