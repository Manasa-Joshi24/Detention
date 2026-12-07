-- ============================================================================
-- DETENTION: THE MIDNIGHT ESCAPE — Phase 4.1 Database Functions & Triggers
-- File: supabase/migrations/003_database_functions.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Automatic updated_at timestamp trigger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_players_updated_at ON public.players;
CREATE TRIGGER trg_players_updated_at
  BEFORE UPDATE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_game_sessions_updated_at ON public.game_sessions;
CREATE TRIGGER trg_game_sessions_updated_at
  BEFORE UPDATE ON public.game_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Sequential level completion & score cap enforcement trigger
-- Prevents direct SQL inserts from skipping levels or violating session state.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_level_result_integrity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_session public.game_sessions%ROWTYPE;
BEGIN
  SELECT * INTO v_session
  FROM public.game_sessions
  WHERE id = NEW.session_id
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Game session % does not exist', NEW.session_id;
  END IF;

  IF v_session.player_id <> NEW.player_id THEN
    RAISE EXCEPTION 'Level result player_id % does not match session owner %', NEW.player_id, v_session.player_id;
  END IF;

  IF v_session.status <> 'in_progress' THEN
    RAISE EXCEPTION 'Cannot record level result for session % with status %', NEW.session_id, v_session.status;
  END IF;

  IF NEW.level_id > 1 AND NOT ((NEW.level_id - 1)::smallint = ANY(v_session.completed_levels)) THEN
    RAISE EXCEPTION 'Level % cannot be completed before level %', NEW.level_id, NEW.level_id - 1;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_level_results_integrity ON public.level_results;
CREATE TRIGGER trg_level_results_integrity
  BEFORE INSERT ON public.level_results
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_level_result_integrity();

