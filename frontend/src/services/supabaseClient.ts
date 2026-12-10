import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;
let inFlightAuthPromise: Promise<{ userId: string; accessToken: string }> | null = null;

export function isBrowserSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function getSupabaseBrowserClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Supabase browser configuration (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) is missing.',
    );
  }

  if (!browserClient) {
    browserClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }

  return browserClient;
}

function isExpiringSoon(session: Session): boolean {
  if (!session.expires_at) return false;
  const expiresAtMs = session.expires_at * 1000;
  return expiresAtMs - Date.now() < 30_000;
}

/**
 * Reuses an existing Supabase Auth session (including anonymous users)
 * or signs in anonymously once if no valid session exists.
 */
export async function ensureAnonymousSession(): Promise<{
  userId: string;
  accessToken: string;
}> {
  if (inFlightAuthPromise) {
    return inFlightAuthPromise;
  }

  inFlightAuthPromise = (async () => {
    const supabase = getSupabaseBrowserClient();
    const { data: currentData, error: sessionErr } =
      await supabase.auth.getSession();

    if (!sessionErr && currentData.session) {
      const existing = currentData.session;
      if (!isExpiringSoon(existing)) {
        return {
          userId: existing.user.id,
          accessToken: existing.access_token,
        };
      }

      const { data: refreshed, error: refreshErr } =
        await supabase.auth.refreshSession();
      if (!refreshErr && refreshed.session) {
        return {
          userId: refreshed.session.user.id,
          accessToken: refreshed.session.access_token,
        };
      }
    }

    const { data: anonData, error: anonError } =
      await supabase.auth.signInAnonymously();

    if (anonError || !anonData.session || !anonData.user) {
      throw new Error(
        anonError?.message ??
          'Unable to establish an anonymous Supabase session.',
      );
    }

    return {
      userId: anonData.user.id,
      accessToken: anonData.session.access_token,
    };
  })();

  try {
    return await inFlightAuthPromise;
  } finally {
    inFlightAuthPromise = null;
  }
}

export async function refreshSupabaseAccessToken(): Promise<string> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.auth.refreshSession();
  if (!error && data.session) {
    return data.session.access_token;
  }
  const fresh = await ensureAnonymousSession();
  return fresh.accessToken;
}

export async function startNewAnonymousProfile(): Promise<{ userId: string; accessToken: string }> {
  const client = getSupabaseBrowserClient();
  const { data: current, error: currentError } = await client.auth.getSession();
  if (currentError) throw currentError;
  if (current.session && !current.session.user.is_anonymous) {
    return { userId: current.session.user.id, accessToken: current.session.access_token };
  }

  const { data, error } = await client.auth.signInAnonymously();
  if (error || !data.session || !data.user) {
    throw error ?? new Error('Unable to sign in for the new student.');
  }

  return { userId: data.user.id, accessToken: data.session.access_token };
}
