import { ORDERED_CLASSROOM_SEED_PREFIX } from '../engine/classroomPuzzles';
import crypto from 'node:crypto';
import { env } from '../config';
import { evaluateLevelSubmission } from '../engine';
import {
  gameSessionRepository,
  leaderboardRepository,
  levelResultRepository,
  playerRepository,
} from '../repositories';
import type {
  CreateSessionResponse,
  FinalGameResult,
  FinalizeSessionResponse,
  GameSessionRecord,
  GetSessionResponse,
  InventoryItemId,
  LevelId,
  LevelResultRecord,
  LevelScores,
  StoredGameSessionRecord,
  SubmitLevelResultResponse,
} from '../types';
import {
  badRequest,
  clampScore,
  conflict,
  forbidden,
  generateSessionToken,
  getAchievementForScore,
  hashSessionToken,
  notFound,
  validationError,
  withSessionLock,
} from '../utils';
import { getPuzzleValidators } from '../validators';

const ALL_LEVELS: readonly LevelId[] = [1, 2, 3, 4];

const LEVEL_REWARDS: Partial<Record<LevelId, InventoryItemId>> = {
  1: 'classroom_key',
  2: 'library_pass',
  3: 'security_key',
};

function toPublicSession(stored: StoredGameSessionRecord): GameSessionRecord {
  const { sessionTokenHash: _omitted, ...publicSession } = stored;
  return publicSession;
}

function computeTotalScore(levelScores: LevelScores): number {
  return clampScore(
    levelScores[1] + levelScores[2] + levelScores[3] + levelScores[4],
    400,
  );
}

function assertSessionOwnership(
  session: StoredGameSessionRecord,
  authUserId?: string,
): void {
  if (authUserId && session.authUserId !== authUserId) {
    throw forbidden(
      'You do not have access to this game session',
      'SESSION_OWNERSHIP_MISMATCH',
    );
  }
}

export async function createSession(
  playerId: string,
  authUserId?: string,
): Promise<CreateSessionResponse> {
  const player = await playerRepository.findById(playerId);
  if (!player) {
    throw notFound(`Player ${playerId} not found`, 'PLAYER_NOT_FOUND');
  }

  if (authUserId && player.authUserId !== authUserId) {
    throw forbidden(
      'Player profile does not belong to the authenticated user',
      'PLAYER_OWNERSHIP_MISMATCH',
    );
  }

  const sessionId = crypto.randomUUID();
  const sessionToken = generateSessionToken();
  const sessionTokenHash = hashSessionToken(sessionToken);
  const now = Date.now();

  const storedSession: StoredGameSessionRecord = {
    sessionId,
    playerId: player.id,
    authUserId: authUserId ?? player.authUserId ?? null,
    playerName: player.playerName,
    avatarId: player.avatarId,
    status: 'in_progress',
    currentLevel: 1,
    unlockedLevels: [1],
    completedLevels: [],
    levelScores: { 1: 0, 2: 0, 3: 0, 4: 0 },
    levelResults: {},
    totalScore: 0,
    inventory: [],
    mainGateUnlocked: false,
    challengeSeeds: {
      sessionSeed: ORDERED_CLASSROOM_SEED_PREFIX + crypto.randomBytes(16).toString('hex'),
      library: crypto.randomBytes(16).toString('hex'),
    },
    startedAt: now,
    completedAt: null,
    finalResult: null,
    revision: 1,
    gameVersion: env.GAME_VERSION,
    sessionTokenHash,
  };

  const created = await gameSessionRepository.create(storedSession);
  return {
    session: toPublicSession(created),
    sessionToken,
  };
}

export async function getSession(
  sessionId: string,
  authUserId?: string,
): Promise<GetSessionResponse> {
  const stored = await gameSessionRepository.findById(sessionId);
  if (!stored) {
    throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
  }
  assertSessionOwnership(stored, authUserId);

  return { session: toPublicSession(stored) };
}

