import { describe, expect, it } from 'vitest';
import {
  appendHuntRun, CORRIDOR_HUNT_VERSION, createHuntMaze, createHuntState, hasHuntSight,
  huntDistance, huntGeometries, huntNeighbor, huntPath, huntScore, huntVisible, huntWalkable,
  replayHunt, stepHunt, type HuntMaze, type HuntState,
} from '../src/engine/corridorHunt';
import { evaluateLevelSubmission } from '../src/engine';
import { planHunt } from './helpers/corridorHuntPlan';

const cell = (row: number, col: number) => row * 11 + col;
const fixture: HuntMaze = {
  id: 0, floor: Array.from({ length: 49 }, (_, i) => cell(2 + Math.floor(i / 7), 2 + i % 7)),
  start: cell(5, 5), key: cell(5, 7), exit: cell(8, 8), shifts: [cell(1, 2), cell(1, 3)],
  lockers: [cell(5, 6)], glass: [cell(4, 5)], curses: [cell(6, 5)],
  patrol: [cell(2, 2), cell(2, 8), cell(8, 2)],
};

const after = (state: HuntState, ticks: number, maze = fixture) =>
  Array.from({ length: ticks }).reduce<HuntState>(current => stepHunt(maze, current, 'idle'), state);

describe('seeded Corridor Hunt', () => {
  it('keeps every floor connected under both shutter configurations', () => {
    expect(huntGeometries).toHaveLength(12);
    expect(new Set(huntGeometries.map(maze => [...maze.floor].sort().join(','))).size).toBe(12);
    for (const { id } of huntGeometries) {
      for (const seed of ['locker', 'shadows', 'mirage']) {
        const maze = createHuntMaze(seed, id);
        for (const phase of [0, 1] as const) {
          const reachable = new Set(huntVisible(maze, phase, maze.start, 121));
          expect([...maze.floor, maze.shifts[phase]].every(floor =>
            floor >= 0 && floor < 121 && reachable.has(floor)
          )).toBe(true);
          expect(huntPath(maze, phase, maze.key, maze.exit).length).toBeGreaterThan(2);
        }
        expect(new Set([maze.start, maze.key, maze.exit, ...maze.lockers, ...maze.glass, ...maze.curses]).size).toBe(17);
      }
    }
    expect(createHuntMaze('frozen')).toEqual(createHuntMaze('frozen'));
    expect(createHuntMaze('frozen')).not.toEqual(createHuntMaze('different'));
  });

  it('defers shutter closure when occupied and changes it once the passage is empty', () => {
    const state = { ...createHuntState(fixture), player: fixture.shifts[0], shiftAt: 1 };
    const moved = stepHunt(fixture, state, 'walk-down');
    expect(moved.phase).toBe(0);
    expect(moved.player).toBe(cell(2, 2));
    const shifted = stepHunt(fixture, moved, 'idle');
    expect(shifted.phase).toBe(1);
    expect(shifted.signal).toBe('wall');
    expect(huntWalkable(fixture, shifted.phase, fixture.shifts[0])).toBe(false);
  });

  it('enforces collision, movement modes, energy recovery and contextual traps', () => {
    const start = createHuntState(fixture);
    const westWall = { ...start, player: cell(5, 2) };
    expect(stepHunt(fixture, westWall, 'walk-left').player).toBe(westWall.player);
    const walk = stepHunt(fixture, start, 'walk-right');
    const run = stepHunt(fixture, start, 'run-right');
    const sneak = stepHunt(fixture, start, 'sneak-right');
    expect(run.moveAt).toBeLessThan(walk.moveAt);
    expect(walk.moveAt).toBeLessThan(sneak.moveAt);
    expect([run.energy, walk.energy, sneak.energy]).toEqual([21, 23, 24]);
    expect([run.noise, walk.noise, sneak.noise]).toEqual([5, 2, 0]);
    expect(stepHunt(fixture, { ...start, energy: 0 }, 'run-right').mode).toBe('walk');
    expect(stepHunt(fixture, start, 'sneak-up')).toMatchObject({ signal: 'glass', noise: 6, traps: 0 });
    expect(huntScore(stepHunt(fixture, start, 'sneak-down'))).toBe(95);
    expect(after({ ...walk, energy: 3 }, 15).energy).toBeGreaterThan(3);
  });

  it('drains the flashlight only when active and prevents walls from revealing adjacent passages', () => {
    const original = createHuntState(fixture);
    expect(after(original, 16).battery).toBe(original.battery);
    const active = stepHunt(fixture, original, 'light');
    expect(after(active, 16).battery).toBeLessThan(original.battery);
    expect(stepHunt(fixture, { ...active, battery: 1, tick: 4 }, 'idle').flashlight).toBe(false);
    const maze = { ...fixture, floor: fixture.floor.filter(pos => pos !== cell(5, 6)) };
    expect(hasHuntSight(maze, 0, original.player, fixture.key, 4)).toBe(false);
    expect(huntVisible(maze, 0, original.player, 2)).not.toContain(fixture.key);
  });

  it('patrols independently and alternates between suspicion, chase and search', () => {
    const start = createHuntState(fixture);
    const patrol = after(start, 8);
    expect(patrol.monster).not.toBe(start.monster);
    const noisy = { ...start, tick: 20, noise: 8, soundCell: start.player, monster: cell(4, 3) };
    expect(stepHunt(fixture, noisy, 'idle').mood).toBe('suspicious');
    const linedUp = { ...start, tick: 20, monster: cell(5, 3), monsterAt: 22 };
    const chase = stepHunt(fixture, linedUp, 'idle');
    expect(chase).toMatchObject({ mood: 'chase', captures: 0, monster: linedUp.monster });
    const contact = stepHunt(fixture, chase, 'idle');
    expect(huntDistance(contact.monster, contact.player)).toBe(1);
    expect(contact).toMatchObject({ signal: 'capture', captures: 1 });
    expect(after(contact, 10).captures).toBe(1);
    const search = stepHunt(fixture, { ...chase, monster: cell(2, 2), noise: 0, attentionUntil: 22 }, 'idle');
    expect(search.mood).toBe('search');
    expect(stepHunt(fixture, { ...search, tick: search.attentionUntil, target: cell(2, 2) }, 'idle').mood).toBe('patrol');
  });

  it('captures only on walkable orthogonal contact and respects checkpoint protection', () => {
    const start = { ...createHuntState(fixture), tick: 25, monsterAt: 99 };
    for (const monster of [cell(4, 5), cell(5, 6), cell(6, 5), cell(5, 4)]) {
      expect(stepHunt(fixture, { ...start, monster }, 'idle').captures).toBe(1);
    }
    for (const monster of [cell(4, 4), cell(5, 2)]) {
      expect(stepHunt(fixture, { ...start, monster }, 'idle').captures).toBe(0);
    }
    const wall = cell(5, 6);
    const blocked = { ...fixture, floor: fixture.floor.filter(pos => pos !== wall), shifts: [fixture.shifts[0], wall] as const };
    expect(stepHunt(blocked, { ...start, monster: wall }, 'idle').captures).toBe(0);
    expect(stepHunt(fixture, { ...start, monster: start.player, guardUntil: 40 }, 'idle').captures).toBe(0);
  });

  it('hides safely unless witnessed and respawns with the key and penalties intact', () => {
    const start = createHuntState(fixture);
    const nearby = { ...start, tick: 25, player: fixture.lockers[0], monster: cell(3, 4), energy: 2 };
    const hidden = stepHunt(fixture, nearby, 'interact');
    expect(hidden).toMatchObject({ hidden: true, witnessed: false });
    expect(after(hidden, 9).energy).toBeGreaterThan(hidden.energy);
    const witnessed = stepHunt(fixture, { ...nearby, monster: cell(5, 5), monsterAt: 27 }, 'interact');
    expect(witnessed).toMatchObject({ witnessed: true, hidden: true, captures: 0 });
    expect(stepHunt(fixture, witnessed, 'idle')).toMatchObject({ monster: witnessed.player, captures: 1 });
    expect(stepHunt(fixture, { ...hidden, monster: hidden.player }, 'idle').captures).toBe(0);
    const trapped = stepHunt(fixture, { ...nearby, monster: nearby.player, key: true, traps: 2 }, 'idle');
    const recovered = after(trapped, 7);
    expect(recovered).toMatchObject({ player: fixture.start, key: true, captures: 1, traps: 2 });
    expect(recovered.guardUntil).toBeGreaterThan(recovered.tick);
    expect(huntScore(recovered)).toBe(80);
  });

  it('keeps the historical 7 by 7 Corridor validator for earlier versions', () => {
    const moves = ['right', 'down', 'down', 'left', 'down', 'down', 'right', 'right',
      'down', 'right', 'right', 'right', 'down', 'right'];
    expect(evaluateLevelSubmission('1.3.0-library', 3, { moves, failedAttempts: 0 }).ok).toBe(true);
    expect(evaluateLevelSubmission(CORRIDOR_HUNT_VERSION, 3, { moves }, 'historical').ok).toBe(false);
  });

  it('scores only accepted events, requires the key and rejects a forged or incomplete transcript', () => {
    const start = createHuntState(fixture);
    expect(stepHunt(fixture, { ...start, player: fixture.exit }, 'interact')).toMatchObject({ escaped: false, signal: 'locked' });
    const hint = stepHunt(fixture, start, 'hint');
    expect(huntScore(stepHunt(fixture, hint, 'hint'))).toBe(95);
    expect(huntNeighbor(fixture.start, 'right')).toBe(cell(5, 6));
    const seed = 'deterministic-replay';
    const maze = createHuntMaze(seed);
    const plan = planHunt(maze);
    expect(replayHunt(maze, plan.runs)).toEqual(plan.state);
    expect(evaluateLevelSubmission(CORRIDOR_HUNT_VERSION, 3, { runs: plan.runs, score: 1000 }, seed)).toMatchObject({
      ok: true, result: { score: huntScore(plan.state) },
    });
    expect(evaluateLevelSubmission(CORRIDOR_HUNT_VERSION, 3, { runs: plan.runs.slice(0, -1) }, seed).ok).toBe(false);
    expect(replayHunt(maze, appendHuntRun(plan.runs, 'idle'))).toBeNull();
    expect(replayHunt(maze, [[2, 1]])).toBeNull();
  }, 15000);
});
