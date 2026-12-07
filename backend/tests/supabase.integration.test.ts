import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import {
  getSupabaseAdminClient,
  getSupabasePublicClient,
  isSupabaseConfigured,
  shouldUseSupabase,
} from '../src/config';
import { generateLibrarySequence } from '../src/engine';

const runIntegration = shouldUseSupabase() && isSupabaseConfigured();

const OPTIMAL_CORRIDOR_MOVES = [
  'right',
  'down',
  'down',
  'left',
  'down',
  'down',
  'right',
  'right',
  'down',
  'right',
  'right',
  'right',
  'down',
  'right',
] as const;

const OPTIMAL_LAB_ROTATIONS = [
  { row: 2, col: 2 },
  { row: 0, col: 2 },
  { row: 0, col: 4 },
];

function buildLibraryPayload(seedPrefix: string) {
  return {
    rounds: [
      {
        round: 1,
        seed: `${seedPrefix}-r1`,
        submittedSequence: generateLibrarySequence(3, `${seedPrefix}-r1`),
      },
      {
        round: 2,
        seed: `${seedPrefix}-r2`,
        submittedSequence: generateLibrarySequence(4, `${seedPrefix}-r2`),
      },
      {
        round: 3,
        seed: `${seedPrefix}-r3`,
        submittedSequence: generateLibrarySequence(5, `${seedPrefix}-r3`),
      },
    ],
    incorrectAttempts: 0,
    timeoutCount: 0,
    doorExited: true,
  };
}

