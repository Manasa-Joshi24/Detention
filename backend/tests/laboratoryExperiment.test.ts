import { describe, expect, it } from 'vitest';
import { evaluateLevelSubmission } from '../src/engine';
import {
  createLabBankEntry, createLabExperiment, inspectCircuit, LAB_EXPERIMENT_VERSION, LAB_VARIANTS,
  labScore, replayLabExperiment, solveCircuit, solveOptics, solveRecipe, traceOptics,
  type Circuit, type LabEvent, type Optics,
} from '../src/engine/laboratoryExperiment';
import { experimentFor } from '../../frontend/src/engine/laboratoryExperiment';

import { winningLabEvents } from './helpers/laboratorySolutions';

describe('seeded Laboratory', () => {
  it.each(Array.from({ length: LAB_VARIANTS }, (_, i) => i))('proves bank entry %i uniquely measurable and solvable', i => {
    for (const seed of ['alpha', 'midnight-000', 'midnight-999']) {
      const puzzle = createLabBankEntry(i, i, i, seed);
      const circuit = solveCircuit(puzzle.circuit);
      expect(inspectCircuit(puzzle.circuit, puzzle.circuit.angles).solved).toBe(false);
      expect(circuit).not.toBeNull();
      expect(inspectCircuit(puzzle.circuit, circuit!).solved).toBe(true);
      expect(solveRecipe(puzzle.chemistry)).toHaveLength(1);
      expect(traceOptics(puzzle.optics, puzzle.optics.angles).solved).toBe(false);
      const optics = solveOptics(puzzle.optics);
      expect(optics.minimum).toBeGreaterThanOrEqual(7);
      expect(traceOptics(puzzle.optics, optics.angles!).active.size).toBe(3);
    }
  });

  it('uses the same trusted seed in frontend and backend', () => {
    for (const seed of ['deadbeef', '98dad68c4a36fe697b']) {
      expect(experimentFor(seed)).toEqual(createLabExperiment(seed));
    }
    expect(createLabExperiment('deadbeef')).not.toEqual(createLabExperiment('98dad68c4a36fe697b'));
  });

  it('detects open ports, closed bypass loops and connected overloads', () => {
    const board: Circuit = {
      source: 0, reactor: 7, relay: 6, angles: Array(36).fill(0),
      tiles: Array.from({ length: 36 }, () => ({ kind: 'blocked', fixed: true, ports: 0 })),
    };
    board.tiles[0] = { kind: 'source', ports: 6, fixed: true };
    board.tiles[1] = { kind: 'elbow', ports: 12, fixed: true };
    board.tiles[6] = { kind: 'switch', ports: 3, fixed: true };
    board.tiles[7] = { kind: 'reactor', ports: 9, fixed: true };
    expect(inspectCircuit(board, board.angles).solved).toBe(true);
    expect(inspectCircuit({ ...board, reactor: 8 }, board.angles).short).toBe(true);
    board.tiles[1].ports = 8;
    expect(inspectCircuit(board, board.angles).gaps.size).toBe(1);
    board.tiles[1].ports = 14;
    board.tiles[2] = { kind: 'straight', ports: 10, fixed: true };
    expect(inspectCircuit(board, board.angles).short).toBe(true);
  });

  it('reflects perpendicular rays independently and enforces colour and obstacles', () => {
    const board: Optics = {
      emitters: [{ cell: 0, direction: 1, color: 'red' }, { cell: 8, direction: 1, color: 'blue' }],
      sensors: [{ cell: 17, color: 'red' }, { cell: 12, color: 'blue' }],
      mirrors: [{ cell: 3, angle: 1, fixed: false }], angles: [1], obstacles: [],
    };
    const result = traceOptics(board, [1]);
    expect([...result.active]).toEqual(['red', 'blue']);
    expect(result.paths.every(path => path.points.some(([x, y]) => x === 3.5 && y === 1.5))).toBe(true);
    expect(traceOptics(board, [0]).paths[0].reason).toBe('boundary');
    expect(traceOptics({ ...board, obstacles: [2] }, [1]).paths[0].reason).toBe('obstacle');
    expect(traceOptics({ ...board, sensors: [{ cell: 17, color: 'green' }] }, [1]).paths[0].reason).toBe('wrong sensor');
  });

  it('charges only failed submissions and newly revealed hints, and clamps the score', () => {
    const seed = 'test-lab';
    const puzzle = createLabExperiment(seed);
    const [circuit, chemistry, optics] = winningLabEvents(seed);
    const failedCircuit = { type: 'circuit', angles: puzzle.circuit.angles } as const;
    const failedChemistry = { type: 'chemistry', quantities: [0, 0, 0, 0] } as const;
    const failedOptics = { type: 'optics', angles: puzzle.optics.angles } as const;
    const events: LabEvent[] = [{ type: 'hint' }, failedCircuit, circuit, failedChemistry, chemistry, failedOptics, optics];
    expect(evaluateLevelSubmission(LAB_EXPERIMENT_VERSION, 4, { events, score: 100 }, seed)).toMatchObject({
      ok: true, result: { score: 80, penalties: 20, attempts: 4 },
    });
    expect(labScore(replayLabExperiment(puzzle, Array.from({ length: 22 }, () => failedCircuit))!)).toBe(0);
    expect(replayLabExperiment(puzzle, [chemistry, circuit, optics])).toBeNull();
    expect(replayLabExperiment(puzzle, [...events, { type: 'hint' }])).toBeNull();
    expect(replayLabExperiment(puzzle, Array.from({ length: 3 }, () => ({ type: 'hint' })))).toBeNull();
    expect(evaluateLevelSubmission(LAB_EXPERIMENT_VERSION, 4, { events: [circuit, chemistry] }, seed).ok).toBe(false);
    expect(evaluateLevelSubmission(LAB_EXPERIMENT_VERSION, 4, { events }, 'another-trusted-seed').ok).toBe(false);
  });

  it('still validates the historical 5×5 laser completion', () => {
    const rotations = [{ row: 2, col: 2 }, { row: 0, col: 2 }, { row: 0, col: 4 }];
    expect(evaluateLevelSubmission('1.4.0-corridor', 4, { rotations })).toMatchObject({ ok: true, result: { score: 100 } });
  });
});
