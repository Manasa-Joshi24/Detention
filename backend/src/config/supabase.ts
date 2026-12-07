import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

let adminClient: SupabaseClient | null = null;
let publicClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    env.SUPABASE_URL && env.SUPABASE_SECRET_KEY && env.SUPABASE_PUBLISHABLE_KEY,
  );
}

export function shouldUseSupabase(): boolean {
  if (process.env.USE_SUPABASE_IN_TEST === 'true') {
    return true;
  }
  return env.NODE_ENV !== 'test' && isSupabaseConfigured();
}

export function getSupabaseAdminClient(): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new Error(
      'Supabase server credentials (SUPABASE_URL, SUPABASE_SECRET_KEY) are not configured.',
    );
  }

  if (!adminClient) {
    adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}

export function getSupabasePublicClient(): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      'Supabase public credentials (SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) are not configured.',
    );
  }

  if (!publicClient) {
    publicClient = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_PUBLISHABLE_KEY,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      },
    );
  }

  return publicClient;
}
