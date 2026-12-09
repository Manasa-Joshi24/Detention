import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import type { AvatarId } from '../src/types/player';
import { generateClassroomPuzzles } from '../src/engine';
import { createLibraryTrials, type TrialEvent } from '../src/engine/libraryTrials';

import { appendHuntRun, createHuntMaze, createHuntState, huntScore, stepHunt } from '../src/engine/corridorHunt';
import { planHunt } from './helpers/corridorHuntPlan';

const app = createApp();
let finalizedScore = 0;
const OPTIMAL_LAB_ROTATIONS = [
  { row: 2, col: 2 },
  { row: 0, col: 2 },
  { row: 0, col: 4 },
];

function buildLibraryPayload(seed: string, withPenalties = false) {
  const trials = createLibraryTrials(seed);
  const events: TrialEvent[] = [{ type: 'observe' }];
  if (withPenalties) events.push({ type: 'memory', order: [...trials.memory].reverse() });
  events.push({ type: 'memory', order: trials.memory });
  for (const riddle of trials.riddles) {
    if (withPenalties) events.push({ type: 'hint' });
    events.push({ type: 'answer', value: riddle.answer }, { type: 'next-riddle' });
  }
  events.push({ type: 'arrange', order: trials.arrangement.solutions[0] }, { type: 'collect' }, { type: 'exit' });
  return { events };
}

function buildClassroomPayload(seed: string, wrongAnswers = 0, hintedIds: string[] = []) {
  const puzzle = generateClassroomPuzzles(seed);
  return {
    payload: {
      puzzleVersion: 'dynamic',
      puzzleSeed: seed,
      roots: { smaller: puzzle.quadratic.smallerRoot, greater: puzzle.quadratic.greaterRoot },
      decodedMessage: puzzle.cipher.plaintext,
      bookValue: puzzle.cipher.numberWord,
      clockDigit: puzzle.clock.digit,
      registerMissingNumber: puzzle.sequence.missing,
      registerDigit: puzzle.sequence.digit,
      fragmentsAssembled: true,
      combination: puzzle.combination,
      solvedIds: ['blackboard', 'bookshelf', 'clock', 'register', 'fragments', 'lock'],
      hintedIds,
      wrongAnswers,
      drawerOpened: true,
      keyCollected: true,
      doorUnlocked: true,
    },
  };
}

async function registerAndStartSession(playerName: string, avatarId: AvatarId = 'maya') {
  const playerRes = await request(app)
    .post('/api/players')
    .send({ playerName, avatarId });
  expect(playerRes.status).toBe(201);
  const playerId = playerRes.body.data.player.id as string;

  const sessionRes = await request(app)
    .post('/api/sessions')
    .send({ playerId });
  expect(sessionRes.status).toBe(201);

  return {
    playerId,
    sessionId: sessionRes.body.data.session.sessionId as string,
    sessionToken: sessionRes.body.data.sessionToken as string,
    session: sessionRes.body.data.session,
  };
}