export async function completeLevel(
  sessionId: string,
  levelId: LevelId,
  input: {
    payload: unknown;
    durationSeconds?: number;
    authUserId?: string;
  },
): Promise<SubmitLevelResultResponse> {
  return withSessionLock(sessionId, async () => {
    const session = await gameSessionRepository.findById(sessionId);
    if (!session) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }
    assertSessionOwnership(session, input.authUserId);

    if (session.status === 'abandoned') {
      throw conflict(
        'Cannot complete a level on an abandoned session',
        'SESSION_ABANDONED',
      );
    }

    const existingResult = session.levelResults[levelId];
    if (session.completedLevels.includes(levelId) && existingResult) {
      return {
        sessionId: session.sessionId,
        levelResult: existingResult,
        levelScores: session.levelScores,
        totalScore: session.totalScore,
        unlockedLevels: session.unlockedLevels,
        completedLevels: session.completedLevels,
        inventory: session.inventory,
        currentLevel: session.currentLevel,
        mainGateUnlocked: session.mainGateUnlocked,
        revision: session.revision,
      };
    }

    if (session.status === 'completed') {
      throw conflict(
        'Cannot submit level results for an already finalized session',
        'SESSION_ALREADY_COMPLETED',
      );
    }

    if (!session.unlockedLevels.includes(levelId)) {
      throw forbidden(
        `Level ${levelId} is locked. Complete previous levels in order first.`,
        'LEVEL_LOCKED',
        { unlockedLevels: session.unlockedLevels, requestedLevel: levelId },
      );
    }

    const validators = getPuzzleValidators(session.gameVersion);
    const schema = validators.byLevel[levelId];
    const parsedPayload = schema.safeParse(input.payload);
    if (!parsedPayload.success) {
      throw validationError(
        `Invalid gameplay submission for level ${levelId}`,
        parsedPayload.error.issues,
      );
    }

    const evaluation = evaluateLevelSubmission(
      session.gameVersion,
      levelId,
      parsedPayload.data,
      levelId === 2 ? session.challengeSeeds.library : session.challengeSeeds.sessionSeed,
    );
    if (!evaluation.ok) {
      throw badRequest(
        evaluation.message,
        'INVALID_GAMEPLAY_SUBMISSION',
        evaluation.details,
      );
    }

    const now = Date.now();
    const score = clampScore(evaluation.result.score, 100);
    const durationSeconds = typeof evaluation.result.metadata?.durationSeconds === 'number' && levelId === 3
      ? evaluation.result.metadata.durationSeconds : input.durationSeconds;

    if (gameSessionRepository.recordLevelCompletionAtomic) {
      const atomicSession =
        await gameSessionRepository.recordLevelCompletionAtomic({
          sessionId,
          levelId,
          score,
          attempts: evaluation.result.attempts,
          penalties: evaluation.result.penalties,
          durationSeconds,
          metadata: evaluation.result.metadata,
        });

      const persistedResult = atomicSession.levelResults[levelId] ?? {
        levelId,
        score,
        completed: true,
        completedAt: now,
        attempts: evaluation.result.attempts,
        penalties: evaluation.result.penalties,
        durationSeconds,
        metadata: evaluation.result.metadata,
      };

      return {
        sessionId: atomicSession.sessionId,
        levelResult: persistedResult,
        levelScores: atomicSession.levelScores,
        totalScore: atomicSession.totalScore,
        unlockedLevels: atomicSession.unlockedLevels,
        completedLevels: atomicSession.completedLevels,
        inventory: atomicSession.inventory,
        currentLevel: atomicSession.currentLevel,
        mainGateUnlocked: atomicSession.mainGateUnlocked,
        revision: atomicSession.revision,
      };
    }

    const levelResult: LevelResultRecord = {
      levelId,
      score,
      completed: true,
      completedAt: now,
      attempts: evaluation.result.attempts,
      penalties: evaluation.result.penalties,
      durationSeconds,
      metadata: evaluation.result.metadata,
    };

    await levelResultRepository.saveResult(sessionId, levelResult);

    const updatedSession = await gameSessionRepository.update(
      sessionId,
      (current) => {
        if (current.completedLevels.includes(levelId)) {
          return current;
        }

        const nextCompletedLevels = [...current.completedLevels, levelId].sort(
          (a, b) => a - b,
        ) as LevelId[];

        const nextUnlockedSet = new Set<LevelId>(current.unlockedLevels);
        let nextCurrentLevel: LevelId = current.currentLevel;
        if (levelId < 4) {
          const nextLevel = (levelId + 1) as LevelId;
          nextUnlockedSet.add(nextLevel);
          nextCurrentLevel = nextLevel;
        }

        const nextLevelScores: LevelScores = {
          ...current.levelScores,
          [levelId]: levelResult.score,
        };

        const nextInventory = [...current.inventory];
        const reward = LEVEL_REWARDS[levelId];
        if (reward && !nextInventory.includes(reward)) {
          nextInventory.push(reward);
        }

        return {
          ...current,
          currentLevel: nextCurrentLevel,
          unlockedLevels: Array.from(nextUnlockedSet).sort(
            (a, b) => a - b,
          ) as LevelId[],
          completedLevels: nextCompletedLevels,
          levelScores: nextLevelScores,
          levelResults: {
            ...current.levelResults,
            [levelId]: levelResult,
          },
          totalScore: computeTotalScore(nextLevelScores),
          inventory: nextInventory,
          mainGateUnlocked: current.mainGateUnlocked || levelId === 4,
          revision: current.revision + 1,
        };
      },
    );

    if (!updatedSession) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }

    return {
      sessionId: updatedSession.sessionId,
      levelResult,
      levelScores: updatedSession.levelScores,
      totalScore: updatedSession.totalScore,
      unlockedLevels: updatedSession.unlockedLevels,
      completedLevels: updatedSession.completedLevels,
      inventory: updatedSession.inventory,
      currentLevel: updatedSession.currentLevel,
      mainGateUnlocked: updatedSession.mainGateUnlocked,
      revision: updatedSession.revision,
    };
  });
}

