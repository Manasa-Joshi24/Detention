-- ============================================================================
-- DETENTION: THE MIDNIGHT ESCAPE — Phase 4.1 Read-Only Verification Script
-- File: supabase/verify.sql
-- Safe to run repeatedly in the Supabase SQL Editor (SELECT-only).
-- ============================================================================

-- 1. Check required tables exist in public schema
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('players', 'game_sessions', 'level_results')
ORDER BY table_name;

-- 2. Check table constraints (PKs, FKs, UNIQUE, CHECKs)
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type
FROM information_schema.table_constraints tc
WHERE tc.table_schema = 'public'
  AND tc.table_name IN ('players', 'game_sessions', 'level_results')
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

-- 3. Check indexes
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('players', 'game_sessions', 'level_results')
ORDER BY tablename, indexname;

-- 4. Verify Row Level Security (RLS) is enabled on all 3 tables
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('players', 'game_sessions', 'level_results')
ORDER BY tablename;

-- 5. Verify RLS policies
SELECT
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('players', 'game_sessions', 'level_results')
ORDER BY tablename, policyname;

-- 6. Verify triggers
SELECT
  event_object_table AS table_name,
  trigger_name,
  action_timing,
  event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- 7. Verify database functions and security mode
SELECT
  p.proname AS function_name,
  p.prosecdef AS security_definer,
  pg_get_function_identity_arguments(p.oid) AS arguments
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'set_updated_at',
    'enforce_level_result_integrity',
    'record_level_completion',
    'finalize_game_session',
    'get_public_leaderboard'
  )
ORDER BY p.proname;
