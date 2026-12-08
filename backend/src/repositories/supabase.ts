import { getSupabaseAdminClient, getSupabasePublicClient } from '../config';
import type {
  AvatarId,
  ChallengeSeeds,
  FinalGameResult,
  GameStatus,
  InventoryItemId,
  LeaderboardEntry,
  LevelId,
  LevelResultRecord,
  LevelScores,
  PlayerRecord,
  RankedLeaderboardEntry,
  StoredGameSessionRecord,
} from '../types';
import { internalError } from '../utils';
import type {
  AtomicLevelCompletionInput,
  GameSessionRepository,
  GameSessionUpdater,
  LeaderboardRepository,
  LevelResultRepository,
  PlayerRepository,
} from './interfaces';
import { AvatarNotSupportedError } from './errors';

interface DbPlayerRow {
  id: string;
  auth_user_id: string | null;
  player_name: string;
  normalized_name: string;
  avatar_id: AvatarId;
  created_at: string;
  updated_at: string;
}

interface DbGameSessionRow {
  id: string;
  player_id: string;
  auth_user_id: string | null;
  player_name: string;
  avatar_id: AvatarId;
  status: GameStatus;
  current_level: number;
  unlocked_levels: number[];
  completed_levels: number[];
  level_scores: Record<string, number>;
  total_score: number;
  inventory: string[];
  main_gate_unlocked: boolean;
  challenge_seeds: ChallengeSeeds;
  game_version: string;
  session_token_hash: string | null;
  duration_seconds: number | null;
  achievement_id: string | null;
  achievement_title: string | null;
  final_result: FinalGameResult | null;
  revision: number;
  started_at: string;
  completed_at: string | null;
}

interface DbLevelResultRow {
  id: string;
  session_id: string;
  player_id: string;
  level_id: number;
  score: number;
  completed: boolean;
  attempts: number;
  penalties: number;
  duration_seconds: number | null;
  metadata: Record<string, unknown> | null;
  completed_at: string | null;
}

interface DbPublicLeaderboardRow {
  rank: number;
  player_name: string;
  avatar_id: AvatarId;
  level_scores: Record<string, number>;
  total_score: number;
  duration_seconds: number;
  completed_at: string;
  achievement_title: string;
  game_version: string;
}

function mapPlayerRow(row: DbPlayerRow): PlayerRecord {
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    playerName: row.player_name,
    normalizedName: row.normalized_name,
    avatarId: row.avatar_id,
    createdAt: Date.parse(row.created_at),
    updatedAt: Date.parse(row.updated_at),
  };
}

interface DatabaseErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

function databaseError(message: string, error: DatabaseErrorLike | null): Error {
  return internalError(message, 'DATABASE_ERROR', error
    ? {
        databaseCode: error.code,
        databaseMessage: error.message,
        databaseDetails: error.details,
        databaseHint: error.hint,
      }
    : undefined);
}

function isAvatarConstraintError(error: DatabaseErrorLike | null): boolean {
  if (!error) {
    return false;
  }
  const composed = `${error.message ?? ''} ${error.details ?? ''}`;
  return error.code === '23514' && /chk_(players|sessions)_avatar_id|avatar_id/i.test(composed);
}

function mapLevelScores(raw: Record<string, number> | null | undefined): LevelScores {
  return {
    1: Number(raw?.['1'] ?? 0),
    2: Number(raw?.['2'] ?? 0),
    3: Number(raw?.['3'] ?? 0),
    4: Number(raw?.['4'] ?? 0),
  };
}

function mapLevelResultRow(row: DbLevelResultRow): LevelResultRecord {
  return {
    levelId: row.level_id as LevelId,
    score: row.score,
    completed: row.completed,
    completedAt: row.completed_at ? Date.parse(row.completed_at) : null,
    attempts: row.attempts,
    penalties: row.penalties,
    durationSeconds: row.duration_seconds ?? undefined,
    metadata: row.metadata ?? undefined,
  };
}

