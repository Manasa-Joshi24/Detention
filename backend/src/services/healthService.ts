import {
  env,
  getSupabaseAdminClient,
  isSupabaseConfigured,
  shouldUseSupabase,
} from '../config';

export interface DatabaseHealth {
  provider: 'supabase' | 'memory';
  configured: boolean;
  reachable: boolean;
  latencyMs: number | null;
}

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  environment: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  database: DatabaseHealth;
}

export async function getHealthStatus(): Promise<HealthStatus> {
  const configured = isSupabaseConfigured();
  const useSupabase = shouldUseSupabase();

  let database: DatabaseHealth = {
    provider: useSupabase ? 'supabase' : 'memory',
    configured,
    reachable: !useSupabase,
    latencyMs: null,
  };

  if (useSupabase && configured) {
    const started = Date.now();
    try {
      const supabase = getSupabaseAdminClient();
      const { error } = await supabase
        .from('players')
        .select('id', { head: true, count: 'exact' })
        .limit(1);

      database = {
        provider: 'supabase',
        configured: true,
        reachable: !error,
        latencyMs: Date.now() - started,
      };
    } catch {
      database = {
        provider: 'supabase',
        configured: true,
        reachable: false,
        latencyMs: Date.now() - started,
      };
    }
  }

  return {
    status: database.reachable ? 'ok' : 'degraded',
    service: 'detention-backend',
    environment: env.NODE_ENV,
    version: env.GAME_VERSION,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  };
}
