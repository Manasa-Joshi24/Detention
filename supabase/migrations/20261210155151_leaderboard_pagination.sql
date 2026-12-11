-- Keep the existing public RPC available for clients on the previous API.
CREATE FUNCTION public.get_leaderboard_page(p_limit integer, p_offset integer, p_player_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH best AS (
    SELECT DISTINCT ON (gs.player_id)
      gs.id AS session_id,
      gs.player_id,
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
    ORDER BY gs.player_id, gs.total_score DESC, gs.duration_seconds,
      gs.completed_at, gs.id
  ), ranked AS (
    SELECT best.*, row_number() OVER (
      ORDER BY best.total_score DESC, best.duration_seconds, best.completed_at, best.session_id
    ) AS rank
    FROM best
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM ranked),
    'entries', COALESCE((
      SELECT jsonb_agg(to_jsonb(entry) - ARRAY['player_id', 'session_id'] ORDER BY entry.rank)
      FROM ranked AS entry
      WHERE entry.rank > GREATEST(0, COALESCE(p_offset, 0))::bigint
        AND entry.rank <= GREATEST(0, COALESCE(p_offset, 0))::bigint
          + GREATEST(1, LEAST(50, COALESCE(p_limit, 50)))
    ), '[]'::jsonb),
    'current', (SELECT to_jsonb(entry) FROM ranked AS entry WHERE entry.player_id = p_player_id)
  );
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard_page(integer, integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_page(integer, integer, uuid) TO service_role;