function mapSessionRow(
  row: DbGameSessionRow,
  levelResultsRows: DbLevelResultRow[] = [],
): StoredGameSessionRecord {
  const levelResults: Partial<Record<LevelId, LevelResultRecord>> = {};
  for (const lr of levelResultsRows) {
    levelResults[lr.level_id as LevelId] = mapLevelResultRow(lr);
  }

  return {
    sessionId: row.id,
    playerId: row.player_id,
    authUserId: row.auth_user_id,
    playerName: row.player_name,
    avatarId: row.avatar_id,
    status: row.status,
    currentLevel: row.current_level as LevelId,
    unlockedLevels: (row.unlocked_levels ?? [1]) as LevelId[],
    completedLevels: (row.completed_levels ?? []) as LevelId[],
    levelScores: mapLevelScores(row.level_scores),
    levelResults,
    totalScore: row.total_score,
    inventory: (row.inventory ?? []) as InventoryItemId[],
    mainGateUnlocked: row.main_gate_unlocked,
    challengeSeeds: row.challenge_seeds,
    startedAt: Date.parse(row.started_at),
    completedAt: row.completed_at ? Date.parse(row.completed_at) : null,
    finalResult: row.final_result ?? null,
    revision: row.revision,
    gameVersion: row.game_version,
    sessionTokenHash: row.session_token_hash ?? '',
  };
}

export class SupabasePlayerRepository implements PlayerRepository {
  async create(player: PlayerRecord): Promise<PlayerRecord> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('players')
      .insert({
        id: player.id,
        auth_user_id: player.authUserId ?? null,
        player_name: player.playerName,
        normalized_name: player.normalizedName,
        avatar_id: player.avatarId,
      })
      .select('*')
      .single<DbPlayerRow>();

    if (error || !data) {
      if (isAvatarConstraintError(error)) {
        throw new AvatarNotSupportedError(player.avatarId, error);
      }
      throw databaseError('Failed to persist player profile in Supabase', error);
    }

    return mapPlayerRow(data);
  }

  async update(player: PlayerRecord): Promise<PlayerRecord | null> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('players')
      .update({
        player_name: player.playerName,
        normalized_name: player.normalizedName,
        avatar_id: player.avatarId,
        updated_at: new Date(player.updatedAt).toISOString(),
      })
      .eq('id', player.id)
      .select('*')
      .maybeSingle<DbPlayerRow>();

    if (error) {
      if (isAvatarConstraintError(error)) {
        throw new AvatarNotSupportedError(player.avatarId, error);
      }
      throw databaseError('Failed to update player profile in Supabase', error);
    }

    return data ? mapPlayerRow(data) : null;
  }

  async findById(id: string): Promise<PlayerRecord | null> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('id', id)
      .maybeSingle<DbPlayerRow>();

    if (error) {
      throw internalError('Failed to query player profile in Supabase', 'DATABASE_ERROR');
    }

    return data ? mapPlayerRow(data) : null;
  }

  async findByAuthUserId(authUserId: string): Promise<PlayerRecord | null> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('auth_user_id', authUserId)
      .maybeSingle<DbPlayerRow>();

    if (error) {
      throw internalError('Failed to query player by auth user ID', 'DATABASE_ERROR');
    }

    return data ? mapPlayerRow(data) : null;
  }

  async findByNickname(nickname: string): Promise<PlayerRecord | null> {
    const supabase = getSupabaseAdminClient();
    const normalized = nickname.trim().toLowerCase();
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('normalized_name', normalized)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<DbPlayerRow>();

    if (error) {
      throw internalError('Failed to query player by nickname', 'DATABASE_ERROR');
    }

    return data ? mapPlayerRow(data) : null;
  }
}

export class SupabaseGameSessionRepository implements GameSessionRepository {
  async create(session: StoredGameSessionRecord): Promise<StoredGameSessionRecord> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('game_sessions')
      .insert({
        id: session.sessionId,
        player_id: session.playerId,
        auth_user_id: session.authUserId ?? null,
        player_name: session.playerName,
        avatar_id: session.avatarId,
        status: session.status,
        current_level: session.currentLevel,
        unlocked_levels: session.unlockedLevels,
        completed_levels: session.completedLevels,
        level_scores: {
          '1': session.levelScores[1],
          '2': session.levelScores[2],
          '3': session.levelScores[3],
          '4': session.levelScores[4],
        },
        total_score: session.totalScore,
        inventory: session.inventory,
        main_gate_unlocked: session.mainGateUnlocked,
        challenge_seeds: session.challengeSeeds,
        game_version: session.gameVersion,
        session_token_hash: session.sessionTokenHash || null,
        revision: session.revision,
        started_at: new Date(session.startedAt).toISOString(),
      })
      .select('*')
      .single<DbGameSessionRow>();