-- ----------------------------------------------------------------------------
-- 3. Transactional level completion (authoritative server-only RPC)
-- Locks session row with FOR UPDATE so concurrent requests cannot award
-- duplicate scores or double-increment totals.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_level_completion(
  p_session_id uuid,
  p_level_id smallint,
  p_score integer,
  p_attempts integer DEFAULT 1,
  p_penalties integer DEFAULT 0,
  p_duration_seconds integer DEFAULT NULL,
  p_action_history jsonb DEFAULT '[]'::jsonb,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS public.game_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_session public.game_sessions%ROWTYPE;
  v_clamped_score integer;
  v_reward text;
  v_next_unlocked smallint[];
  v_next_completed smallint[];
  v_next_inventory text[];
  v_next_scores jsonb;
  v_total_score integer;
BEGIN
  IF p_level_id < 1 OR p_level_id > 4 THEN
    RAISE EXCEPTION 'Invalid level_id: %', p_level_id;
  END IF;

  v_clamped_score := GREATEST(0, LEAST(100, p_score));

  SELECT * INTO v_session
  FROM public.game_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session % not found', p_session_id;
  END IF;

  IF v_session.status = 'abandoned' THEN
    RAISE EXCEPTION 'Cannot complete level on abandoned session %', p_session_id;
  END IF;

  -- Idempotent return if this level was already completed
  IF p_level_id = ANY(v_session.completed_levels) THEN
    RETURN v_session;
  END IF;

  IF v_session.status = 'completed' THEN
    RAISE EXCEPTION 'Session % is already finalized', p_session_id;
  END IF;

  IF NOT (p_level_id = ANY(v_session.unlocked_levels)) THEN
    RAISE EXCEPTION 'Level % is locked for session %', p_level_id, p_session_id;
  END IF;

  IF p_level_id > 1 AND NOT ((p_level_id - 1)::smallint = ANY(v_session.completed_levels)) THEN
    RAISE EXCEPTION 'Level % requires sequential completion of level %', p_level_id, p_level_id - 1;
  END IF;

  INSERT INTO public.level_results (
    session_id,
    player_id,
    level_id,
    score,
    completed,
    attempts,
    penalties,
    duration_seconds,
    game_version,
    action_history,
    metadata
  )
  VALUES (
    p_session_id,
    v_session.player_id,
    p_level_id,
    v_clamped_score,
    true,
    GREATEST(1, p_attempts),
    GREATEST(0, p_penalties),
    p_duration_seconds,
    v_session.game_version,
    COALESCE(p_action_history, '[]'::jsonb),
    COALESCE(p_metadata, '{}'::jsonb)
  )
  ON CONFLICT (session_id, level_id) DO NOTHING;

  v_next_completed := ARRAY(
    SELECT DISTINCT x
    FROM unnest(v_session.completed_levels || ARRAY[p_level_id]::smallint[]) AS x
    ORDER BY x
  );

  v_next_unlocked := v_session.unlocked_levels;
  IF p_level_id < 4 THEN
    v_next_unlocked := ARRAY(
      SELECT DISTINCT x
      FROM unnest(v_session.unlocked_levels || ARRAY[(p_level_id + 1)::smallint]::smallint[]) AS x
      ORDER BY x
    );
  END IF;

  v_reward := CASE p_level_id
    WHEN 1 THEN 'classroom_key'
    WHEN 2 THEN 'library_pass'
    WHEN 3 THEN 'security_key'
    ELSE NULL
  END;

  v_next_inventory := v_session.inventory;
  IF v_reward IS NOT NULL AND NOT (v_reward = ANY(v_next_inventory)) THEN
    v_next_inventory := v_next_inventory || ARRAY[v_reward]::text[];
  END IF;

  v_next_scores := jsonb_set(
    v_session.level_scores,
    ARRAY[p_level_id::text],
    to_jsonb(v_clamped_score),
    true
  );

  SELECT COALESCE(SUM(lr.score), 0)
  INTO v_total_score
  FROM public.level_results lr
  WHERE lr.session_id = p_session_id;

  v_total_score := GREATEST(0, LEAST(400, v_total_score));

  UPDATE public.game_sessions
  SET
    current_level = CASE WHEN p_level_id < 4 THEN (p_level_id + 1)::smallint ELSE v_session.current_level END,
    unlocked_levels = v_next_unlocked,
    completed_levels = v_next_completed,
    level_scores = v_next_scores,
    total_score = v_total_score,
    inventory = v_next_inventory,
    main_gate_unlocked = (v_session.main_gate_unlocked OR p_level_id = 4),
    revision = v_session.revision + 1
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Transactional session finalization (authoritative server-only RPC)
-- Enforces all 4 levels completed, computes total from level_results,
-- and prevents duplicate finalization under concurrency.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finalize_game_session(
  p_session_id uuid,
  p_achievement_id text,
  p_achievement_title text
)
RETURNS public.game_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_session public.game_sessions%ROWTYPE;
  v_level_count integer;
  v_total_score integer;
  v_completed_at timestamptz;
  v_duration_seconds integer;
  v_final_result jsonb;
BEGIN
  SELECT * INTO v_session
  FROM public.game_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session % not found', p_session_id;
  END IF;

  IF v_session.status = 'abandoned' THEN
    RAISE EXCEPTION 'Cannot finalize abandoned session %', p_session_id;
  END IF;

  -- Idempotent return if already finalized
  IF v_session.status = 'completed' AND v_session.final_result IS NOT NULL THEN
    RETURN v_session;
  END IF;

  SELECT COUNT(*), COALESCE(SUM(score), 0)
  INTO v_level_count, v_total_score
  FROM public.level_results
  WHERE session_id = p_session_id
    AND level_id BETWEEN 1 AND 4;

  IF v_level_count < 4 OR NOT (v_session.completed_levels @> ARRAY[1, 2, 3, 4]::smallint[]) THEN
    RAISE EXCEPTION 'All four levels must be completed before finalizing session %', p_session_id;
  END IF;

  v_total_score := GREATEST(0, LEAST(400, v_total_score));
  v_completed_at := now();
  v_duration_seconds := GREATEST(
    1,
    FLOOR(EXTRACT(EPOCH FROM (v_completed_at - v_session.started_at)))::integer
  );

  v_final_result := jsonb_build_object(
    'sessionId', v_session.id,
    'playerId', v_session.player_id,
    'playerName', v_session.player_name,
    'avatarId', v_session.avatar_id,
    'levelScores', v_session.level_scores,
    'totalScore', v_total_score,
    'durationSeconds', v_duration_seconds,
    'startedAt', FLOOR(EXTRACT(EPOCH FROM v_session.started_at) * 1000)::bigint,
    'completedAt', FLOOR(EXTRACT(EPOCH FROM v_completed_at) * 1000)::bigint,
    'achievementId', p_achievement_id,
    'achievementTitle', p_achievement_title,
    'gameVersion', v_session.game_version
  );

  UPDATE public.game_sessions
  SET
    status = 'completed',
    total_score = v_total_score,
    duration_seconds = v_duration_seconds,
    achievement_id = p_achievement_id,
    achievement_title = p_achievement_title,
    final_result = v_final_result,
    completed_at = v_completed_at,
    revision = v_session.revision + 1
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Public Leaderboard RPC
-- Completed games only; best completed game per player; top 50 max.
-- Ranked by total_score DESC, duration_seconds ASC, completed_at ASC, id ASC.
-- Exposes ONLY public fields (no credentials, histories, or player/auth IDs).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_leaderboard(p_limit integer DEFAULT 50)
RETURNS TABLE (
  rank bigint,
  player_name text,
  avatar_id text,
  level_scores jsonb,
  total_score integer,
  duration_seconds integer,
  completed_at timestamptz,
  achievement_title text,
  game_version text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH best_per_player AS (
    SELECT DISTINCT ON (gs.player_id)
      gs.id,
      gs.player_name,
      gs.avatar_id,
      gs.level_scores,
      gs.total_score,
      gs.duration_seconds,
      gs.completed_at,
      gs.achievement_title,
      gs.game_version
    FROM public.game_sessions gs
    WHERE gs.status = 'completed'
      AND gs.completed_at IS NOT NULL
      AND gs.duration_seconds IS NOT NULL
    ORDER BY
      gs.player_id,
      gs.total_score DESC,
      gs.duration_seconds ASC,
      gs.completed_at ASC,
      gs.id ASC
  ),
  ranked AS (
    SELECT
      ROW_NUMBER() OVER (
        ORDER BY
          b.total_score DESC,
          b.duration_seconds ASC,
          b.completed_at ASC,
          b.id ASC
      ) AS rank,
      b.player_name,
      b.avatar_id,
      b.level_scores,
      b.total_score,
      b.duration_seconds,
      b.completed_at,
      b.achievement_title,
      b.game_version
    FROM best_per_player b
  )
  SELECT
    r.rank,
    r.player_name,
    r.avatar_id,
    r.level_scores,
    r.total_score,
    r.duration_seconds,
    r.completed_at,
    r.achievement_title,
    r.game_version
  FROM ranked r
  ORDER BY r.rank ASC
  LIMIT GREATEST(1, LEAST(50, COALESCE(p_limit, 50)));
$$;

-- Restrict privileged mutation RPCs strictly to service_role
REVOKE ALL ON FUNCTION public.record_level_completion(uuid, smallint, integer, integer, integer, integer, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_level_completion(uuid, smallint, integer, integer, integer, integer, jsonb, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.finalize_game_session(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_game_session(uuid, text, text) TO service_role;

-- Allow public/authenticated/service_role to query the safe leaderboard RPC
REVOKE ALL ON FUNCTION public.get_public_leaderboard(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_leaderboard(integer) TO anon, authenticated, service_role;