describe('Phase 3.2 — Game Session, Score Validation & Leaderboard APIs', () => {
  it('registers players, allows duplicate nicknames for distinct IDs, and rejects invalid nicknames', async () => {
    const first = await request(app)
      .post('/api/players')
      .send({ playerName: 'Aria', avatarId: 'aria' });
    expect(first.status).toBe(201);
    expect(first.body.success).toBe(true);
    expect(first.body.data.player.playerName).toBe('Aria');

    const duplicateName = await request(app)
      .post('/api/players')
      .send({ playerName: 'Aria', avatarId: 'leo' });
    expect(duplicateName.status).toBe(201);
    expect(duplicateName.body.data.player.id).not.toBe(
      first.body.data.player.id,
    );

    const invalid = await request(app)
      .post('/api/players')
      .send({ playerName: 'A', avatarId: 'maya' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('VALIDATION_ERROR');
  });

  it.each(['elias', 'ravi', 'noah', 'imani', 'sofia', 'freya'] as const)('persists the new avatar %s to a game session', async avatarId => {
    const { session } = await registerAndStartSession('Night Owl', avatarId);
    expect(session.avatarId).toBe(avatarId);
  });

  it('creates a session with server seeds, unlocks only level 1, and protects session endpoints with token auth', async () => {
    const { sessionId, sessionToken, session } = await registerAndStartSession('Leo');

    expect(session.unlockedLevels).toEqual([1]);
    expect(session.completedLevels).toEqual([]);
    expect(session.status).toBe('in_progress');
    expect(session.challengeSeeds.sessionSeed).toBeTruthy();
    expect(session.challengeSeeds.library).toBeTruthy();
    expect(session.sessionTokenHash).toBeUndefined();

    // Missing token -> 401
    const noToken = await request(app).get(`/api/sessions/${sessionId}`);
    expect(noToken.status).toBe(401);
    expect(noToken.body.error.code).toBe('SESSION_TOKEN_REQUIRED');

    // Wrong token -> 401
    const badToken = await request(app)
      .get(`/api/sessions/${sessionId}`)
      .set('Authorization', 'Bearer wrong-token');
    expect(badToken.status).toBe(401);
    expect(badToken.body.error.code).toBe('INVALID_SESSION_TOKEN');

    // Valid token -> 200
    const valid = await request(app)
      .get(`/api/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${sessionToken}`);
    expect(valid.status).toBe(200);
    expect(valid.body.data.session.sessionId).toBe(sessionId);
  });

  it('enforces sequential level unlocks and rejects locked or invalid gameplay submissions', async () => {
    const { sessionId, sessionToken, session } = await registerAndStartSession('Zane', 'zane');

    // Locked level 2 before level 1 -> 403
    const lockedRes = await request(app)
      .post(`/api/sessions/${sessionId}/levels/2/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: buildLibraryPayload('locked') });
    expect(lockedRes.status).toBe(403);
    expect(lockedRes.body.error.code).toBe('LEVEL_LOCKED');

    // Invalid classroom riddle answer -> 400
    const invalidClassroomPayload = buildClassroomPayload(session.challengeSeeds.sessionSeed);
    invalidClassroomPayload.payload.roots.smaller += 1;
    const badClassroom = await request(app)
      .post(`/api/sessions/${sessionId}/levels/1/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send(invalidClassroomPayload);
    expect(badClassroom.status).toBe(400);
    expect(badClassroom.body.error.code).toBe('INVALID_GAMEPLAY_SUBMISSION');

    // Complete level 1 with 1 wrong answer and 1 hint => 100 - 5 - 5 = 90
    const lvl1 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/1/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send(buildClassroomPayload(session.challengeSeeds.sessionSeed, 1, ['notebook']));
    expect(lvl1.status).toBe(200);
    expect(lvl1.body.data.levelResult.score).toBe(90);
    expect(lvl1.body.data.unlockedLevels).toEqual([1, 2]);
    expect(lvl1.body.data.inventory).toEqual(['classroom_key']);

    // Incomplete finalization before levels 2-4 -> 400
    const earlyFinalize = await request(app)
      .post(`/api/sessions/${sessionId}/finalize`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({});
    expect(earlyFinalize.status).toBe(400);
    expect(earlyFinalize.body.error.code).toBe('INCOMPLETE_SESSION');
  });

  it('handles duplicate and concurrent level submissions + finalization idempotently without duplicate points', async () => {
    const { sessionId, sessionToken, session } = await registerAndStartSession('ConcurrentPlayer');

    const classroomPayload = buildClassroomPayload(session.challengeSeeds.sessionSeed);

    // Concurrent level 1 completions
    const [c1, c2] = await Promise.all([
      request(app)
        .post(`/api/sessions/${sessionId}/levels/1/complete`)
        .set('Authorization', `Bearer ${sessionToken}`)
        .send(classroomPayload),
      request(app)
        .post(`/api/sessions/${sessionId}/levels/1/complete`)
        .set('Authorization', `Bearer ${sessionToken}`)
        .send(classroomPayload),
    ]);

    expect(c1.status).toBe(200);
    expect(c2.status).toBe(200);
    expect(c1.body.data.totalScore).toBe(100);
    expect(c2.body.data.totalScore).toBe(100);
    expect(c2.body.data.completedLevels).toEqual([1]);

    // Complete levels 2, 3, 4
    const l2 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/2/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: buildLibraryPayload(session.challengeSeeds.library) });
    expect(l2.status).toBe(200);
    expect(l2.body.data.levelResult.score).toBe(100);

    const hunt = planHunt(createHuntMaze(session.challengeSeeds.sessionSeed));
    const corridorScore = huntScore(hunt.state);
    const l3 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/3/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: { runs: hunt.runs } });
    expect(l3.status).toBe(200);
    expect(l3.body.data.levelResult.score).toBe(corridorScore);
    expect(l3.body.data.unlockedLevels).toEqual([1, 2, 3, 4]);

    const l4 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/4/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: { rotations: OPTIMAL_LAB_ROTATIONS, failedAttempts: 0 } });
    expect(l4.status).toBe(200);
    expect(l4.body.data.levelResult.score).toBe(100);
    expect(l4.body.data.totalScore).toBe(300 + corridorScore);
    expect(l4.body.data.mainGateUnlocked).toBe(true);

    // Concurrent finalize calls -> exactly one fresh finalization, one alreadyFinalized
    const [f1, f2] = await Promise.all([
      request(app)
        .post(`/api/sessions/${sessionId}/finalize`)
        .set('Authorization', `Bearer ${sessionToken}`)
        .send({}),
      request(app)
        .post(`/api/sessions/${sessionId}/finalize`)
        .set('Authorization', `Bearer ${sessionToken}`)
        .send({}),
    ]);

    expect(f1.status).toBe(200);
    expect(f2.status).toBe(200);
    const alreadyFlags = [f1.body.data.alreadyFinalized, f2.body.data.alreadyFinalized].sort();
    expect(alreadyFlags).toEqual([false, true]);
    finalizedScore = 300 + corridorScore;
    expect(f1.body.data.result.totalScore).toBe(finalizedScore);
  }, 30000);

  it('rejects invalid corridor/lab submissions and computes penalized scores accurately', async () => {
    const { sessionId, sessionToken, session } = await registerAndStartSession('PenaltyTester');

    await request(app)
      .post(`/api/sessions/${sessionId}/levels/1/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send(buildClassroomPayload(session.challengeSeeds.sessionSeed));

    // Level 2 with one incorrect submission and three hints earns 80.
    const l2 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/2/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: buildLibraryPayload(session.challengeSeeds.library, true) });
    expect(l2.status).toBe(200);
    expect(l2.body.data.levelResult.score).toBe(80);

    const duplicate = await request(app)
      .post(`/api/sessions/${sessionId}/levels/2/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: buildLibraryPayload(session.challengeSeeds.library) });
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.levelResult).toEqual(l2.body.data.levelResult);
    expect(duplicate.body.data.completedLevels).toEqual([1, 2]);
    expect(duplicate.body.data.unlockedLevels).toEqual([1, 2, 3]);

    // An interaction transcript without the key cannot complete the Corridor.
    const badCorridor = await request(app)
      .post(`/api/sessions/${sessionId}/levels/3/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: { runs: [[1, 1]], score: 100 } });
    expect(badCorridor.status).toBe(400);
    expect(badCorridor.body.error.code).toBe('INVALID_GAMEPLAY_SUBMISSION');

    const maze = createHuntMaze(session.challengeSeeds.sessionSeed);
    const opening = stepHunt(maze, createHuntState(maze), 'hint');
    const hunt = planHunt(maze, opening);
    const runs = hunt.commands.reduce(appendHuntRun, appendHuntRun([], 'hint'));
    const corridorScore = huntScore(hunt.state);
    const l3 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/3/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ payload: { runs } });
    expect(l3.status).toBe(200);
    expect(l3.body.data.levelResult.score).toBe(corridorScore);
    expect(l3.body.data.levelResult.metadata.hints).toBe(1);
    const duplicateCorridor = await request(app).post(`/api/sessions/${sessionId}/levels/3/complete`)
      .set('Authorization', `Bearer ${sessionToken}`).send({ payload: { runs } });
    expect(duplicateCorridor.body.data.levelResult).toEqual(l3.body.data.levelResult);

    // Invalid lab (no rotations, beam misses target) -> 400
    const badLab = await request(app)
      .post(`/api/sessions/${sessionId}/levels/4/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({
        payload: {
          mirrorStates: { '2,2': '\\', '0,2': '\\', '0,4': '/' },
        },
      });
    expect(badLab.status).toBe(400);
    expect(badLab.body.error.code).toBe('INVALID_GAMEPLAY_SUBMISSION');

    // Valid lab with 5 rotations (2 excess -> -10) => 90
    const l4 = await request(app)
      .post(`/api/sessions/${sessionId}/levels/4/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({
        payload: {
          rotations: [
            { row: 2, col: 2 },
            { row: 2, col: 2 },
            { row: 2, col: 2 },
            { row: 0, col: 2 },
            { row: 0, col: 4 },
          ],
        },
      });
    expect(l4.status).toBe(200);
    expect(l4.body.data.levelResult.score).toBe(90);
    expect(l4.body.data.totalScore).toBe(270 + corridorScore);
  }, 30000);

  it('supports game abandonment and excludes abandoned/unfinalized sessions from leaderboard', async () => {
    const { sessionId, sessionToken } = await registerAndStartSession('Quitter');

    const abandonRes = await request(app)
      .post(`/api/sessions/${sessionId}/abandon`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({ reason: 'Testing abandon' });
    expect(abandonRes.status).toBe(200);
    expect(abandonRes.body.data.session.status).toBe('abandoned');

    // Cannot complete levels after abandon
    const afterAbandon = await request(app)
      .post(`/api/sessions/${sessionId}/levels/1/complete`)
      .set('Authorization', `Bearer ${sessionToken}`)
      .send({
        payload: {
          answers: { blackboard: 'clock', notebook: 'piano', textbook: 'towel' },
          drawerOpened: true,
          keyCollected: true,
          doorUnlocked: true,
        },
      });
    expect(afterAbandon.status).toBe(409);
    expect(afterAbandon.body.error.code).toBe('SESSION_ABANDONED');

    const lbRes = await request(app).get('/api/leaderboard');
    expect(lbRes.status).toBe(200);
    const names = lbRes.body.data.topEntries.map((e: { playerName: string }) => e.playerName);
    expect(names).not.toContain('Quitter');
  });

  it('ranks leaderboard by highest score, best per player, and includes only finalized games', async () => {
    const lbRes = await request(app).get('/api/leaderboard?limit=50');
    expect(lbRes.status).toBe(200);
    expect(lbRes.body.success).toBe(true);

    const entries = lbRes.body.data.topEntries as Array<{
      rank: number;
      playerId: string;
      totalScore: number;
    }>;
    expect(entries.length).toBeGreaterThanOrEqual(1);
    expect(entries[0].rank).toBe(1);
    expect(entries[0].totalScore).toBe(finalizedScore);

    // Ensure unique players in topEntries
    const playerIds = entries.map((e) => e.playerId);
    expect(new Set(playerIds).size).toBe(playerIds.length);
  });
});