export async function finalizeSession(
  sessionId: string,
  authUserId?: string,
): Promise<FinalizeSessionResponse> {
  return withSessionLock(sessionId, async () => {
    const session = await gameSessionRepository.findById(sessionId);
    if (!session) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }
    assertSessionOwnership(session, authUserId);

    if (session.status === 'abandoned') {
      throw conflict(
        'Cannot finalize an abandoned session',
        'SESSION_ABANDONED',
      );
    }

    if (session.status === 'completed' && session.finalResult) {
      return {
        session: toPublicSession(session),
        result: session.finalResult,
        alreadyFinalized: true,
      };
    }

    const missingLevels = ALL_LEVELS.filter(
      (lvl) =>
        !session.completedLevels.includes(lvl) || !session.levelResults[lvl],
    );

    if (missingLevels.length > 0) {
      throw badRequest(
        'All four levels must be completed before finalizing the session',
        'INCOMPLETE_SESSION',
        { missingLevels },
      );
    }

    const validatedScores: LevelScores = {
      1: clampScore(session.levelResults[1]!.score, 100),
      2: clampScore(session.levelResults[2]!.score, 100),
      3: clampScore(session.levelResults[3]!.score, 100),
      4: clampScore(session.levelResults[4]!.score, 100),
    };

    const totalScore = computeTotalScore(validatedScores);
    const completedAt = Date.now();
    const durationSeconds = Math.max(
      1,
      Math.floor((completedAt - session.startedAt) / 1000),
    );
    const achievement = getAchievementForScore(totalScore);

    const finalResult: FinalGameResult = {
      sessionId: session.sessionId,
      playerId: session.playerId,
      playerName: session.playerName,
      avatarId: session.avatarId,
      levelScores: validatedScores,
      totalScore,
      durationSeconds,
      startedAt: session.startedAt,
      completedAt,
      achievementId: achievement.id,
      achievementTitle: achievement.title,
      gameVersion: session.gameVersion,
    };

    const finalizedSession = await gameSessionRepository.finalize(
      sessionId,
      finalResult,
      completedAt,
    );

    if (!finalizedSession) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }

    await leaderboardRepository.saveCompletedEntry({
      sessionId: finalResult.sessionId,
      playerId: finalResult.playerId,
      playerName: finalResult.playerName,
      avatarId: finalResult.avatarId,
      levelScores: finalResult.levelScores,
      totalScore: finalResult.totalScore,
      durationSeconds: finalResult.durationSeconds,
      completedAt: finalResult.completedAt,
      achievementTitle: finalResult.achievementTitle,
      gameVersion: finalResult.gameVersion,
    });

    return {
      session: toPublicSession(finalizedSession),
      result: finalResult,
      alreadyFinalized: false,
    };
  });
}

export async function abandonSession(
  sessionId: string,
  authUserId?: string,
): Promise<GetSessionResponse> {
  return withSessionLock(sessionId, async () => {
    const session = await gameSessionRepository.findById(sessionId);
    if (!session) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }
    assertSessionOwnership(session, authUserId);

    if (session.status === 'completed') {
      throw conflict(
        'Cannot abandon an already completed session',
        'SESSION_ALREADY_COMPLETED',
      );
    }

    if (session.status === 'abandoned') {
      return { session: toPublicSession(session) };
    }

    const updated = await gameSessionRepository.update(sessionId, (current) => ({
      ...current,
      status: 'abandoned',
      completedAt: Date.now(),
      revision: current.revision + 1,
    }));

    if (!updated) {
      throw notFound(`Session ${sessionId} not found`, 'SESSION_NOT_FOUND');
    }

    return { session: toPublicSession(updated) };
  });
}