    if (error || !data) {
      throw internalError('Failed to create game session in Supabase', 'DATABASE_ERROR');
    }

    return mapSessionRow(data, []);
  }

  async findById(sessionId: string): Promise<StoredGameSessionRecord | null> {
    const supabase = getSupabaseAdminClient();
    const { data: sessionRow, error: sessionErr } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('id', sessionId)
      .maybeSingle<DbGameSessionRow>();

    if (sessionErr) {
      throw internalError('Failed to fetch game session from Supabase', 'DATABASE_ERROR');
    }
    if (!sessionRow) {
      return null;
    }

    const { data: lrRows, error: lrErr } = await supabase
      .from('level_results')
      .select('*')
      .eq('session_id', sessionId)
      .order('level_id', { ascending: true })
      .returns<DbLevelResultRow[]>();

    if (lrErr) {
      throw internalError('Failed to fetch level results from Supabase', 'DATABASE_ERROR');
    }

    return mapSessionRow(sessionRow, lrRows ?? []);
  }

  async update(
    sessionId: string,
    updater: GameSessionUpdater,
  ): Promise<StoredGameSessionRecord | null> {
    const current = await this.findById(sessionId);
    if (!current) {
      return null;
    }

    const next =
      typeof updater === 'function'
        ? updater(structuredClone(current))
        : { ...structuredClone(current), ...updater };

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('game_sessions')
      .update({
        status: next.status,
        current_level: next.currentLevel,
        unlocked_levels: next.unlockedLevels,
        completed_levels: next.completedLevels,
        level_scores: {
          '1': next.levelScores[1],
          '2': next.levelScores[2],
          '3': next.levelScores[3],
          '4': next.levelScores[4],
        },
        total_score: next.totalScore,
        inventory: next.inventory,
        main_gate_unlocked: next.mainGateUnlocked,
        completed_at: next.completedAt
          ? new Date(next.completedAt).toISOString()
          : null,
        final_result: next.finalResult,
        revision: next.revision,
      })
      .eq('id', sessionId)
      .select('*')
      .single<DbGameSessionRow>();

    if (error || !data) {
      throw internalError('Failed to update game session in Supabase', 'DATABASE_ERROR');
    }

    return this.findById(sessionId);
  }

  async recordLevelCompletionAtomic(
    input: AtomicLevelCompletionInput,
  ): Promise<StoredGameSessionRecord> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .rpc('record_level_completion', {
        p_session_id: input.sessionId,
        p_level_id: input.levelId,
        p_score: input.score,
        p_attempts: input.attempts,
        p_penalties: input.penalties,
        p_duration_seconds: input.durationSeconds ?? null,
        p_action_history: input.actionHistory ?? [],
        p_metadata: input.metadata ?? {},
      })
      .single<DbGameSessionRow>();

    if (error || !data) {
      throw internalError(
        'Failed to atomically record level completion in Supabase',
        'DATABASE_ERROR',
      );
    }

    const refreshed = await this.findById(input.sessionId);
    if (!refreshed) {
      throw internalError('Session disappeared after level completion', 'DATABASE_ERROR');
    }
    return refreshed;
  }

  async finalize(
    sessionId: string,
    finalResult: FinalGameResult,
    _completedAt: number,
  ): Promise<StoredGameSessionRecord | null> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .rpc('finalize_game_session', {
        p_session_id: sessionId,
        p_achievement_id: finalResult.achievementId,
        p_achievement_title: finalResult.achievementTitle,
      })
      .single<DbGameSessionRow>();

    if (error || !data) {
      throw internalError('Failed to finalize game session in Supabase', 'DATABASE_ERROR');
    }

    return this.findById(sessionId);
  }
}

