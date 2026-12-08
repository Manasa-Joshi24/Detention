-- Extend avatar identifiers used by registration and persisted sessions.
BEGIN;

ALTER TABLE public.players
  DROP CONSTRAINT chk_players_avatar_id,
  ADD CONSTRAINT chk_players_avatar_id
    CHECK (avatar_id IN ('leo', 'maya', 'zane', 'aria', 'elias', 'ravi', 'noah', 'imani', 'sofia', 'freya')) NOT VALID;

ALTER TABLE public.game_sessions
  DROP CONSTRAINT chk_sessions_avatar_id,
  ADD CONSTRAINT chk_sessions_avatar_id
    CHECK (avatar_id IN ('leo', 'maya', 'zane', 'aria', 'elias', 'ravi', 'noah', 'imani', 'sofia', 'freya')) NOT VALID;

COMMIT;

ALTER TABLE public.players VALIDATE CONSTRAINT chk_players_avatar_id;
ALTER TABLE public.game_sessions VALIDATE CONSTRAINT chk_sessions_avatar_id;