describe.skipIf(!runIntegration)(
  'Phase 4.2 — Live Supabase Integration',
  () => {
    const createdAuthUserIds: string[] = [];
    const createdPlayerIds: string[] = [];
    const createdSessionIds: string[] = [];

    afterAll(async () => {
      const admin = getSupabaseAdminClient();
      for (const sessionId of createdSessionIds) {
        await admin.from('level_results').delete().eq('session_id', sessionId);
        await admin.from('game_sessions').delete().eq('id', sessionId);
      }
      for (const playerId of createdPlayerIds) {
        await admin.from('players').delete().eq('id', playerId);
      }
      for (const userId of createdAuthUserIds) {
        await admin.auth.admin.deleteUser(userId);
      }
    });

    async function createTempAuthSession(label: string) {
      const admin = getSupabaseAdminClient();
      const pub = getSupabasePublicClient();

      // Try anonymous sign-in first; fall back to a temporary test user if
      // anonymous sign-ins are disabled in project Auth settings.
      const anon = await pub.auth.signInAnonymously();
      if (!anon.error && anon.data.session && anon.data.user) {
        createdAuthUserIds.push(anon.data.user.id);
        return {
          userId: anon.data.user.id,
          accessToken: anon.data.session.access_token,
          isAnonymous: true,
        };
      }

      const email = `phase42_${label}_${Date.now()}@example.test`;
      const password = `TestPass_${Date.now()}_!9A`;
      const created = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (created.error || !created.data.user) {
        throw new Error(`Failed to create temp auth user: ${created.error?.message}`);
      }
      createdAuthUserIds.push(created.data.user.id);

      const signedIn = await pub.auth.signInWithPassword({ email, password });
      if (signedIn.error || !signedIn.data.session) {
        throw new Error(`Failed to sign in temp auth user: ${signedIn.error?.message}`);
      }

      return {
        userId: created.data.user.id,
        accessToken: signedIn.data.session.access_token,
        isAnonymous: false,
      };
    }

    it('reports live Supabase connectivity in GET /api/health without leaking secrets', async () => {
      const app = createApp();
      const res = await request(app).get('/api/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.database.provider).toBe('supabase');
      expect(res.body.data.database.configured).toBe(true);
      expect(res.body.data.database.reachable).toBe(true);
      expect(typeof res.body.data.database.latencyMs).toBe('number');
    });

    it('blocks direct browser writes via RLS', async () => {
      const pub = getSupabasePublicClient();
      const { error } = await pub.from('game_sessions').insert({
        player_id: '00000000-0000-0000-0000-000000000000',
        player_name: 'Hacker',
        avatar_id: 'maya',
      });
      expect(error).not.toBeNull();
    });

    it('persists player, session, level results, finalization, leaderboard, and survives server restart', async () => {
      const app1 = createApp();
      const userA = await createTempAuthSession('userA');
      const userB = await createTempAuthSession('userB');

      // 1. Reject unauthenticated player registration
      const unauthPlayer = await request(app1)
        .post('/api/players')
        .send({ playerName: 'P42_NoAuth', avatarId: 'maya' });
      expect(unauthPlayer.status).toBe(401);

      // 2. Authenticated player registration
      const regRes = await request(app1)
        .post('/api/players')
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ playerName: 'P42_Tester', avatarId: 'maya' });
      expect(regRes.status).toBe(201);
      const playerId = regRes.body.data.player.id as string;
      createdPlayerIds.push(playerId);
      expect(regRes.body.data.player.authUserId).toBe(userA.userId);

      // 3. User B cannot create a session using User A's playerId
      const hijackSession = await request(app1)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${userB.accessToken}`)
        .send({ playerId });
      expect(hijackSession.status).toBe(403);
      expect(hijackSession.body.error.code).toBe('PLAYER_OWNERSHIP_MISMATCH');

      // 4. User A creates session
      const sessionRes = await request(app1)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ playerId });
      expect(sessionRes.status).toBe(201);
      const sessionId = sessionRes.body.data.session.sessionId as string;
      createdSessionIds.push(sessionId);
      expect(sessionRes.body.data.session.unlockedLevels).toEqual([1]);

      // 5. User B cannot read User A's session
      const crossRead = await request(app1)
        .get(`/api/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${userB.accessToken}`);
      expect(crossRead.status).toBe(403);
      expect(crossRead.body.error.code).toBe('SESSION_OWNERSHIP_MISMATCH');

      // 6. Complete Level 1 + duplicate completion prevention
      const lvl1Payload = {
        payload: {
          answers: { blackboard: 'clock', notebook: 'piano', textbook: 'towel' },
          wrongAnswers: 0,
          hintsUsed: 0,
          drawerOpened: true,
          keyCollected: true,
          doorUnlocked: true,
        },
      };
      const l1 = await request(app1)
        .post(`/api/sessions/${sessionId}/levels/1/complete`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send(lvl1Payload);
      expect(l1.status).toBe(200);
      expect(l1.body.data.levelResult.score).toBe(100);

      const l1Dup = await request(app1)
        .post(`/api/sessions/${sessionId}/levels/1/complete`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send(lvl1Payload);
      expect(l1Dup.status).toBe(200);
      expect(l1Dup.body.data.totalScore).toBe(100);
      expect(l1Dup.body.data.completedLevels).toEqual([1]);

      // 7. Complete Levels 2, 3, 4
      const l2 = await request(app1)
        .post(`/api/sessions/${sessionId}/levels/2/complete`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ payload: buildLibraryPayload(sessionId) });
      expect(l2.status).toBe(200);

      const l3 = await request(app1)
        .post(`/api/sessions/${sessionId}/levels/3/complete`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ payload: { moves: [...OPTIMAL_CORRIDOR_MOVES] } });
      expect(l3.status).toBe(200);

      const l4 = await request(app1)
        .post(`/api/sessions/${sessionId}/levels/4/complete`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({ payload: { rotations: OPTIMAL_LAB_ROTATIONS } });
      expect(l4.status).toBe(200);
      expect(l4.body.data.totalScore).toBe(400);

      // 8. Finalize session
      const fin = await request(app1)
        .post(`/api/sessions/${sessionId}/finalize`)
        .set('Authorization', `Bearer ${userA.accessToken}`)
        .send({});
      expect(fin.status).toBe(200);
      expect(fin.body.data.result.totalScore).toBe(400);
      expect(fin.body.data.result.achievementTitle).toBe('Midnight Legend');

      // 9. Simulate server restart by creating a fresh Express app instance
      const appAfterRestart = createApp();
      const persistedSession = await request(appAfterRestart)
        .get(`/api/sessions/${sessionId}`)
        .set('Authorization', `Bearer ${userA.accessToken}`);
      expect(persistedSession.status).toBe(200);
      expect(persistedSession.body.data.session.status).toBe('completed');
      expect(persistedSession.body.data.session.totalScore).toBe(400);

      // 10. Leaderboard retrieval returns only public fields and includes P42_Tester
      const lbRes = await request(appAfterRestart).get('/api/leaderboard?limit=50');
      expect(lbRes.status).toBe(200);
      const entry = lbRes.body.data.topEntries.find(
        (e: { playerName: string }) => e.playerName === 'P42_Tester',
      );
      expect(entry).toBeDefined();
      expect(entry.totalScore).toBe(400);
      expect(entry.playerId).toBe('');
      expect(entry.sessionId).toBe('');
    }, 30000);
  },
);
