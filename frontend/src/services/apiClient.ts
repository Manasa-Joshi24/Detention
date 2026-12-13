import type {
  AvatarId,
  FinalGameResult,
  GameStatus,
  InventoryItemId,
  LeaderboardPeriod,
  LeaderboardSnapshot,
  LevelId,
  LevelScores,
} from '@/types';
import {
  ensureAnonymousSession,
  refreshSupabaseAccessToken,
} from './supabaseClient';

export interface BackendPlayerRecord {
  id: string;
  authUserId?: string | null;
  playerName: string;
  normalizedName: string;
  avatarId: AvatarId;
  createdAt: number;
  updatedAt: number;
}

export interface BackendAvatarFallback {
  requested: AvatarId;
  applied: AvatarId;
}

export interface BackendChallengeSeeds {
  sessionSeed: string;
  library: string;
}

export interface BackendLevelResultRecord {
  levelId: LevelId;
  score: number;
  completed: boolean;
  completedAt: number | null;
  attempts: number;
  penalties: number;
  durationSeconds?: number;
  metadata?: Record<string, unknown>;
}

export interface BackendGameSessionRecord {
  sessionId: string;
  playerId: string;
  authUserId?: string | null;
  playerName: string;
  avatarId: AvatarId;
  status: GameStatus;
  currentLevel: LevelId;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  levelScores: LevelScores;
  levelResults: Partial<Record<LevelId, BackendLevelResultRecord>>;
  totalScore: number;
  inventory: InventoryItemId[];
  mainGateUnlocked: boolean;
  challengeSeeds: BackendChallengeSeeds;
  startedAt: number;
  completedAt: number | null;
  finalResult: FinalGameResult | null;
  revision: number;
  gameVersion: string;
}

export interface BackendCompleteLevelResponse {
  sessionId: string;
  levelResult: BackendLevelResultRecord;
  levelScores: LevelScores;
  totalScore: number;
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  inventory: InventoryItemId[];
  currentLevel: LevelId;
  mainGateUnlocked: boolean;
  revision: number;
}

export interface BackendFinalizeResponse {
  session: BackendGameSessionRecord;
  result: FinalGameResult;
  alreadyFinalized: boolean;
}

export interface BackendLeaderboardResponse extends LeaderboardSnapshot {
  gameVersion: string;
  generatedAt: number;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly isNetworkError: boolean;
  public readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    code: string,
    isNetworkError = false,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.details = details;
  }
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  const base =
    configured && configured.length > 0 ? configured : 'http://localhost:5000';
  return base.replace(/\/+$/, '').replace(/\/api$/, '');
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
    requireAuth?: boolean;
    cache?: RequestCache;
    signal?: AbortSignal;
  } = {},
): Promise<T> {
  const { method = 'GET', body, requireAuth = false } = options;
  const url = `${getApiBaseUrl()}${path}`;

  const execute = async (token?: string): Promise<Response> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    try {
      return await fetch(url, {
        method,
        headers,
        cache: options.cache,
        signal: options.signal,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Network error while contacting the game server.';
      throw new ApiClientError(
        `Unable to reach the game server (${msg}). Please check your connection and try again.`,
        0,
        'NETWORK_ERROR',
        true,
      );
    }
  };

  let accessToken: string | undefined;
  if (requireAuth) {
    const session = await ensureAnonymousSession();
    accessToken = session.accessToken;
  }

  let response = await execute(accessToken);

  if (requireAuth && response.status === 401) {
    const refreshedToken = await refreshSupabaseAccessToken();
    response = await execute(refreshedToken);
  }

  let parsed: {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string; details?: unknown };
  } | null = null;

  try {
    parsed = await response.json();
  } catch {
    throw new ApiClientError(
      `Server returned an invalid response (HTTP ${response.status}).`,
      response.status,
      'INVALID_SERVER_RESPONSE',
      false,
    );
  }

  if (!response.ok || !parsed?.success || parsed.data === undefined) {
    throw new ApiClientError(
      parsed?.error?.message ?? `Request failed (HTTP ${response.status}).`,
      response.status,
      parsed?.error?.code ?? 'API_ERROR',
      false,
      parsed?.error?.details,
    );
  }

  return parsed.data;
}

export const apiClient = {
  registerPlayer(input: {
    playerName: string;
    avatarId: AvatarId;
  }): Promise<{ player: BackendPlayerRecord; avatarFallback?: BackendAvatarFallback }> {
    return apiRequest('/api/players', {
      method: 'POST',
      body: input,
      requireAuth: true,
    });
  },

  createSession(playerId: string): Promise<{
    session: BackendGameSessionRecord;
  }> {
    return apiRequest('/api/sessions', {
      method: 'POST',
      body: { playerId },
      requireAuth: true,
    });
  },

  getSession(sessionId: string): Promise<{
    session: BackendGameSessionRecord;
  }> {
    return apiRequest(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'GET',
      requireAuth: true,
    });
  },

  completeLevel(
    sessionId: string,
    levelId: LevelId,
    input: {
      payload: Record<string, unknown>;
      durationSeconds?: number;
      idempotencyKey?: string;
    },
  ): Promise<BackendCompleteLevelResponse> {
    return apiRequest(
      `/api/sessions/${encodeURIComponent(sessionId)}/levels/${levelId}/complete`,
      {
        method: 'POST',
        body: input,
        requireAuth: true,
      },
    );
  },

  finalizeSession(sessionId: string): Promise<BackendFinalizeResponse> {
    return apiRequest(
      `/api/sessions/${encodeURIComponent(sessionId)}/finalize`,
      {
        method: 'POST',
        body: {},
        requireAuth: true,
      },
    );
  },

  abandonSession(
    sessionId: string,
    reason?: string,
  ): Promise<{ session: BackendGameSessionRecord }> {
    return apiRequest(
      `/api/sessions/${encodeURIComponent(sessionId)}/abandon`,
      {
        method: 'POST',
        body: reason ? { reason } : {},
        requireAuth: true,
      },
    );
  },

  getLeaderboard(
    limit = 50,
    playerId?: string | null,
    sessionId?: string | null,
    options: { offset?: number; period?: LeaderboardPeriod; signal?: AbortSignal } = {},
  ): Promise<BackendLeaderboardResponse> {
    const params = new URLSearchParams({
      limit: String(Math.max(1, Math.min(50, limit))),
      offset: String(options.offset ?? 0),
    });
    if (options.period) params.set('period', options.period);
    if (playerId) params.set('playerId', playerId);
    if (sessionId) params.set('sessionId', sessionId);
    return apiRequest(`/api/leaderboard?${params.toString()}`, {
      method: 'GET',
      requireAuth: Boolean(playerId && sessionId),
      cache: 'no-store',
      signal: options.signal,
    });
  },
};