export class SupabaseLevelResultRepository implements LevelResultRepository {
  async saveResult(
    sessionId: string,
    result: LevelResultRecord,
  ): Promise<LevelResultRecord> {
    const supabase = getSupabaseAdminClient();
    const { data: sessionRow, error: sessionErr } = await supabase
      .from('game_sessions')
      .select('player_id, game_version')
      .eq('id', sessionId)
      .single<{ player_id: string; game_version: string }>();

    if (sessionErr || !sessionRow) {
      throw internalError('Session not found while saving level result', 'DATABASE_ERROR');
    }

    const { data, error } = await supabase
      .from('level_results')
      .upsert(
        {
          session_id: sessionId,
          player_id: sessionRow.player_id,
          level_id: result.levelId,
          score: result.score,
          completed: result.completed,
          attempts: result.attempts,
          penalties: result.penalties,
          duration_seconds: result.durationSeconds ?? null,
          game_version: sessionRow.game_version,
          metadata: result.metadata ?? {},
          completed_at: result.completedAt
            ? new Date(result.completedAt).toISOString()
            : new Date().toISOString(),
        },
        { onConflict: 'session_id,level_id', ignoreDuplicates: true },
      )
      .select('*')
      .single<DbLevelResultRow>();

    if (error || !data) {
      throw internalError('Failed to save level result in Supabase', 'DATABASE_ERROR');
    }

    return mapLevelResultRow(data);
  }

  async findBySessionId(sessionId: string): Promise<LevelResultRecord[]> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('level_results')
      .select('*')
      .eq('session_id', sessionId)
      .order('level_id', { ascending: true })
      .returns<DbLevelResultRow[]>();

    if (error) {
      throw internalError('Failed to query level results in Supabase', 'DATABASE_ERROR');
    }

    return (data ?? []).map(mapLevelResultRow);
  }

  async findBySessionAndLevel(
    sessionId: string,
    levelId: LevelId,
  ): Promise<LevelResultRecord | null> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('level_results')
      .select('*')
      .eq('session_id', sessionId)
      .eq('level_id', levelId)
      .maybeSingle<DbLevelResultRow>();

    if (error) {
      throw internalError('Failed to query level result in Supabase', 'DATABASE_ERROR');
    }

    return data ? mapLevelResultRow(data) : null;
  }
}

export class SupabaseLeaderboardRepository implements LeaderboardRepository {
  async saveCompletedEntry(entry: LeaderboardEntry): Promise<LeaderboardEntry> {
    // Finalization in Supabase (finalize_game_session RPC) already persists
    // the completed game_sessions row used by get_public_leaderboard.
    return entry;
  }

  async getTopEntries(limit = 50): Promise<RankedLeaderboardEntry[]> {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
    const supabase = getSupabasePublicClient();
    const { data, error } = await supabase.rpc('get_public_leaderboard', {
      p_limit: safeLimit,
    });

    if (error) {
      throw internalError('Failed to load public leaderboard from Supabase', 'DATABASE_ERROR');
    }

    const rows = (Array.isArray(data) ? data : []) as DbPublicLeaderboardRow[];
    return rows.map((row) => ({
      rank: Number(row.rank),
      sessionId: '',
      playerId: '',
      playerName: row.player_name,
      avatarId: row.avatar_id,
      levelScores: mapLevelScores(row.level_scores),
      totalScore: row.total_score,
      durationSeconds: row.duration_seconds,
      completedAt: Date.parse(row.completed_at),
      achievementTitle: row.achievement_title,
      gameVersion: row.game_version,
    }));
  }

  async getPlayerBest(playerId: string): Promise<RankedLeaderboardEntry | null> {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('player_id', playerId)
      .eq('status', 'completed')
      .order('total_score', { ascending: false })
      .order('duration_seconds', { ascending: true })
      .order('completed_at', { ascending: true })
      .order('id', { ascending: true })
      .limit(1)
      .maybeSingle<DbGameSessionRow>();

    if (error) {
      throw internalError('Failed to query player best score', 'DATABASE_ERROR');
    }
    if (!data || !data.completed_at || data.duration_seconds === null) {
      return null;
    }

    return {
      rank: 0,
      sessionId: data.id,
      playerId: data.player_id,
      playerName: data.player_name,
      avatarId: data.avatar_id,
      levelScores: mapLevelScores(data.level_scores),
      totalScore: data.total_score,
      durationSeconds: data.duration_seconds,
      completedAt: Date.parse(data.completed_at),
      achievementTitle: data.achievement_title ?? 'Lucky Survivor',
      gameVersion: data.game_version,
    };
  }

  async getPlayerRank(
    _playerId: string,
    _sessionId?: string,
  ): Promise<number | null> {
    return null;
  }
}
