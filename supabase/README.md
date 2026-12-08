# Supabase PostgreSQL Setup — DETENTION: THE MIDNIGHT ESCAPE (Phase 4.1)

This directory contains the PostgreSQL schema, Row Level Security (RLS) policies, transactional database functions, and read-only verification script for **DETENTION: THE MIDNIGHT ESCAPE**.

> **Note:** Phase 4.1 prepares the database only. The Node.js backend remains on `InMemory*Repository` until the later Supabase integration phase.

---

## Migration Order

Run each SQL file in the **Supabase Dashboard → SQL Editor** in exact numerical order:

1. `supabase/migrations/001_initial_schema.sql`
   - Creates `public.players`, `public.game_sessions`, and `public.level_results` with UUID primary keys, foreign keys, score/level constraints, `jsonb` hex challenge seeds, and leaderboard indexes.
2. `supabase/migrations/002_security.sql`
   - Enables Row Level Security on all three tables, revokes direct `INSERT`/`UPDATE`/`DELETE` from `anon` and `authenticated`, adds `auth.uid()` ownership `SELECT` policies, and grants `service_role` full authoritative access.
3. `supabase/migrations/003_database_functions.sql`
   - Adds `updated_at` triggers, sequential level integrity trigger, row-locked transactional `record_level_completion(...)` and `finalize_game_session(...)` functions (restricted to `service_role`), and `get_public_leaderboard(p_limit)` (safe public rankings, top 50 max).
4. `supabase/migrations/004_expand_avatar_roster.sql`
   - Allows the expanded avatar roster for both players and saved sessions. Apply before releasing the expanded frontend and API roster.
5. `supabase/verify.sql`
   - Read-only `SELECT` checks confirming all tables, constraints, indexes, RLS flags, policies, triggers, and functions are present.

---

## Manual Execution Steps (Supabase SQL Editor)

1. Open your Supabase project dashboard and navigate to **SQL Editor**.
2. Click **New query**, paste the contents of `supabase/migrations/001_initial_schema.sql`, and click **Run**.
3. Repeat in new queries for `002_security.sql`, `003_database_functions.sql`, and `004_expand_avatar_roster.sql`.
4. Run `supabase/verify.sql` and confirm:
   - `players`, `game_sessions`, and `level_results` all show `rowsecurity = true`.
   - All `UNIQUE`, `CHECK`, and `FOREIGN KEY` constraints appear.
   - `record_level_completion`, `finalize_game_session`, and `get_public_leaderboard` are listed.
