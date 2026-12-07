-- ============================================================================
-- DETENTION: THE MIDNIGHT ESCAPE — Phase 4.1 Row Level Security & Access Control
-- File: supabase/migrations/002_security.sql
-- ============================================================================

-- Enable Row Level Security on all core tables
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.level_results ENABLE ROW LEVEL SECURITY;

-- Prevent direct browser writes (Node.js server with service_role is authoritative)
REVOKE INSERT, UPDATE, DELETE ON public.players FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.game_sessions FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.level_results FROM anon, authenticated;

-- Players: authenticated users can only read their own linked profile
DROP POLICY IF EXISTS players_select_own ON public.players;
CREATE POLICY players_select_own
  ON public.players
  FOR SELECT
  TO authenticated
  USING (auth.uid() IS NOT NULL AND auth.uid() = auth_user_id);

-- Game Sessions: authenticated users can only read sessions they own
DROP POLICY IF EXISTS game_sessions_select_own ON public.game_sessions;
CREATE POLICY game_sessions_select_own
  ON public.game_sessions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND (
      auth.uid() = auth_user_id
      OR EXISTS (
        SELECT 1
        FROM public.players p
        WHERE p.id = game_sessions.player_id
          AND p.auth_user_id = auth.uid()
      )
    )
  );

-- Level Results: authenticated users can only read level results for their own sessions
DROP POLICY IF EXISTS level_results_select_own ON public.level_results;
CREATE POLICY level_results_select_own
  ON public.level_results
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.game_sessions gs
      WHERE gs.id = level_results.session_id
        AND gs.auth_user_id = auth.uid()
    )
  );

-- Service role policies (explicitly allow authoritative Node.js backend access)
DROP POLICY IF EXISTS players_service_role_all ON public.players;
CREATE POLICY players_service_role_all
  ON public.players
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS game_sessions_service_role_all ON public.game_sessions;
CREATE POLICY game_sessions_service_role_all
  ON public.game_sessions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS level_results_service_role_all ON public.level_results;
CREATE POLICY level_results_service_role_all
  ON public.level_results
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
