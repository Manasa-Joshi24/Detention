-- ============================================================================
-- DETENTION: THE MIDNIGHT ESCAPE — Phase 4.1 Initial PostgreSQL Schema
-- File: supabase/migrations/001_initial_schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Players
-- Supports separate player profile IDs and future Supabase anonymous auth
-- via nullable auth_user_id -> auth.users(id). Duplicate nicknames allowed.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  player_name text NOT NULL,
  normalized_name text NOT NULL,
  avatar_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT chk_players_name_length
    CHECK (char_length(btrim(player_name)) BETWEEN 2 AND 20),
  CONSTRAINT chk_players_normalized_name
    CHECK (normalized_name = lower(btrim(player_name))),
  CONSTRAINT chk_players_avatar_id
    CHECK (avatar_id IN ('leo', 'maya', 'zane', 'aria'))
);

CREATE INDEX IF NOT EXISTS idx_players_auth_user_id
  ON public.players (auth_user_id)
  WHERE auth_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_players_normalized_name
  ON public.players (normalized_name);

-- ----------------------------------------------------------------------------
-- 2. Game Sessions
-- Stores server-authoritative session state, hex challenge seeds (avoiding
-- JS 53-bit integer precision limits), versioned puzzle config, and scores.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  player_name text NOT NULL,
  avatar_id text NOT NULL,
  status text NOT NULL DEFAULT 'in_progress',
  current_level smallint NOT NULL DEFAULT 1,
  unlocked_levels smallint[] NOT NULL DEFAULT ARRAY[1]::smallint[],
  completed_levels smallint[] NOT NULL DEFAULT ARRAY[]::smallint[],
  level_scores jsonb NOT NULL DEFAULT '{"1": 0, "2": 0, "3": 0, "4": 0}'::jsonb,
  total_score integer NOT NULL DEFAULT 0,
  inventory text[] NOT NULL DEFAULT ARRAY[]::text[],
  main_gate_unlocked boolean NOT NULL DEFAULT false,
  challenge_seeds jsonb NOT NULL DEFAULT '{}'::jsonb,
  game_version text NOT NULL DEFAULT '1.0.0-mvp',
  puzzle_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  session_token_hash text,
  duration_seconds integer,
  achievement_id text,
  achievement_title text,
  final_result jsonb,
  revision integer NOT NULL DEFAULT 1,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT chk_sessions_player_name_length
    CHECK (char_length(btrim(player_name)) BETWEEN 2 AND 20),
  CONSTRAINT chk_sessions_avatar_id
    CHECK (avatar_id IN ('leo', 'maya', 'zane', 'aria')),
  CONSTRAINT chk_sessions_status
    CHECK (status IN ('idle', 'in_progress', 'completed', 'abandoned')),
  CONSTRAINT chk_sessions_current_level
    CHECK (current_level BETWEEN 1 AND 4),
  CONSTRAINT chk_sessions_total_score
    CHECK (total_score BETWEEN 0 AND 400),
  CONSTRAINT chk_sessions_unlocked_levels_valid
    CHECK (unlocked_levels <@ ARRAY[1, 2, 3, 4]::smallint[] AND array_length(unlocked_levels, 1) >= 1),
  CONSTRAINT chk_sessions_completed_levels_valid
    CHECK (completed_levels <@ ARRAY[1, 2, 3, 4]::smallint[]),
  CONSTRAINT chk_sessions_duration_non_negative
    CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  CONSTRAINT chk_sessions_revision_positive
    CHECK (revision >= 1),
  CONSTRAINT chk_sessions_completed_requires_all_levels
    CHECK (
      status <> 'completed'
      OR (
        array_length(completed_levels, 1) = 4
        AND completed_levels @> ARRAY[1, 2, 3, 4]::smallint[]
        AND completed_at IS NOT NULL
        AND final_result IS NOT NULL
      )
    )
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_player_id
  ON public.game_sessions (player_id);

CREATE INDEX IF NOT EXISTS idx_game_sessions_auth_user_id
  ON public.game_sessions (auth_user_id)
  WHERE auth_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_game_sessions_status
  ON public.game_sessions (status);

CREATE INDEX IF NOT EXISTS idx_game_sessions_leaderboard
  ON public.game_sessions (total_score DESC, duration_seconds ASC, completed_at ASC, id ASC)
  WHERE status = 'completed';

-- ----------------------------------------------------------------------------
-- 3. Level Results
-- Enforces 100 points max per level, valid level 1..4, and one result per
-- (session_id, level_id).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.level_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  level_id smallint NOT NULL,
  score integer NOT NULL,
  completed boolean NOT NULL DEFAULT true,
  attempts integer NOT NULL DEFAULT 1,
  penalties integer NOT NULL DEFAULT 0,
  duration_seconds integer,
  game_version text NOT NULL DEFAULT '1.0.0-mvp',
  action_history jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT uq_level_results_session_level
    UNIQUE (session_id, level_id),
  CONSTRAINT chk_level_results_level_id
    CHECK (level_id BETWEEN 1 AND 4),
  CONSTRAINT chk_level_results_score
    CHECK (score BETWEEN 0 AND 100),
  CONSTRAINT chk_level_results_attempts
    CHECK (attempts >= 1),
  CONSTRAINT chk_level_results_penalties
    CHECK (penalties >= 0),
  CONSTRAINT chk_level_results_duration_non_negative
    CHECK (duration_seconds IS NULL OR duration_seconds >= 0)
);

CREATE INDEX IF NOT EXISTS idx_level_results_session_id
  ON public.level_results (session_id);

CREATE INDEX IF NOT EXISTS idx_level_results_player_id
  ON public.level_results (player_id);
